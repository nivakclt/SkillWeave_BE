
const jwt = require('jsonwebtoken')
const users = require('../Models/userModel')

// Google authentication callback
const googleAuthCallback = (req, res) => {
    try {
        if (!req.user) {
            return res.redirect(
                'http://localhost:5173/login?error=google_auth_failed'
            )
        }

        // Generate a short-lived handoff token
        const handoffToken = jwt.sign(
            { userId: req.user._id },
            process.env.JWT_SECRET,
            { expiresIn: '1m' }
        )

        // Store the handoff token in an HTTP-only cookie
        res.cookie('skillweave_oauth', handoffToken, {
            httpOnly: true,
            secure: false, // Use true when deployed with HTTPS
            sameSite: 'lax',
            maxAge: 60 * 1000,
            path: '/'
        })

        // Redirect to the frontend callback page
        return res.redirect(
            'http://localhost:5173/oauth/callback'
        )

    } catch (error) {
        console.error('Google callback error:', error)

        return res.redirect(
            'http://localhost:5173/login?error=google_auth_failed'
        )
    }
}

// Exchange handoff cookie for the normal application JWT
const getOAuthSession = async (req, res) => {
    try {
        const handoffToken = req.cookies?.skillweave_oauth

        if (!handoffToken) {
            return res.status(401).json({
                message: 'Authentication session expired'
            })
        }

        // Remove the temporary cookie
        res.clearCookie('skillweave_oauth', {
            httpOnly: true,
            secure: false,
            sameSite: 'lax',
            path: '/'
        })

        // Verify the temporary token
        const decoded = jwt.verify(
            handoffToken,
            process.env.JWT_SECRET
        )

        // Find the authenticated user
        const user = await users.findById(decoded.userId)

        if (!user) {
            return res.status(404).json({
                message: 'User not found'
            })
        }

        // Generate the normal SkillWeave JWT
        const token = jwt.sign(
            {
                userId: user._id,
                role: user.role
            },
            process.env.JWT_SECRET,
            { expiresIn: '1d' }
        )

        return res.status(200).json({
            message: 'Google Authentication Successful',
            token,
            user: {
                id: user._id,
                name: user.name,
                email: user.email,
                role: user.role
            }
        })

    } catch (error) {
        console.error('OAuth session error:', error)

        return res.status(401).json({
            message: 'Invalid or expired authentication session'
        })
    }
}

module.exports = {
    googleAuthCallback,
    getOAuthSession
}
