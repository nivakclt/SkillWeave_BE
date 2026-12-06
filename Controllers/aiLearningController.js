
const mongoose = require('mongoose')
const QuizAttempt = require('../Models/quizAttemptModel')
const Enrollment = require('../Models/enrollmentModel')
const AIPracticeSession = require('../Models/aiPracticeSessionModel')
const Course = require('../Models/courseModel')

const {
  generateLearningExplanation,
  generatePersonalizedPracticeQuestions,
  generateSocraticResponse
} = require('../Services/groqService')


// Generate personalized AI learning explanation
const explainLearningTopic = async (req, res) => {
  try {
    const { courseId, topic } = req.body

    if (!courseId || !topic) {
      return res.status(400).json({
        message: 'Course ID and topic are required'
      })
    }

    if (!mongoose.Types.ObjectId.isValid(courseId)) {
      return res.status(400).json({
        message: 'Invalid course ID'
      })
    }

    if (
      typeof topic !== 'string' ||
      !topic.trim() ||
      topic.length > 150
    ) {
      return res.status(400).json({
        message: 'Please provide a valid topic'
      })
    }

    const studentId = req.user.userId

    if (!studentId) {
      return res.status(401).json({
        message: 'Student authentication information is missing'
      })
    }

    // Verify enrollment
    const enrollment = await Enrollment.findOne({
      student: studentId,
      course: courseId
    })

    if (!enrollment) {
      return res.status(403).json({
        message: 'You are not enrolled in this course'
      })
    }

    // Fetch quiz attempts
    const attempts = await QuizAttempt.find({
      student: studentId,
      course: courseId
    })
      .populate({
        path: 'quiz',
        select: 'title questions'
      })
      .sort({ createdAt: -1 })

    if (!attempts.length) {
      return res.status(404).json({
        message: 'Complete a quiz first to receive personalized AI guidance'
      })
    }

    // Collect topic-specific performance
    const matchingQuestions = []

    attempts.forEach((attempt) => {
      if (!attempt.quiz || !attempt.quiz.questions) return

      attempt.quiz.questions.forEach((question) => {
        if (
          question.topic &&
          question.topic.trim().toLowerCase() === topic.trim().toLowerCase()
        ) {
          const studentAnswer = attempt.answers.find(
            (answer) =>
              answer.question.toString() === question._id.toString()
          )

          if (studentAnswer) {
            matchingQuestions.push({
              isCorrect: studentAnswer.isCorrect,
              confidence: studentAnswer.confidence,
              misconceptionTags: question.misconceptionTags || []
            })
          }
        }
      })
    })

    if (!matchingQuestions.length) {
      return res.status(404).json({
        message: 'No quiz performance data found for this topic'
      })
    }

    // Analyze incorrect answers
    const incorrectAnswers = matchingQuestions.filter(
      (item) => !item.isCorrect
    )

    const confidenceBreakdown = {
      low: incorrectAnswers.filter(
        (item) => item.confidence === 'low'
      ).length,

      medium: incorrectAnswers.filter(
        (item) => item.confidence === 'medium'
      ).length,

      high: incorrectAnswers.filter(
        (item) => item.confidence === 'high'
      ).length
    }

    // Collect misconception tags
    const misconceptionTags = [
      ...new Set(
        incorrectAnswers.flatMap(
          (item) => item.misconceptionTags
        )
      )
    ]

    // Determine learning pattern
    let fingerprintType = 'Good Understanding'

    if (confidenceBreakdown.high > 0) {
      fingerprintType = 'Misconception Detected'
    } else if (confidenceBreakdown.low > 0) {
      fingerprintType = 'Knowledge Gap'
    } else if (confidenceBreakdown.medium > 0) {
      fingerprintType = 'Uncertain Understanding'
    }

    // Generate AI explanation using Groq
    const explanation = await generateLearningExplanation({
      topic: topic.trim(),
      subject: 'Course Learning',
      fingerprintType,
      misconceptionTags,
      confidenceBreakdown
    })

    return res.status(200).json({
      message: 'AI learning explanation generated successfully',
      topic: topic.trim(),
      fingerprintType,
      explanation
    })

  } catch (error) {
    console.error('AI Learning Error:', error)

    return res.status(error.status || 500).json({
      message: error.message || 'Unable to generate AI explanation right now'
    })
  }
}


