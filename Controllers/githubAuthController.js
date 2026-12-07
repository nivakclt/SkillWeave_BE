
const jwt = require('jsonwebtoken')

// GitHub authentication callback
const githubAuthCallback = (req, res) => {
    try {
        if (!req.user) {
            return res.redirect(
                `${process.env.FRONTEND_URL}/login?error=github_auth_failed`
            )
        }

        // Create temporary token for secure session handoff
        const handoffToken = jwt.sign(
            { userId: req.user._id },
            process.env.JWT_SECRET,
            { expiresIn: '1m' }
        )

        // Store temporary token in HTTP-only cookie
        res.cookie('skillweave_oauth', handoffToken, {
            httpOnly: true,
            secure: true,
            sameSite: 'none',
            maxAge: 60 * 1000,
            path: '/'
        })

        // Redirect to deployed frontend
        return res.redirect(
            `${process.env.FRONTEND_URL}/oauth/callback`
        )

    } catch (error) {
        console.error('GitHub callback error:', error)

        return res.redirect(
            `${process.env.FRONTEND_URL}/login?error=github_auth_failed`
        )
    }
}

module.exports = { githubAuthCallback }
