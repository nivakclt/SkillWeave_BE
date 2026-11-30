const mongoose = require('mongoose')

const quizAttemptSchema = new mongoose.Schema(
  {
    student: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'users',
      required: true
    },

    quiz: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Quiz',
      required: true
    },

    course: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Course',
      required: true
    },

    answers: [
      {
        question: {
          type: mongoose.Schema.Types.ObjectId,
          required: true
        },

        selectedAnswer: {
          type: Number,
          required: true
        },

        isCorrect: {
          type: Boolean,
          required: true
        },
         confidence: {
        type: String,
        enum: ['low', 'medium', 'high'],
        required: true
    }
      }
    ],

    score: {
      type: Number,
      required: true
    },

    totalMarks: {
      type: Number,
      required: true
    },

    percentage: {
      type: Number,
      required: true
    },

    passed: {
      type: Boolean,
      required: true
    }
  },
  { timestamps: true }
)

module.exports = mongoose.model(
  'QuizAttempt',
  quizAttemptSchema
)