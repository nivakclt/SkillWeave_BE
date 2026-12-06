
const passport = require('passport')
const GoogleStrategy = require('passport-google-oauth20').Strategy
const GitHubStrategy = require('passport-github2').Strategy
const users = require('../Models/userModel')

// ================= GOOGLE AUTHENTICATION =================

passport.use(
    new GoogleStrategy(
        {
            clientID: process.env.GOOGLE_CLIENT_ID,
            clientSecret: process.env.GOOGLE_CLIENT_SECRET,
            callbackURL: process.env.GOOGLE_CALLBACK_URL
        },
        async (accessToken, refreshToken, profile, done) => {
            try {
                const googleId = profile.id
                const email = profile.emails?.[0]?.value?.toLowerCase()
                const emailVerified = profile._json?.email_verified === true

                if (!email || !emailVerified) {
                    return done(null, false, {
                        message: 'Google email is missing or not verified'
                    })
                }

                let user = await users.findOne({ googleId })

                if (user) return done(null, user)

                user = await users.findOne({ email })

                if (user) {
                    if (user.googleId && user.googleId !== googleId) {
                        return done(null, false, {
                            message: 'This email is linked to another Google account'
                        })
                    }

                    user.googleId = googleId
                    await user.save()

                    return done(null, user)
                }

                const newUser = await users.create({
                    name: profile.displayName || email.split('@')[0],
                    email,
                    googleId,
                    password: null,
                    role: 'student'
                })

                return done(null, newUser)

            } catch (error) {
                return done(error, null)
            }
        }
    )
)

// ================= GITHUB AUTHENTICATION =================

passport.use(
    new GitHubStrategy(
        {
            clientID: process.env.GITHUB_CLIENT_ID,
            clientSecret: process.env.GITHUB_CLIENT_SECRET,
            callbackURL: process.env.GITHUB_CALLBACK_URL
        },
        async (accessToken, refreshToken, profile, done) => {
            try {
                const githubId = profile.id

                // Get verified email addresses from GitHub
                const response = await fetch(
                    'https://api.github.com/user/emails',
                    {
                        headers: {
                            Authorization: `Bearer ${accessToken}`,
                            Accept: 'application/vnd.github+json',
                            'User-Agent': 'SkillWeave'
                        }
                    }
                )

                if (!response.ok) {
                    throw new Error('Unable to retrieve GitHub email')
                }

                const emails = await response.json()

                const verifiedEmail = emails.find(
                    email => email.primary && email.verified
                ) || emails.find(email => email.verified)

                if (!verifiedEmail) {
                    return done(null, false, {
                        message: 'No verified GitHub email found'
                    })
                }

                const email = verifiedEmail.email.toLowerCase()

                // Check existing GitHub account
                let user = await users.findOne({ githubId })

                if (user) {
                    return done(null, user)
                }

                // Check whether the email already belongs to a user
                user = await users.findOne({ email })

                if (user) {
                    if (user.githubId && user.githubId !== githubId) {
                        return done(null, false, {
                            message: 'This email is linked to another GitHub account'
                        })
                    }

                    user.githubId = githubId
                    await user.save()

                    return done(null, user)
                }

                // Create a new SkillWeave student account
                const newUser = await users.create({
                    name: profile.displayName ||
                        profile.username ||
                        email.split('@')[0],
                    email,
                    githubId,
                    password: null,
                    role: 'student'
                })

                return done(null, newUser)

            } catch (error) {
                console.error('GitHub authentication error:', error)
                return done(error, null)
            }
        }
    )
)

module.exports = passport
