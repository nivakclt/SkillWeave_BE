const fs = require('fs')
const path = require('path')
const Quiz = require('../Models/quizModel')
const Course = require('../Models/courseModel')
const Enrollment = require('../Models/enrollmentModel')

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
// Instructor: get one of their own courses
const getCourseForEdit = async (req, res) => {
  try {
    const course = await Course.findOne({
      _id: req.params.id,
      instructor: req.user.userId
    })

    if (!course) {
      return res.status(404).json({
        message: 'Course not found or access denied'
      })
    }

    return res.status(200).json({ course })
  } catch (error) {
    console.error('Get course for edit error:', error)

    return res.status(
      error.name === 'CastError' ? 400 : 500
    ).json({
      message: error.name === 'CastError'
        ? 'Invalid course ID'
        : 'Failed to fetch course'
    })
  }
}
// Instructor: update their own course
const updateCourse = async (req, res) => {
  let newThumbnailPath = ''

  try {
    const course = await Course.findOne({
      _id: req.params.id,
      instructor: req.user.userId
    })

    if (!course) {
      return res.status(404).json({
        message: 'Course not found or access denied'
      })
    }

    const {
      title,
      subtitle,
      description,
      category,
      level,
      objectives,
      requirements,
      lessons,
      status
    } = req.body

    if (
      !title?.trim() ||
      !description?.trim() ||
      !category?.trim()
    ) {
      return res.status(400).json({
        message: 'Title, description and category are required'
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

    if (parsedLessons.some(lesson => !lesson?.title?.trim())) {
      return res.status(400).json({
        message: 'Every lesson must have a title'
      })
    }

    if (!['draft', 'pending'].includes(status)) {
      return res.status(400).json({
        message: 'Invalid course status'
      })
    }

    const oldThumbnail = course.thumbnail

    course.title = title.trim()
    course.subtitle = subtitle || ''
    course.description = description.trim()
    course.category = category.trim()
    course.level = level || 'Beginner'
    course.objectives = parsedObjectives
    course.requirements = parsedRequirements
    course.lessons = parsedLessons

    // A published course must be reviewed again after editing.
    course.status = status

    if (req.file) {
      newThumbnailPath = `/uploads/courses/${req.file.filename}`
      course.thumbnail = newThumbnailPath
    }

    await course.save()

    // Remove the old image only after the course has saved successfully.
    if (req.file && oldThumbnail?.startsWith('/uploads/courses/')) {
      const oldImagePath = path.join(
        __dirname,
        '..',
        oldThumbnail.replace(/^\/+/, '')
      )

      fs.unlink(oldImagePath, (error) => {
        if (error && error.code !== 'ENOENT') {
          console.error('Old thumbnail cleanup error:', error)
        }
      })
    }

    return res.status(200).json({
      message: course.status === 'pending'
        ? 'Course updated and submitted for approval'
        : 'Course updated successfully',
      course
    })
  } catch (error) {
    console.error('Update course error:', error)

    // Remove newly uploaded image if the database update failed.
    if (req.file) {
      const uploadedPath = path.join(
        __dirname,
        '..',
        'uploads',
        'courses',
        req.file.filename
      )

      fs.unlink(uploadedPath, () => {})
    }

    if (
      error.name === 'ValidationError' ||
      error.name === 'CastError'
    ) {
      return res.status(400).json({
        message: error.message
      })
    }

    return res.status(500).json({
      message: 'Failed to update course'
    })
  }
}
// Instructor: delete their own course
const deleteCourse = async (req, res) => {
  try {
    const course = await Course.findOne({
      _id: req.params.id,
      instructor: req.user.userId
    })

    if (!course) {
      return res.status(404).json({
        message: 'Course not found or access denied'
      })
    }

    // Check whether students are enrolled.
    const enrollmentExists = await Enrollment.exists({
      course: course._id
    })

    if (enrollmentExists) {
      return res.status(409).json({
        message: 'This course has enrolled students and cannot be deleted.'
      })
    }

    // Check whether quizzes are linked to this course.
    const quizExists = await Quiz.exists({
      course: course._id
    })

    if (quizExists) {
      return res.status(409).json({
        message: 'This course has quizzes linked to it and cannot be deleted.'
      })
    }

    const thumbnail = course.thumbnail

    await Course.deleteOne({ _id: course._id })

    // Delete the thumbnail file after successful database deletion.
    if (thumbnail?.startsWith('/uploads/courses/')) {
      const thumbnailPath = path.join(
        __dirname,
        '..',
        thumbnail.replace(/^\/+/, '')
      )

      fs.unlink(thumbnailPath, (error) => {
        if (error && error.code !== 'ENOENT') {
          console.error('Thumbnail deletion error:', error)
        }
      })
    }

    return res.status(200).json({
      message: 'Course deleted successfully'
    })
  } catch (error) {
    console.error('Delete course error:', error)

    if (error.name === 'CastError') {
      return res.status(400).json({
        message: 'Invalid course ID'
      })
    }

    return res.status(500).json({
      message: 'Failed to delete course'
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
// Admin: get courses by status
const getAdminCourses = async (req, res) => {
  try {
    const { status } = req.query

    const allowedStatuses = [
      'pending',
      'published',
      'rejected'
    ]

    if (!allowedStatuses.includes(status)) {
      return res.status(400).json({
        message: 'Invalid course status'
      })
    }

    const courses = await Course.find({ status })
      .populate('instructor', 'name email')
      .sort({ createdAt: -1 })

    return res.status(200).json({
      courses
    })
  } catch (error) {
    console.error('Get admin courses error:', error)

    return res.status(500).json({
      message: 'Failed to fetch courses'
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
      message: 'Failed to fetch courses'
    })
  }
}

// Student: get enrolled course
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

// Instructor: get dashboard statistics and recent activity
const getInstructorDashboard = async (req, res) => {
  try {
    const instructorId = req.user.userId

    // Get all courses created by this instructor
    const courses = await Course.find({
      instructor: instructorId
    }).sort({ createdAt: -1 })

    const courseIds = courses.map(course => course._id)

    // Get unique students enrolled in instructor's courses
    const uniqueStudents = courseIds.length
      ? await Enrollment.distinct('student', {
          course: { $in: courseIds }
        })
      : []

    // Calculate course performance
    const coursePerformance = await Promise.all(
      courses.map(async (course) => {
        const enrollments = await Enrollment.find({
          course: course._id
        }).select('completedLessons')

        const totalStudents = enrollments.length
        const totalLessons = course.lessons.length

        const totalCompletion = enrollments.reduce(
          (sum, enrollment) => {
            return sum + (
              totalLessons > 0
                ? Math.min(
                    enrollment.completedLessons.length / totalLessons,
                    1
                  ) * 100
                : 0
            )
          },
          0
        )

        const averageCompletion = totalStudents
          ? Math.round(totalCompletion / totalStudents)
          : 0

        return {
          _id: course._id,
          title: course.title,
          category: course.category,
          status: course.status,
          thumbnail: course.thumbnail,
          totalLessons,
          totalStudents,
          averageCompletion
        }
      })
    )

    // Get latest enrollments
    const recentEnrollments = courseIds.length
      ? await Enrollment.find({
          course: { $in: courseIds }
        })
          .populate('student', 'name email')
          .populate('course', 'title')
          .sort({ createdAt: -1 })
          .limit(5)
      : []

    // Build recent activity from actual database records
    const recentCourseActivity = courses.slice(0, 5).map(course => ({
      type: 'course_created',
      message: `You created "${course.title}"`,
      date: course.createdAt
    }))

    const recentEnrollmentActivity = recentEnrollments.map(enrollment => ({
      type: 'student_enrolled',
      message: `${enrollment.student?.name || 'A student'} enrolled in "${enrollment.course?.title || 'a course'}"`,
      date: enrollment.createdAt
    }))

    const recentActivity = [
      ...recentCourseActivity,
      ...recentEnrollmentActivity
    ]
      .sort((a, b) => new Date(b.date) - new Date(a.date))
      .slice(0, 8)

    return res.status(200).json({
      message: 'Instructor dashboard fetched successfully',

      stats: {
        totalCourses: courses.length,
        publishedCourses: courses.filter(
          course => course.status === 'published'
        ).length,
        pendingCourses: courses.filter(
          course => course.status === 'pending'
        ).length,
        totalStudents: uniqueStudents.length
      },

      coursePerformance,
      recentEnrollments,
      recentActivity
    })

  } catch (error) {
    console.error('Instructor dashboard error:', error)

    return res.status(500).json({
      message: 'Failed to fetch instructor dashboard'
    })
  }
  
}

module.exports = {
  createCourse,
  getMyCourses,
  getCourseForEdit,
  updateCourse,
  deleteCourse,
  updateCourseLessons,
  getPendingCourses,
  getAdminCourses,
  reviewCourse,
  getPublishedCourses,
  getEnrolledCourse,
  getInstructorDashboard
}