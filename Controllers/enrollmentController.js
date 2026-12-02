const mongoose = require('mongoose')
const Enrollment = require('../Models/enrollmentModel')
const Course = require('../Models/courseModel')
const { createNotification } = require('./notificationController')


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

    // Create notification for the course instructor
    try {
      await createNotification({
        recipient: course.instructor,
        title: 'New Student Enrollment',
        message: `A new student enrolled in your course: ${course.title}`,
        type: 'enrollment',
        link: '/instructor/students'
      })
    } catch (notificationError) {
      console.error('Enrollment notification error:', notificationError)
    }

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

    console.error('Enrollment error:', error)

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

const getInstructorStudents = async (req, res) => {
  try {
    // 1. Find all courses created by the logged-in instructor
    const courses = await Course.find({
      instructor: req.user.userId
    }).select('title lessons')

    if (courses.length === 0) {
      return res.status(200).json({
        students: [],
        stats: {
          totalStudents: 0,
          activeStudents: 0,
          totalCourses: 0,
          averageProgress: 0
        }
      })
    }

    // 2. Get course IDs
    const courseIds = courses.map(course => course._id)

    // 3. Find enrollments belonging to those courses
    const enrollments = await Enrollment.find({
      course: { $in: courseIds }
    })
      .populate('student', 'name email')
      .sort({ createdAt: -1 })

    // 4. Create a course lookup for progress calculation
    const courseMap = new Map(
      courses.map(course => [
        course._id.toString(),
        course
      ])
    )

    // 5. Format enrollment data
    const students = enrollments
      .filter(enrollment => enrollment.student)
      .map(enrollment => {
        const course = courseMap.get(
          enrollment.course.toString()
        )

        const totalLessons = course?.lessons?.length || 0
        const completedLessons =
          enrollment.completedLessons?.length || 0

        const progress = totalLessons > 0
          ? Math.round((completedLessons / totalLessons) * 100)
          : 0

        return {
          id: enrollment._id,
          studentId: enrollment.student._id,
          name: enrollment.student.name,
          email: enrollment.student.email,
          courseId: course._id,
          course: course.title,
          progress,
          enrolledAt: enrollment.createdAt,
          status: progress > 0 ? 'Learning' : 'Not Started'
        }
      })

    // 6. Calculate statistics
    const uniqueStudentIds = new Set(
      students.map(student => student.studentId.toString())
    )

    const progressingStudentIds = new Set(
      students
        .filter(student => student.progress > 0)
        .map(student => student.studentId.toString())
    )

    const averageProgress = students.length > 0
      ? Math.round(
          students.reduce(
            (total, student) => total + student.progress,
            0
          ) / students.length
        )
      : 0

    return res.status(200).json({
      students,
      stats: {
        totalStudents: uniqueStudentIds.size,
        activeStudents: progressingStudentIds.size,
        totalCourses: new Set(
          students.map(student => student.courseId.toString())
        ).size,
        averageProgress
      }
    })

  } catch (error) {
    console.error('Get instructor students error:', error)

    return res.status(500).json({
      message: 'Failed to load instructor students'
    })
  }
}


module.exports = {
  enrollCourse,
  getMyEnrollments,
  completeLesson,
  getInstructorStudents
}