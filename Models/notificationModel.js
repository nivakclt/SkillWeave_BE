
const mongoose = require('mongoose')

const notificationSchema = new mongoose.Schema({

    // User who receives the notification
    recipient: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'users',
        required: true
    },

    // Notification heading
    title: {
        type: String,
        required: true,
        trim: true
    },

    // Notification description
    message: {
        type: String,
        required: true,
        trim: true
    },

    // Type of notification
    type: {
        type: String,
        enum: [
            'enrollment',
            'course_approved',
            'course_rejected',
            'quiz_submission',
            'announcement',
            'system'
        ],
        default: 'system'
    },

    // Page to open when notification is clicked
    link: {
        type: String,
        default: ''
    },

    // Read or unread status
    isRead: {
        type: Boolean,
        default: false
    },

    // Time when notification was read
    readAt: {
        type: Date,
        default: null
    }

}, { timestamps: true })

// Improve notification lookup for each user
notificationSchema.index({ recipient: 1, createdAt: -1 })

const Notification = mongoose.model(
    'notifications',
    notificationSchema
)

module.exports = Notification
