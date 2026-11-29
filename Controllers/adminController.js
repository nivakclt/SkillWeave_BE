const User = require('../Models/userModel')
const Course = require('../Models/courseModel')

const getAdminDashboardStats = async (req, res) => {
  try {
    const [
      totalUsers,
      totalInstructors,
      totalCourses,
      pendingCourses
    ] = await Promise.all([
      User.countDocuments({}),
      User.countDocuments({ role: 'instructor' }),
      Course.countDocuments({}),
      Course.countDocuments({ status: 'pending' })
    ])

    return res.status(200).json({
      totalUsers,
      totalInstructors,
      totalCourses,
      pendingCourses
    })
  } catch (error) {
    console.error('Admin dashboard stats error:', error)

    return res.status(500).json({
      message: 'Failed to fetch dashboard statistics'
    })
  }
}

module.exports = { getAdminDashboardStats }