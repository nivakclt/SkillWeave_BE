
const users = require('../Models/userModel')
const bcrypt = require('bcryptjs')
const InstructorApplication = require('../Models/instructorApplicationModel')
const jwt = require('jsonwebtoken')
const crypto = require('crypto')
const transporter = require('../config/emailconfig')

// Register

 // Register
const userRegister = async (req, res) => {
    try {
        const { name, email, password, role } = req.body

        // Check required fields
        if (!name || !email || !password) {
            return res.status(400).json({
                message: 'All fields are required'
            })
        }

        // Allow only student and instructor registration
        const selectedRole = role || 'student'

        if (!['student', 'instructor'].includes(selectedRole)) {
            return res.status(400).json({
                message: 'Invalid account type'
            })
        }

        // Normalize email
        const normalizedEmail = email.trim().toLowerCase()

        // Check whether user already exists
        const existingUser = await users.findOne({
            email: normalizedEmail
        })

        if (existingUser) {
            return res.status(409).json({
                message: 'User Already Exists'
            })
        }

        // Hash password
        const hashedPassword = await bcrypt.hash(password, 10)

        // Create new user with selected role
        const newUser = new users({
            name: name.trim(),
            email: normalizedEmail,
            password: hashedPassword,
            role: selectedRole
        })

        await newUser.save()

        return res.status(201).json({
            message: 'Registration Successful',
            user: {
                id: newUser._id,
                name: newUser.name,
                email: newUser.email,
                role: newUser.role
            }
        })

    } catch (err) {
        console.log(err)

        return res.status(500).json({
            message: 'Internal Server Error'
        })
    }
}


// Login
const userLogin = async (req, res) => {
    try {
        const { email, password } = req.body

        // Check required fields
        if (!email || !password) {
            return res.status(400).json({
                message: 'All Fields are Required'
            })
        }

        // Find user
        const existingUser = await users.findOne({
            email: email.trim().toLowerCase()
        })

        if (!existingUser) {
            return res.status(404).json({
                message: 'User Not Found'
            })
        }

        // Prevent password login for social-only accounts
        if (!existingUser.password) {
            return res.status(401).json({
                message: 'This account uses social login. Please sign in using your connected provider.'
            })
        }

        // Compare password
        const isPasswordMatch = await bcrypt.compare(
            password,
            existingUser.password
        )

        if (!isPasswordMatch) {
            return res.status(401).json({
                message: 'Invalid Password or Email'
            })
        }

        // Generate JWT
        const token = jwt.sign(
            {
                userId: existingUser._id,
                role: existingUser.role
            },
            process.env.JWT_SECRET,
            { expiresIn: '1d' }
        )

        // Send response
        return res.status(200).json({
            message: 'Login Successful',
            token,
            user: {
                id: existingUser._id,
                name: existingUser.name,
                email: existingUser.email,
                role: existingUser.role
            }
        })

    } catch (err) {
        console.log(err)
        return res.status(500).json({
            message: 'Internal Server Error'
        })
    }
}

// Get User Profile
const getUserProfile = async (req, res) => {
    try {
        const user = await users.findById(req.user.userId).select('-password')

        if (!user) {
            return res.status(404).json({
                message: 'User Not Found'
            })
        }

        return res.status(200).json({
            message: 'Profile Fetched Successfully',
            user
        })

    } catch (err) {
        console.log(err)
        return res.status(500).json({
            message: 'Internal Server Error'
        })
    }
}

// Update Student Profile
const updateUserProfile = async (req, res) => {
    try {
        const {
            name,
            phone,
            location,
            education,
            bio
        } = req.body

        const user = await users.findById(req.user.userId)

        if (!user) {
            return res.status(404).json({
                message: 'User Not Found'
            })
        }

        if (name !== undefined) {
            if (typeof name !== 'string' || !name.trim()) {
                return res.status(400).json({
                    message: 'Full name is required'
                })
            }

            user.name = name.trim()
        }

        if (phone !== undefined) {
            if (typeof phone !== 'string' || phone.length > 20) {
                return res.status(400).json({
                    message: 'Please enter a valid phone number'
                })
            }

            user.phone = phone.trim()
        }

        if (location !== undefined) {
            if (typeof location !== 'string' || location.length > 100) {
                return res.status(400).json({
                    message: 'Location must be under 100 characters'
                })
            }

            user.location = location.trim()
        }

        if (education !== undefined) {
            if (typeof education !== 'string' || education.length > 150) {
                return res.status(400).json({
                    message: 'Education must be under 150 characters'
                })
            }

            user.education = education.trim()
        }

        if (bio !== undefined) {
            if (typeof bio !== 'string' || bio.length > 500) {
                return res.status(400).json({
                    message: 'Bio must be under 500 characters'
                })
            }

            user.bio = bio.trim()
        }

        await user.save()

        const updatedUser = await users
            .findById(user._id)
            .select('-password')

        return res.status(200).json({
            message: 'Profile Updated Successfully',
            user: updatedUser
        })

    } catch (error) {
        console.error('Update profile error:', error)

        return res.status(500).json({
            message: 'Internal Server Error'
        })
    }
}

