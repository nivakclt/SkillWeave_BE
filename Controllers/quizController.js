
const Quiz = require('../Models/quizModel')
const Course = require('../Models/courseModel')
const mongoose = require('mongoose')
const Enrollment = require('../Models/enrollmentModel')
const QuizAttempt = require('../Models/quizAttemptModel')

// ==========================================
// CREATE QUIZ
// ==========================================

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

// ==========================================
// GET INSTRUCTOR QUIZZES
// ==========================================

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
    })
      .populate('course', 'title')
      .sort({ createdAt: -1 })

    return res.status(200).json({ quizzes })
  } catch (error) {
    return res.status(500).json({
      message: error.message
    })
  }
}

// ==========================================
// GET QUIZ BY ID
// ==========================================

const getQuizById = async (req, res) => {
  try {
    const instructorId =
      req.user?._id ||
      req.user?.id ||
      req.user?.userId

    const { quizId } = req.params

    if (!mongoose.Types.ObjectId.isValid(quizId)) {
      return res.status(400).json({
        message: 'Invalid quiz ID'
      })
    }

    const quiz = await Quiz.findOne({
      _id: quizId,
      instructor: instructorId
    }).populate('course', 'title')

    if (!quiz) {
      return res.status(404).json({
        message: 'Quiz not found or not owned by you'
      })
    }

    return res.status(200).json({ quiz })
  } catch (error) {
    return res.status(500).json({
      message: error.message
    })
  }
}

// ==========================================
// UPDATE QUIZ
// ==========================================

const updateQuiz = async (req, res) => {
  try {
    const instructorId =
      req.user?._id ||
      req.user?.id ||
      req.user?.userId

    const { quizId } = req.params

    if (!mongoose.Types.ObjectId.isValid(quizId)) {
      return res.status(400).json({
        message: 'Invalid quiz ID'
      })
    }

    const quiz = await Quiz.findOne({
      _id: quizId,
      instructor: instructorId
    })

    if (!quiz) {
      return res.status(404).json({
        message: 'Quiz not found or not owned by you'
      })
    }

    const {
      title,
      description,
      category,
      course,
      duration,
      passingScore,
      questions
    } = req.body

    if (course) {
      const ownedCourse = await Course.findOne({
        _id: course,
        instructor: instructorId
      })

      if (!ownedCourse) {
        return res.status(404).json({
          message: 'Course not found or not owned by you'
        })
      }
    }

    if (
      questions !== undefined &&
      !Array.isArray(questions)
    ) {
      return res.status(400).json({
        message: 'Questions must be an array'
      })
    }

    if (
      questions !== undefined &&
      questions.length === 0
    ) {
      return res.status(400).json({
        message: 'A quiz must contain at least one question'
      })
    }

    if (title !== undefined) quiz.title = title
    if (description !== undefined) quiz.description = description
    if (category !== undefined) quiz.category = category
    if (course !== undefined) quiz.course = course
    if (duration !== undefined) quiz.duration = Number(duration)

    if (passingScore !== undefined) {
      quiz.passingScore = Number(passingScore)
    }

    if (questions !== undefined) {
      quiz.questions = questions
    }

    await quiz.save()

    return res.status(200).json({
      message: 'Quiz updated successfully',
      quiz
    })
  } catch (error) {
    return res.status(400).json({
      message: error.message
    })
  }
}

// ==========================================
// TOGGLE QUIZ STATUS
// ==========================================

const toggleQuizStatus = async (req, res) => {
  try {
    const instructorId =
      req.user?._id ||
      req.user?.id ||
      req.user?.userId

    const { quizId } = req.params

    if (!mongoose.Types.ObjectId.isValid(quizId)) {
      return res.status(400).json({
        message: 'Invalid quiz ID'
      })
    }

    const quiz = await Quiz.findOne({
      _id: quizId,
      instructor: instructorId
    })

    if (!quiz) {
      return res.status(404).json({
        message: 'Quiz not found or not owned by you'
      })
    }

    quiz.status =
      quiz.status === 'published' ? 'draft' : 'published'

    await quiz.save()

    return res.status(200).json({
      message: `Quiz ${quiz.status} successfully`,
      quiz
    })
  } catch (error) {
    return res.status(500).json({
      message: error.message
    })
  }
}

// ==========================================
// DELETE QUIZ
// ==========================================

const deleteQuiz = async (req, res) => {
  try {
    const instructorId =
      req.user?._id ||
      req.user?.id ||
      req.user?.userId

    const { quizId } = req.params

    if (!mongoose.Types.ObjectId.isValid(quizId)) {
      return res.status(400).json({
        message: 'Invalid quiz ID'
      })
    }

    const quiz = await Quiz.findOne({
      _id: quizId,
      instructor: instructorId
    })

    if (!quiz) {
      return res.status(404).json({
        message: 'Quiz not found or not owned by you'
      })
    }

    await QuizAttempt.deleteMany({
      quiz: quiz._id
    })

    await quiz.deleteOne()

    return res.status(200).json({
      message: 'Quiz and its attempts deleted successfully'
    })
  } catch (error) {
    return res.status(500).json({
      message: error.message
    })
  }
}

