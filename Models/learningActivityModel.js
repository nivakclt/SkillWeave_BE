const mongoose = require('mongoose')

const learningActivitySchema = new mongoose.Schema(
  {
    student: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'users',
      required: true
    },
    date: {
      type: String,
      required: true
    },
    seconds: {
      type: Number,
      default: 0,
      min: 0
    },
    lastRecordedAt: {
      type: Date,
      default: null
    }
  },
  { timestamps: true }
)

learningActivitySchema.index(
  { student: 1, date: 1 },
  { unique: true }
)

module.exports = mongoose.model(
  'LearningActivity',
  learningActivitySchema
)