// Forgot Password
const forgotPassword = async (req, res) => {
    try {
        const { email } = req.body

        if (!email) {
            return res.status(400).json({
                message: 'Email is required'
            })
        }

        const normalizedEmail = email.trim().toLowerCase()

        const user = await users.findOne({
            email: normalizedEmail
        })

        if (!user) {
            return res.status(404).json({
                message: 'User Not Found'
            })
        }

        // Generate reset token
        const token = crypto.randomBytes(32).toString('hex')

        // Hash token before storing
        const hashedToken = crypto
            .createHash('sha256')
            .update(token)
            .digest('hex')

        user.resetPasswordToken = hashedToken
        user.resetPasswordExpires = Date.now() + 15 * 60 * 1000

        await user.save()

        // Send reset email
        const resetLink = `http://localhost:5173/reset-password/${token}`

        await transporter.sendMail({
            from: process.env.EMAIL_USER,
            to: normalizedEmail,
            subject: 'SkillWeave Password Reset',
            html: `<h2>Reset Your Password</h2>
                   <p>Click below to reset your password:</p>
                   <a href="${resetLink}">Reset Password</a>
                   <p>This link expires in 15 minutes.</p>`
        })

        return res.status(200).json({
            message: 'Password Reset Link Sent Successfully'
        })

    } catch (err) {
        console.log(err)
        return res.status(500).json({
            message: 'Internal Server Error'
        })
    }
}

// Reset Password
const resetPassword = async (req, res) => {
    try {
        const { token } = req.params
        const { password } = req.body

        if (!password || password.length < 8) {
            return res.status(400).json({
                message: 'Password must be at least 8 characters'
            })
        }

        // Hash received token
        const hashedToken = crypto
            .createHash('sha256')
            .update(token)
            .digest('hex')

        const user = await users.findOne({
            resetPasswordToken: hashedToken,
            resetPasswordExpires: { $gt: Date.now() }
        })

        if (!user) {
            return res.status(400).json({
                message: 'Invalid or Expired Token'
            })
        }

        // Hash new password
        user.password = await bcrypt.hash(password, 10)

        // Clear reset token
        user.resetPasswordToken = undefined
        user.resetPasswordExpires = undefined

        await user.save()

        return res.status(200).json({
            message: 'Password Reset Successfully'
        })

    } catch (err) {
        console.log(err)
        return res.status(500).json({
            message: 'Internal Server Error'
        })
    }
}

// Get Instructor Profile
const getInstructorProfile = async (req, res) => {
    try {
        const user = await users.findById(req.user.userId).select('-password')

        if (!user) {
            return res.status(404).json({
                message: 'User Not Found'
            })
        }

        const application = await InstructorApplication.findOne({
            applicant: user._id,
            status: 'approved'
        })

        if (!application) {
            return res.status(404).json({
                message: 'Approved instructor application not found'
            })
        }

        const profile = user.instructorProfile || {}

        if (!profile.teachingDomain) {
            user.instructorProfile = {
                teachingDomain: application.teachingDomain,
                qualifications: application.qualifications,
                experience: application.experience,
                portfolioUrl: application.portfolioUrl,
                teachingIntroduction: application.teachingIntroduction
            }

            await user.save()
        }

        return res.status(200).json({
            message: 'Instructor Profile Fetched Successfully',
            user
        })

    } catch (error) {
        console.log(error)
        return res.status(500).json({
            message: 'Internal Server Error'
        })
    }
}

// Update Instructor Profile
const updateInstructorProfile = async (req, res) => {
    try {
        const {
            name,
            teachingDomain,
            qualifications,
            experience,
            portfolioUrl,
            teachingIntroduction
        } = req.body

        const user = await users.findById(req.user.userId)

        if (!user) {
            return res.status(404).json({
                message: 'User Not Found'
            })
        }

        const validDomains = [
            'Software & Web Development',
            'Cybersecurity',
            'Networking & Infrastructure',
            'Cloud Computing & DevOps',
            'Data Science & AI',
            'UI/UX Design',
            'Database Management',
            'Software Testing & QA'
        ]

        if (teachingDomain && !validDomains.includes(teachingDomain)) {
            return res.status(400).json({
                message: 'Invalid Teaching Domain'
            })
        }

        if (name !== undefined) {
            if (typeof name !== 'string' || !name.trim()) {
                return res.status(400).json({
                    message: 'Name cannot be empty'
                })
            }

            user.name = name.trim()
        }

        user.instructorProfile = {
            ...user.instructorProfile?.toObject?.() || user.instructorProfile || {},
            ...(teachingDomain !== undefined && { teachingDomain }),
            ...(qualifications !== undefined && { qualifications }),
            ...(experience !== undefined && { experience }),
            ...(portfolioUrl !== undefined && { portfolioUrl }),
            ...(teachingIntroduction !== undefined && { teachingIntroduction })
        }

        await user.save()

        const updatedUser = await users
            .findById(user._id)
            .select('-password')

        return res.status(200).json({
            message: 'Instructor Profile Updated Successfully',
            user: updatedUser
        })

    } catch (error) {
        console.log(error)
        return res.status(500).json({
            message: 'Internal Server Error'
        })
    }
}

module.exports = {
    userRegister,
    userLogin,
    getUserProfile,
    updateUserProfile,
    forgotPassword,
    resetPassword,
    getInstructorProfile,
    updateInstructorProfile
}
