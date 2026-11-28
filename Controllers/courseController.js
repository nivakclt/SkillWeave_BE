const Course = require('../Models/courseModel')

const createCourse = async (req, res) => {
  try {
    const {
      title,
      subtitle,
      description,
      category,
      level,
      objectives,
      requirements,
      status
    } = req.body

    if (!title?.trim() || !description?.trim() || !category?.trim()) {
      return res.status(400).json({
        message: 'Title, description and category are required'
      })
    }

    if (!['draft', 'pending'].includes(status)) {
      return res.status(400).json({
        message: 'Invalid course status'
      })
    }

    const course = await Course.create({
      title: title.trim(),
      subtitle,
      description: description.trim(),
      category,
      level,
      objectives: objectives || [],
      requirements: requirements || [],
      instructor: req.user.userId,
      status
    })

    return res.status(201).json({
      message: status === 'draft'
        ? 'Course saved as draft'
        : 'Course submitted for approval',
      course
    })
  } catch (error) {
    console.error('Create course error:', error)

    if (error.name === 'ValidationError') {
      return res.status(400).json({
        message: error.message
      })
    }

    return res.status(500).json({
      message: 'Failed to create course'
    })
  }
}

const getMyCourses = async (req, res) => {
  try {
    const courses = await Course.find({
      instructor: req.user.userId
    }).sort({ createdAt: -1 })

    return res.status(200).json({ courses })
  } catch (error) {
    console.error('Get courses error:', error)

    return res.status(500).json({
      message: 'Failed to fetch courses'
    })
  }
}

module.exports = { createCourse, getMyCourses }