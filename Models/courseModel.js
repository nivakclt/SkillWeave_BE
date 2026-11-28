const mongoose = require('mongoose')

const courseSchema = new mongoose.Schema(
    {
        title: {
            type: String,
            required: true,
            trim: true
        },

        description: {
            type: String,
            required: true,
            trim: true
        },

        category: {
            type: String,
            required: true
        },

        level: {
            type: String,
            enum: ['Beginner', 'Intermediate', 'Advanced', 'All Levels'],
            default: 'Beginner'
        },

        instructor: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'users',
            required: true
        },

        status: {
            type: String,
            enum: ['draft', 'pending', 'published', 'rejected'],
            default: 'draft'
        },
        subtitle: {
  type: String,
  default: ''
},

objectives: {
  type: [String],
  default: []
},

requirements: {
  type: [String],
  default: []
},
    },
    { timestamps: true }
)

module.exports = mongoose.model('Course', courseSchema)