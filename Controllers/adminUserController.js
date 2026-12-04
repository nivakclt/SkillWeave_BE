
const User = require('../Models/userModel')

// Get all users with search and role filtering
const getAllUsers = async (req, res) => {
  try {
    const { search = '', role = '' } = req.query

    const filter = {}

    // Filter by role
    if (role && ['student', 'instructor', 'admin'].includes(role)) {
      filter.role = role
    }

    // Search by name or email
    if (search.trim()) {
      filter.$or = [
        { name: { $regex: search.trim(), $options: 'i' } },
        { email: { $regex: search.trim(), $options: 'i' } }
      ]
    }

    const users = await User.find(filter)
      .select('-password -resetPasswordToken -resetPasswordExpires')
      .sort({ createdAt: -1 })

    return res.status(200).json({
      message: 'Users fetched successfully',
      totalUsers: users.length,
      users
    })

  } catch (error) {
    console.error('Get all users error:', error)

    return res.status(500).json({
      message: 'Failed to fetch users'
    })
  }
}

// Get one user by ID
const getUserById = async (req, res) => {
  try {
    const user = await User.findById(req.params.id)
      .select('-password -resetPasswordToken -resetPasswordExpires')

    if (!user) {
      return res.status(404).json({
        message: 'User not found'
      })
    }

    return res.status(200).json({
      message: 'User details fetched successfully',
      user
    })

  } catch (error) {
    console.error('Get user details error:', error)

    return res.status(500).json({
      message: 'Failed to fetch user details'
    })
  }
}

module.exports = {
  getAllUsers,
  getUserById
}