// Generate personalized AI practice questions
const generatePracticeQuestions = async (req, res) => {
  try {
    const { courseId, topic } = req.body

    if (!courseId || !topic) {
      return res.status(400).json({
        message: 'Course ID and topic are required'
      })
    }

    if (!mongoose.Types.ObjectId.isValid(courseId)) {
      return res.status(400).json({
        message: 'Invalid course ID'
      })
    }

    if (
      typeof topic !== 'string' ||
      !topic.trim() ||
      topic.length > 150
    ) {
      return res.status(400).json({
        message: 'Please provide a valid topic'
      })
    }

    const studentId = req.user.userId

    if (!studentId) {
      return res.status(401).json({
        message: 'Student authentication information is missing'
      })
    }

    // Verify enrollment
    const enrollment = await Enrollment.findOne({
      student: studentId,
      course: courseId
    })

    if (!enrollment) {
      return res.status(403).json({
        message: 'You are not enrolled in this course'
      })
    }

    // Fetch course details
    const course = await Course.findById(courseId)
      .select('title category')

    if (!course) {
      return res.status(404).json({
        message: 'Course not found'
      })
    }

    // Fetch quiz attempts
    const attempts = await QuizAttempt.find({
      student: studentId,
      course: courseId
    })
      .populate({
        path: 'quiz',
        select: 'title questions'
      })
      .sort({ createdAt: -1 })

    if (!attempts.length) {
      return res.status(404).json({
        message: 'Complete a quiz first to receive personalized practice'
      })
    }

    // Collect topic-specific performance
    const matchingQuestions = []

    attempts.forEach((attempt) => {
      if (!attempt.quiz || !attempt.quiz.questions) return

      attempt.quiz.questions.forEach((question) => {
        if (
          question.topic &&
          question.topic.trim().toLowerCase() === topic.trim().toLowerCase()
        ) {
          const studentAnswer = attempt.answers.find(
            (answer) =>
              answer.question.toString() === question._id.toString()
          )

          if (studentAnswer) {
            matchingQuestions.push({
              isCorrect: studentAnswer.isCorrect,
              confidence: studentAnswer.confidence,
              misconceptionTags: question.misconceptionTags || []
            })
          }
        }
      })
    })

    if (!matchingQuestions.length) {
      return res.status(404).json({
        message: 'No quiz performance data found for this topic'
      })
    }

    // Analyze incorrect answers
    const incorrectAnswers = matchingQuestions.filter(
      (item) => !item.isCorrect
    )

    const confidenceBreakdown = {
      low: incorrectAnswers.filter(
        (item) => item.confidence === 'low'
      ).length,

      medium: incorrectAnswers.filter(
        (item) => item.confidence === 'medium'
      ).length,

      high: incorrectAnswers.filter(
        (item) => item.confidence === 'high'
      ).length
    }

    // Collect misconception tags
    const misconceptionTags = [
      ...new Set(
        incorrectAnswers.flatMap(
          (item) => item.misconceptionTags
        )
      )
    ]

    // Determine learning pattern
    let fingerprintType = 'Good Understanding'

    if (confidenceBreakdown.high > 0) {
      fingerprintType = 'Misconception Detected'
    } else if (confidenceBreakdown.low > 0) {
      fingerprintType = 'Knowledge Gap'
    } else if (confidenceBreakdown.medium > 0) {
      fingerprintType = 'Uncertain Understanding'
    }

    // Generate personalized questions using Groq
    const practiceData = await generatePersonalizedPracticeQuestions({
      topic: topic.trim(),
      subject: `${course.title} - ${course.category}`,
      fingerprintType,
      misconceptionTags,
      confidenceBreakdown
    })

    // Save complete questions in MongoDB
    const practiceSession = await AIPracticeSession.create({
      student: studentId,
      course: courseId,
      topic: topic.trim(),
      questions: practiceData.questions
    })

    // Hide correct answers and explanations from the frontend
    const safeQuestions = practiceSession.questions.map((question) => ({
      question: question.question,
      options: question.options,
      difficulty: question.difficulty
    }))

    return res.status(200).json({
      message: 'Personalized practice questions generated successfully',
      sessionId: practiceSession._id,
      topic: topic.trim(),
      questions: safeQuestions
    })

  } catch (error) {
    console.error('AI Practice Error:', error)

    return res.status(error.status || 500).json({
      message: error.message || 'Unable to generate practice questions right now'
    })
  }
}


