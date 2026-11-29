const Quiz = require('../Models/quizModel')
const Course = require('../Models/courseModel')
const mongoose = require('mongoose')
const Enrollment = require('../Models/enrollmentModel')
const QuizAttempt = require('../Models/quizAttemptModel')

const createQuiz = async (req, res) => {
  try {
    const instructorId =
      req.user?._id ||
      req.user?.id ||
      req.user?.userId

    if (!instructorId) {
      return res.status(401).json({
        message: 'Instructor ID missing from authentication'
      })
    }
    const course = await Course.findOne({
  _id: req.body.course,
  instructor: instructorId
})

if (!course) {
  return res.status(404).json({
    message: 'Course not found or not owned by you'
  })
}
    const quiz = await Quiz.create({
      ...req.body,
      instructor: instructorId
    })

    return res.status(201).json({
      message: 'Quiz created successfully',
      quiz
    })
  } catch (error) {
    return res.status(400).json({
      message: error.message
    })
  }
}

const getMyQuizzes = async (req, res) => {
  try {
    const instructorId =
      req.user?._id ||
      req.user?.id ||
      req.user?.userId

    if (!instructorId) {
      return res.status(401).json({
        message: 'Instructor ID missing from authentication'
      })
    }

    const quizzes = await Quiz.find({
      instructor: instructorId
    }).sort({ createdAt: -1 })

    return res.status(200).json({ quizzes })
  } catch (error) {
    return res.status(500).json({
      message: error.message
    })
  }
}
const publishQuiz = async (req, res) => {
  try {
    const instructorId =
      req.user?._id || req.user?.id || req.user?.userId

    if (!instructorId) {
      return res.status(401).json({
        message: 'Instructor ID missing'
      })
    }

    const quiz = await Quiz.findOne({
      _id: req.params.quizId,
      instructor: instructorId
    })

    if (!quiz) {
      return res.status(404).json({
        message: 'Quiz not found or not owned by you'
      })
    }

    quiz.status = 'published'
    await quiz.save()

    return res.status(200).json({
      message: 'Quiz published successfully',
      quiz
    })
  } catch (error) {
    return res.status(500).json({
      message: error.message
    })
  }
}
const getStudentCourseQuizzes = async (req, res) => {
  try {
    const studentId =
      req.user?._id || req.user?.id || req.user?.userId

    const { courseId } = req.params

    if (!studentId) {
      return res.status(401).json({
        message: 'Student not authenticated'
      })
    }

    if (!mongoose.Types.ObjectId.isValid(courseId)) {
      return res.status(400).json({
        message: 'Invalid course ID'
      })
    }

    const enrollment = await Enrollment.findOne({
      student: studentId,
      course: courseId
    })

    if (!enrollment) {
      return res.status(403).json({
        message: 'You are not enrolled in this course'
      })
    }

    const quizzes = await Quiz.find({
  course: courseId,
  status: 'published'
})
  .select('-questions.correctAnswer -questions.misconceptionTags')
  .lean()

    return res.status(200).json({
      message: 'Course quizzes fetched successfully',
      quizzes
    })
  } catch (error) {
    return res.status(500).json({
      message: error.message
    })
  }
}
const submitQuizAttempt = async (req, res) => {
  try {
    const studentId =
      req.user?._id ||
      req.user?.id ||
      req.user?.userId

    const { quizId } = req.params
    const { answers } = req.body

    if (!studentId) {
      return res.status(401).json({
        message: 'Student not authenticated'
      })
    }

    if (!mongoose.Types.ObjectId.isValid(quizId)) {
      return res.status(400).json({
        message: 'Invalid quiz ID'
      })
    }

    if (!Array.isArray(answers)) {
      return res.status(400).json({
        message: 'Answers must be an array'
      })
    }

    const quiz = await Quiz.findOne({
      _id: quizId,
      status: 'published'
    })

    if (!quiz) {
      return res.status(404).json({
        message: 'Published quiz not found'
      })
    }

    const enrollment = await Enrollment.findOne({
      student: studentId,
      course: quiz.course
    })

    if (!enrollment) {
      return res.status(403).json({
        message: 'You are not enrolled in this course'
      })
    }

    if (!quiz.questions.length) {
      return res.status(400).json({
        message: 'Quiz has no questions'
      })
    }

    let score = 0
    let totalMarks = 0
    const evaluatedAnswers = []
    const seenQuestions = new Set()

    for (const answer of answers) {
      const question = quiz.questions.id(
        answer.questionId
      )

      if (!question) {
        return res.status(400).json({
          message: 'Invalid question ID'
        })
      }

      const questionId = String(question._id)

      if (seenQuestions.has(questionId)) {
        return res.status(400).json({
          message: 'Duplicate question answer'
        })
      }

      if (
        !Number.isInteger(answer.selectedAnswer) ||
        answer.selectedAnswer < 0 ||
        answer.selectedAnswer >= question.options.length
      ) {
        return res.status(400).json({
          message: 'Invalid selected answer'
        })
      }

      seenQuestions.add(questionId)
    }

    for (const question of quiz.questions) {
      const marks = question.marks || 1
      totalMarks += marks

      const answer = answers.find(
        (item) =>
          String(item.questionId) === String(question._id)
      )

      const selectedAnswer =
        answer?.selectedAnswer ?? -1

      const isCorrect =
        selectedAnswer === question.correctAnswer

      if (isCorrect) {
        score += marks
      }

      evaluatedAnswers.push({
        question: question._id,
        selectedAnswer,
        isCorrect
      })
    }

    const percentage = Number(
      ((score / totalMarks) * 100).toFixed(2)
    )

    const attempt = await QuizAttempt.create({
      student: studentId,
      quiz: quiz._id,
      course: quiz.course,
      answers: evaluatedAnswers,
      score,
      totalMarks,
      percentage,
      passed: percentage >= quiz.passingScore
    })

    return res.status(201).json({
      message: 'Quiz submitted successfully',
      result: {
        attemptId: attempt._id,
        score: attempt.score,
        totalMarks: attempt.totalMarks,
        percentage: attempt.percentage,
        passed: attempt.passed
      }
    })
  } catch (error) {
    return res.status(500).json({
      message: error.message
    })
  }
}

module.exports = {
  createQuiz,
  getMyQuizzes,publishQuiz,getStudentCourseQuizzes,submitQuizAttempt
}