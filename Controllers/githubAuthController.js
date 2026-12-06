
const jwt = require('jsonwebtoken')

// GitHub authentication callback
const githubAuthCallback = (req, res) => {
    try {
        if (!req.user) {
            return res.redirect(
                'http://localhost:5173/login?error=github_auth_failed'
            )
        }

        // Temporary token for secure session handoff
        const handoffToken = jwt.sign(
            { userId: req.user._id },
            process.env.JWT_SECRET,
            { expiresIn: '1m' }
        )

        // Store temporary token in HTTP-only cookie
        res.cookie('skillweave_oauth', handoffToken, {
            httpOnly: true,
            secure: false, // Change to true in production HTTPS
            sameSite: 'lax',
            maxAge: 60 * 1000,
            path: '/'
        })

        return res.redirect('http://localhost:5173/oauth/callback')

    } catch (error) {
        console.error('GitHub callback error:', error)

        return res.redirect(
            'http://localhost:5173/login?error=github_auth_failed'
        )
    }
}

module.exports = { githubAuthCallback }
