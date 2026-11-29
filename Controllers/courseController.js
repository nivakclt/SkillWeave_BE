const Course = require('../Models/courseModel')

// Parse arrays sent through FormData or JSON
const parseArray = (value, fieldName) => {
  if (value === undefined || value === null || value === '') {
    return []
  }

  const parsed = typeof value === 'string'
    ? JSON.parse(value)
    : value

  if (!Array.isArray(parsed)) {
    throw new Error(`${fieldName} must be an array`)
  }

  return parsed
}

// Create course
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
      lessons,
      status = 'draft'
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

    let parsedObjectives
    let parsedRequirements
    let parsedLessons

    try {
      parsedObjectives = parseArray(objectives, 'Objectives')
      parsedRequirements = parseArray(requirements, 'Requirements')
      parsedLessons = parseArray(lessons, 'Lessons')
    } catch (error) {
      return res.status(400).json({
        message: error.message
      })
    }

    const course = await Course.create({
      title: title.trim(),
      subtitle: subtitle || '',
      description: description.trim(),
      category: category.trim(),
      level: level || 'Beginner',

      objectives: parsedObjectives,
      requirements: parsedRequirements,
      lessons: parsedLessons,

      thumbnail: req.file
        ? `/uploads/courses/${req.file.filename}`
        : '',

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

// Instructor: get own courses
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

// Instructor: add or update lessons in own course
const updateCourseLessons = async (req, res) => {
  try {
    let lessons

    try {
      lessons = parseArray(req.body.lessons, 'Lessons')
    } catch (error) {
      return res.status(400).json({
        message: error.message
      })
    }

    if (lessons.some(lesson => !lesson?.title?.trim())) {
      return res.status(400).json({
        message: 'Every lesson must have a title'
      })
    }

    const course = await Course.findOne({
      _id: req.params.id,
      instructor: req.user.userId
    })

    if (!course) {
      return res.status(404).json({
        message: 'Course not found or access denied'
      })
    }

    course.lessons = lessons
    await course.save()

    return res.status(200).json({
      message: 'Lessons updated successfully',
      course
    })
  } catch (error) {
    console.error('Update lessons error:', error)

    if (error.name === 'ValidationError' || error.name === 'CastError') {
      return res.status(400).json({
        message: error.message
      })
    }

    return res.status(500).json({
      message: 'Failed to update lessons'
    })
  }
}

// Admin: get pending courses
const getPendingCourses = async (req, res) => {
  try {
    const courses = await Course.find({ status: 'pending' })
      .populate('instructor', 'name email')
      .sort({ createdAt: -1 })

    return res.status(200).json({ courses })
  } catch (error) {
    return res.status(500).json({
      message: 'Failed to fetch pending courses'
    })
  }
}

// Admin: approve or reject course
const reviewCourse = async (req, res) => {
  try {
    const { status } = req.body

    if (!['published', 'rejected'].includes(status)) {
      return res.status(400).json({
        message: 'Status must be published or rejected'
      })
    }

    const course = await Course.findOneAndUpdate(
      {
        _id: req.params.id,
        status: 'pending'
      },
      { status },
      {
        new: true,
        runValidators: true
      }
    )

    if (!course) {
      return res.status(404).json({
        message: 'Pending course not found'
      })
    }

    return res.status(200).json({
      message: `Course ${status} successfully`,
      course
    })
  } catch (error) {
    console.error('Review course error:', error)

    return res.status(500).json({
      message: 'Failed to review course'
    })
  }
}

// Student: get published courses
const getPublishedCourses = async (req, res) => {
  try {
    const courses = await Course.find({ status: 'published' })
      .populate('instructor', 'name')
      .sort({ createdAt: -1 })

    return res.status(200).json({ courses })
  } catch (error) {
    console.error('Get published courses error:', error)

    return res.status(500).json({
      message: 'Failed to fetch published courses'
    })
  }
}
// Import your existing enrollment model
const Enrollment = require('../Models/enrollmentModel')

const getEnrolledCourse = async (req, res) => {
  try {
    const enrollment = await Enrollment.findOne({
      student: req.user.userId,
      course: req.params.courseId
    }).populate('course')

    if (
      !enrollment ||
      !enrollment.course ||
      enrollment.course.status !== 'published'
    ) {
      return res.status(404).json({
        message: 'Enrolled course not found'
      })
    }

    return res.status(200).json({
      course: enrollment.course,
        completedLessons: enrollment.completedLessons || []
    })
  } catch (error) {
    return res.status(500).json({
      message: 'Failed to fetch course',
      error: error.message
    })
  }
}

module.exports = {
  createCourse,
  getMyCourses,
  updateCourseLessons,
  getPendingCourses,
  reviewCourse,
  getPublishedCourses,getEnrolledCourse
}