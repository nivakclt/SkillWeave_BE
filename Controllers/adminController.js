
const User = require('../Models/userModel')
const Course = require('../Models/courseModel')
const InstructorApplication = require('../Models/instructorApplicationModel')

const getAdminDashboardStats = async (req, res) => {
  try {
    const [
      totalUsers,
      totalStudents,
      totalInstructors,
      totalCourses,
      pendingCourses,
      publishedCourses,
      rejectedCourses,
      draftCourses,
      pendingInstructorApplications
    ] = await Promise.all([
      User.countDocuments({}),
      User.countDocuments({ role: 'student' }),
      User.countDocuments({ role: 'instructor' }),

      Course.countDocuments({}),
      Course.countDocuments({ status: 'pending' }),
      Course.countDocuments({ status: 'published' }),
      Course.countDocuments({ status: 'rejected' }),
      Course.countDocuments({ status: 'draft' }),

      InstructorApplication.countDocuments({ status: 'pending' })
    ])

    return res.status(200).json({
      totalUsers,
      totalStudents,
      totalInstructors,
      totalCourses,
      pendingCourses,
      publishedCourses,
      rejectedCourses,
      draftCourses,
      pendingInstructorApplications
    })

  } catch (error) {
    console.error('Admin dashboard stats error:', error)

    return res.status(500).json({
      message: 'Failed to fetch dashboard statistics'
    })
  }
}

module.exports = { getAdminDashboardStats }