// Submit and evaluate AI practice answers
const submitPracticeAnswers = async (req, res) => {
  try {
    const { sessionId } = req.params
    const { answers } = req.body
    const studentId = req.user.userId

    // Validate session ID
    if (!mongoose.Types.ObjectId.isValid(sessionId)) {
      return res.status(400).json({
        message: 'Invalid practice session ID'
      })
    }

    // Validate answers
    if (!Array.isArray(answers)) {
      return res.status(400).json({
        message: 'Please submit your answers'
      })
    }

    // Find session belonging to this student
    const session = await AIPracticeSession.findOne({
      _id: sessionId,
      student: studentId
    })

    if (!session) {
      return res.status(404).json({
        message: 'Practice session not found'
      })
    }

    if (session.submitted) {
      return res.status(400).json({
        message: 'This practice session has already been submitted'
      })
    }

    if (answers.length !== session.questions.length) {
      return res.status(400).json({
        message: 'Please answer all questions'
      })
    }

    // Evaluate answers on the backend
    let correctCount = 0

    const results = session.questions.map((question, index) => {
      const selectedAnswer = answers[index]

      const isCorrect =
        Number.isInteger(selectedAnswer) &&
        selectedAnswer === question.correctAnswer

      if (isCorrect) {
        correctCount++
      }

      return {
        question: question.question,
        options: question.options,
        selectedAnswer,
        correctAnswer: question.correctAnswer,
        isCorrect,
        explanation: question.explanation,
        difficulty: question.difficulty
      }
    })

    const totalQuestions = session.questions.length
    const score = Math.round((correctCount / totalQuestions) * 100)

    // Mark session as submitted
    session.submitted = true
    await session.save()

    return res.status(200).json({
      message: 'Practice submitted successfully',
      score,
      correctCount,
      totalQuestions,
      results
    })

  } catch (error) {
    console.error('AI Practice Submission Error:', error)

    return res.status(500).json({
      message: 'Unable to submit practice answers right now'
    })
  }
}

// Handle Socratic AI tutor conversation
const chatWithAITutor = async (req, res) => {
  try {
    const {
      courseId,
      topic,
      studentMessage,
      conversation = []
    } = req.body

    // Validate required fields
    if (!courseId || !topic || !studentMessage) {
      return res.status(400).json({
        message: 'Course ID, topic and student message are required'
      })
    }

    if (!mongoose.Types.ObjectId.isValid(courseId)) {
      return res.status(400).json({
        message: 'Invalid course ID'
      })
    }

    if (
      typeof topic !== 'string' ||
      !topic.trim() ||
      topic.length > 150
    ) {
      return res.status(400).json({
        message: 'Please provide a valid topic'
      })
    }

    if (
      typeof studentMessage !== 'string' ||
      !studentMessage.trim() ||
      studentMessage.length > 1000
    ) {
      return res.status(400).json({
        message: 'Please provide a valid message'
      })
    }

    if (!Array.isArray(conversation) || conversation.length > 10) {
      return res.status(400).json({
        message: 'Invalid conversation history'
      })
    }

    const studentId = req.user.userId

    if (!studentId) {
      return res.status(401).json({
        message: 'Student authentication information is missing'
      })
    }

    // Verify enrollment
    const enrollment = await Enrollment.findOne({
      student: studentId,
      course: courseId
    })

    if (!enrollment) {
      return res.status(403).json({
        message: 'You are not enrolled in this course'
      })
    }

    // Fetch course information
    const course = await Course.findById(courseId)
      .select('title category')

    if (!course) {
      return res.status(404).json({
        message: 'Course not found'
      })
    }

    // Validate and prepare conversation history
    const validConversation = conversation.map((message) => {
      if (
        !message ||
        !['student', 'assistant'].includes(message.role) ||
        typeof message.content !== 'string'
      ) {
        throw new Error('Invalid conversation message')
      }

      return {
        role: message.role,
        content: message.content.slice(0, 1000)
      }
    })

    // Generate the next Socratic tutor response
    const tutorResponse = await generateSocraticResponse({
      topic: topic.trim(),
      subject: `${course.title} - ${course.category}`,
      conversation: validConversation,
      studentMessage: studentMessage.trim()
    })

    return res.status(200).json({
      message: 'AI tutor response generated successfully',
      topic: topic.trim(),
      tutorResponse
    })

  } catch (error) {
    console.error('Socratic AI Tutor Error:', error)

    return res.status(error.status || 500).json({
      message: error.message || 'Unable to generate AI tutor response right now'
    })
  }
}


module.exports = {
  explainLearningTopic,
  generatePracticeQuestions,
  submitPracticeAnswers,
  chatWithAITutor
}