const mongoose = require('mongoose')

const aiPracticeSessionSchema = new mongoose.Schema(
  {
    student: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true
    },

    course: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Course',
      required: true
    },

    topic: {
      type: String,
      required: true
    },

    questions: [
      {
        question: {
          type: String,
          required: true
        },

        options: {
          type: [String],
          required: true
        },

        correctAnswer: {
          type: Number,
          required: true
        },

        explanation: {
          type: String,
          required: true
        },

        difficulty: {
          type: String,
          enum: ['Easy', 'Medium', 'Hard'],
          required: true
        }
      }
    ],

    submitted: {
      type: Boolean,
      default: false
    }
  },
  {
    timestamps: true
  }
)

module.exports = mongoose.model(
  'AIPracticeSession',
  aiPracticeSessionSchema
)