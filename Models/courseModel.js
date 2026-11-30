const mongoose = require('mongoose')

const lessonSchema = new mongoose.Schema({
    title: {
        type: String,
        required: true,
        trim: true
    },

    content: {
        type: String,
        default: ''
    },

    videoUrl: {
        type: String,
        default: ''
    },

    order: {
        type: Number,
        default: 0
    },
    topic: {
    type: String,
    default: '',
    trim: true
},
})

const courseSchema = new mongoose.Schema(
    {
        title: {
            type: String,
            required: true,
            trim: true
        },

        subtitle: {
            type: String,
            default: ''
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
            enum: [
                'Beginner',
                'Intermediate',
                'Advanced',
                'All Levels'
            ],
            default: 'Beginner'
        },

        instructor: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'users',
            required: true
        },

        status: {
            type: String,
            enum: [
                'draft',
                'pending',
                'published',
                'rejected'
            ],
            default: 'draft'
        },

        objectives: {
            type: [String],
            default: []
        },

        requirements: {
            type: [String],
            default: []
        },

        thumbnail: {
            type: String,
            default: ''
        },

        lessons: {
            type: [lessonSchema],
            default: []
        }
    },
    { timestamps: true }
)

module.exports = mongoose.model('Course', courseSchema)