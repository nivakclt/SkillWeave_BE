
const Notification = require('../Models/notificationModel')

// GET ALL NOTIFICATIONS
const getNotifications = async (req, res) => {
    try {
        const notifications = await Notification.find({
            recipient: req.user.userId
        }).sort({ createdAt: -1 })

        res.status(200).json({
            message: 'Notifications Fetched Successfully',
            notifications
        })

    } catch (error) {
        console.log(error)
        res.status(500).json({
            message: 'Unable to Fetch Notifications'
        })
    }
}


// GET UNREAD NOTIFICATION COUNT
const getUnreadCount = async (req, res) => {
    try {
        const unreadCount = await Notification.countDocuments({
            recipient: req.user.userId,
            isRead: false
        })

        res.status(200).json({
            unreadCount
        })

    } catch (error) {
        console.log(error)
        res.status(500).json({
            message: 'Unable to Fetch Unread Count'
        })
    }
}


// MARK ONE NOTIFICATION AS READ
const markNotificationRead = async (req, res) => {
    try {
        const notification = await Notification.findOne({
            _id: req.params.id,
            recipient: req.user.userId
        })

        if (!notification) {
            return res.status(404).json({
                message: 'Notification Not Found'
            })
        }

        notification.isRead = true
        notification.readAt = new Date()

        await notification.save()

        res.status(200).json({
            message: 'Notification Marked as Read',
            notification
        })

    } catch (error) {
        console.log(error)
        res.status(500).json({
            message: 'Unable to Update Notification'
        })
    }
}


// MARK ALL NOTIFICATIONS AS READ
const markAllNotificationsRead = async (req, res) => {
    try {
        await Notification.updateMany(
            {
                recipient: req.user.userId,
                isRead: false
            },
            {
                $set: {
                    isRead: true,
                    readAt: new Date()
                }
            }
        )

        res.status(200).json({
            message: 'All Notifications Marked as Read'
        })

    } catch (error) {
        console.log(error)
        res.status(500).json({
            message: 'Unable to Update Notifications'
        })
    }
}


// CREATE NOTIFICATION
// This function will be reused by other controllers.
const createNotification = async ({
    recipient,
    title,
    message,
    type = 'system',
    link = ''
}) => {
    try {
        const notification = await Notification.create({
            recipient,
            title,
            message,
            type,
            link
        })

        return notification

    } catch (error) {
        console.log('Notification creation error:', error)
        throw error
    }
}


module.exports = {
    getNotifications,
    getUnreadCount,
    markNotificationRead,
    markAllNotificationsRead,
    createNotification
}
