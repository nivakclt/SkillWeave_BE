
// Load environment variables
require('dotenv').config()

// Connect MongoDB
require('./dbConnect/db')

const express = require('express')
const cors = require('cors')
const path = require('path')
const cookieParser = require('cookie-parser')
const passport = require('./config/passport')

// Create server instance
const server = express()

// Configure CORS
server.use(cors({
    origin: [
        'http://localhost:5173',
        process.env.FRONTEND_URL
    ].filter(Boolean),
    credentials: true
}))

// Static files for uploaded course images
server.use('/uploads', express.static(path.join(__dirname, 'uploads')))

// JSON middleware
server.use(express.json())

// Cookie parser middleware
server.use(cookieParser())

// Initialize Passport
server.use(passport.initialize())

// Import routes
const router = require('./Routes/route')

// Configure routes
server.use(router)
server.get('/', (req, res) => {
    res.status(200).json({
        success: true,
        message: 'SkillWeave Backend is Running!'
    })
})

// Global error handling middleware
server.use((err, req, res, next) => {
    console.error(err)

    res.status(500).json({
        message: 'Internal Server Error'
    })
})

// Port
const port = process.env.PORT || 3000

// Start server
server.listen(port, () => {
    console.log(`Server Started at ${port} & waiting for client requests`)
})
