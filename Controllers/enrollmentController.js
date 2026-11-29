const mongoose = require('mongoose')
const Enrollment = require('../Models/enrollmentModel')
const Course = require('../Models/courseModel')

const enrollCourse = async (req, res) => {
  try {
    const course = await Course.findOne({
      _id: req.params.courseId,
      status: 'published'
    })

    if (!course) {
      return res.status(404).json({
        message: 'Published course not found'
      })
    }

    const enrollment = await Enrollment.create({
      student: req.user.userId,
      course: course._id
    })

    return res.status(201).json({
      message: 'Enrolled successfully',
      enrollment
    })
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({
        message: 'You are already enrolled in this course'
      })
    }

    return res.status(500).json({
      message: 'Enrollment failed'
    })
  }
}

const getMyEnrollments = async (req, res) => {
  try {
    const enrollments = await Enrollment.find({
      student: req.user.userId
    })
      .populate('course')
      .sort({ createdAt: -1 })

    return res.status(200).json({ enrollments })
  } catch (error) {
    return res.status(500).json({
      message: 'Failed to load enrollments'
    })
  }
}

const completeLesson = async (req, res) => {
  try {
    const { courseId, lessonId } = req.params

    if (
      !mongoose.isValidObjectId(courseId) ||
      !mongoose.isValidObjectId(lessonId)
    ) {
      return res.status(400).json({
        message: 'Invalid course or lesson ID'
      })
    }

    const course = await Course.findOne({
      _id: courseId,
      status: 'published',
      'lessons._id': lessonId
    })

    if (!course) {
      return res.status(404).json({
        message: 'Published course or lesson not found'
      })
    }

    const enrollment = await Enrollment.findOneAndUpdate(
      {
        student: req.user.userId,
        course: courseId
      },
      {
        $addToSet: { completedLessons: lessonId }
      },
      { new: true }
    )

    if (!enrollment) {
      return res.status(404).json({
        message: 'You are not enrolled in this course'
      })
    }

    return res.status(200).json({
      message: 'Lesson marked as complete',
      completedLessons: enrollment.completedLessons
    })
  } catch (error) {
    console.error('Complete lesson error:', error)

    return res.status(500).json({
      message: 'Failed to complete lesson'
    })
  }
}

module.exports = {
  enrollCourse,
  getMyEnrollments,
  completeLesson
}