// ==========================================
// PUBLISH QUIZ
// ==========================================

const publishQuiz = async (req, res) => {
  try {
    const instructorId =
      req.user?._id ||
      req.user?.id ||
      req.user?.userId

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

// ==========================================
// GET STUDENT COURSE QUIZZES
// ==========================================

const getStudentCourseQuizzes = async (req, res) => {
  try {
    const studentId =
      req.user?._id ||
      req.user?.id ||
      req.user?.userId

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

// ==========================================
// SUBMIT QUIZ ATTEMPT
// ==========================================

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

    if (answers.length !== quiz.questions.length) {
      return res.status(400).json({
        message: 'Please answer all questions'
      })
    }

    let score = 0
    let totalMarks = 0

    const evaluatedAnswers = []
    const seenQuestions = new Set()
    const validConfidence = ['low', 'medium', 'high']

    for (const answer of answers) {
      if (
        !answer ||
        !mongoose.Types.ObjectId.isValid(answer.questionId)
      ) {
        return res.status(400).json({
          message: 'Invalid question ID'
        })
      }

      const question = quiz.questions.id(answer.questionId)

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

      if (!validConfidence.includes(answer.confidence)) {
        return res.status(400).json({
          message: 'Invalid confidence level'
        })
      }

      seenQuestions.add(questionId)
    }

    for (const question of quiz.questions) {
      const marks = question.marks || 1
      totalMarks += marks

      const answer = answers.find(
        item =>
          String(item.questionId) === String(question._id)
      )

      const isCorrect =
        answer.selectedAnswer === question.correctAnswer

      if (isCorrect) {
        score += marks
      }

      evaluatedAnswers.push({
        question: question._id,
        selectedAnswer: answer.selectedAnswer,
        isCorrect,
        confidence: answer.confidence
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

// ==========================================
// GET STUDENT QUIZ HISTORY
// ==========================================

const getMyQuizAttempts = async (req, res) => {
  try {
    const studentId =
      req.user?._id ||
      req.user?.id ||
      req.user?.userId

    if (
      !studentId ||
      !mongoose.Types.ObjectId.isValid(studentId)
    ) {
      return res.status(401).json({
        message: 'Valid student ID missing from authentication'
      })
    }

    const attempts = await QuizAttempt.find({
      student: studentId
    })
      .populate({
        path: 'quiz',
        select: 'title passingScore questions',
        options: { strictPopulate: false }
      })
      .populate('course', 'title')
      .sort({ createdAt: -1 })
      .lean()

    return res.status(200).json({
      message: 'Quiz attempts fetched successfully',
      attempts
    })
  } catch (error) {
    return res.status(500).json({
      message: 'Failed to fetch quiz attempts',
      error: error.message
    })
  }
}

// ==========================================
// GET STUDENT LEARNING RECOVERY INSIGHTS
// ==========================================
const getRecoveryInsights = async (req, res) => {
  try {
    const studentId =
      req.user?._id ||
      req.user?.id ||
      req.user?.userId

    if (!studentId) {
      return res.status(401).json({
        message: 'Student not authenticated'
      })
    }

    const attempts = await QuizAttempt.find({
      student: studentId
    })
      .populate('quiz', 'questions')
      .populate('course', 'title')
      .sort({ createdAt: -1 })
      .lean()

    const grouped = new Map()

    // Process every quiz attempt
    for (const attempt of attempts) {
      if (!attempt.quiz || !attempt.course) continue

      // Temporarily group questions by topic within this attempt
      const attemptTopics = new Map()

      for (const answer of attempt.answers) {
        const question = attempt.quiz.questions.find(
          q => String(q._id) === String(answer.question)
        )

        if (!question) continue

        const topic = question.topic || 'General'

        const key = `${attempt.course._id}:${topic}`

        if (!attemptTopics.has(key)) {
          attemptTopics.set(key, {
            name: topic,
            subject: attempt.course.title,
            courseId: attempt.course._id,
            questions: 0,
            correct: 0
          })
        }

        const topicAttempt = attemptTopics.get(key)

        topicAttempt.questions += 1

        if (answer.isCorrect) {
          topicAttempt.correct += 1
        }
      }

      // Merge this attempt's topic results into overall topic data
      for (const [key, topicAttempt] of attemptTopics) {
        if (!grouped.has(key)) {
          grouped.set(key, {
            name: topicAttempt.name,
            subject: topicAttempt.subject,
            courseId: topicAttempt.courseId,

            questions: 0,
            correct: 0,

            lowConfidenceWrong: 0,
            mediumConfidenceWrong: 0,
            highConfidenceWrong: 0,
            knownConfidence: 0,

            tags: new Set(),
            attemptHistory: []
          })
        }

        const item = grouped.get(key)

        item.questions += topicAttempt.questions
        item.correct += topicAttempt.correct

        // Calculate this topic's score in this particular attempt
        const attemptScore = Math.round(
          (topicAttempt.correct / topicAttempt.questions) * 100
        )

        item.attemptHistory.push({
          attemptId: attempt._id,
          date: attempt.createdAt,
          score: attemptScore,
          questions: topicAttempt.questions,
          correctAnswers: topicAttempt.correct,
          incorrectAnswers:
            topicAttempt.questions - topicAttempt.correct
        })
      }

      // Process confidence and misconception information
      for (const answer of attempt.answers) {
        const question = attempt.quiz.questions.find(
          q => String(q._id) === String(answer.question)
        )

        if (!question) continue

        const topic = question.topic || 'General'
        const key = `${attempt.course._id}:${topic}`

        const item = grouped.get(key)

        if (!item) continue

        if (!answer.isCorrect) {
          if (answer.confidence === 'low') {
            item.lowConfidenceWrong += 1
          }

          if (answer.confidence === 'medium') {
            item.mediumConfidenceWrong += 1
          }

          if (answer.confidence === 'high') {
            item.highConfidenceWrong += 1
          }

          // Store misconception tags only for incorrect answers
          for (const tag of question.misconceptionTags || []) {
            item.tags.add(tag)
          }
        }

        if (answer.confidence) {
          item.knownConfidence += 1
        }
      }
    }

    // Prepare final topic insights
    const topics = Array.from(grouped.values()).map(item => {
      const score = Math.round(
        (item.correct / item.questions) * 100
      )

      // Sort attempts from oldest to newest
      const attemptHistory = item.attemptHistory.sort(
        (a, b) =>
          new Date(a.date) - new Date(b.date)
      )

      const attemptCount = attemptHistory.length

      const latestAttempt =
        attemptHistory[attemptCount - 1]

      const previousAttempt =
        attemptCount >= 2
          ? attemptHistory[attemptCount - 2]
          : null

      const latestScore = latestAttempt?.score ?? null

      const previousScore = previousAttempt?.score ?? null

      const scoreImprovement =
        previousScore !== null && latestScore !== null
          ? latestScore - previousScore
          : null

      // Determine recovery progress
      let recoveryStatus

      if (attemptCount < 2) {
        recoveryStatus = 'Not Retried'
      } else if (scoreImprovement > 0) {
        recoveryStatus = 'Improved'
      } else if (scoreImprovement < 0) {
        recoveryStatus = 'Declined'
      } else {
        recoveryStatus = 'No Change'
      }

      // Existing misconception classification
      let fingerprintType
      let level
      let description

      if (item.highConfidenceWrong > 0) {
        fingerprintType = 'Misconception Detected'
        level = 'Needs Attention'

        description =
          'You answered incorrectly despite having high confidence. Review the underlying concepts and reasoning.'
      } else if (item.lowConfidenceWrong > 0) {
        fingerprintType = 'Knowledge Gap'
        level = 'Needs Practice'

        description =
          'Your low-confidence incorrect answers suggest that some concepts need more revision.'
      } else if (item.mediumConfidenceWrong > 0) {
        fingerprintType = 'Uncertain Understanding'
        level = 'Needs Practice'

        description =
          'Your answers suggest partial understanding. Practise this topic to strengthen your knowledge.'
      } else if (score < 70) {
        fingerprintType = 'Needs More Practice'
        level = 'Needs Practice'

        description =
          'Your assessment score indicates that additional practice may improve your understanding.'
      } else {
        fingerprintType = 'Good Understanding'
        level = 'Good Understanding'

        description =
          'You answered the assessed questions correctly. Continue practising to maintain your understanding.'
      }

      return {
        name: item.name,
        subject: item.subject,
        courseId: item.courseId,

        // Existing fields
        questions: item.questions,
        score,
        level,
        fingerprintType,

        confidence:
          item.knownConfidence === 0
            ? 'Confidence not recorded'
            : fingerprintType,

        confidenceBreakdown: {
          low: item.lowConfidenceWrong,
          medium: item.mediumConfidenceWrong,
          high: item.highConfidenceWrong
        },

        correctAnswers: item.correct,
        incorrectAnswers: item.questions - item.correct,

        description,
        tags: Array.from(item.tags),

        // New recovery progress fields
        attemptCount,
        previousScore,
        latestScore,
        scoreImprovement,
        recoveryStatus,
        attemptHistory
      }
    })

    return res.status(200).json({
      topics
    })

  } catch (error) {
    console.error('Recovery insights error:', error)

    return res.status(500).json({
      message: error.message
    })
  }
}
// ==========================================
// EXPORT CONTROLLERS
// ==========================================

module.exports = {
  createQuiz,
  getMyQuizzes,
  getQuizById,
  updateQuiz,
  toggleQuizStatus,
  deleteQuiz,
  publishQuiz,
  getStudentCourseQuizzes,
  submitQuizAttempt,
  getMyQuizAttempts,
  getRecoveryInsights
}
