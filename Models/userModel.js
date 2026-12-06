
const mongoose = require('mongoose')

const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true
    },

    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true
    },

    password: {
  type: String,
  required: false,
  default: null
},
googleId: {
  type: String,
  default: null
},
githubId: {
    type: String,
    default: null
},

    role: {
      type: String,
      default: 'student',
      enum: ['student', 'instructor', 'admin']
    },

    // Student profile information
    phone: {
      type: String,
      default: '',
      trim: true
    },

    location: {
      type: String,
      default: '',
      trim: true
    },

    education: {
      type: String,
      default: '',
      trim: true
    },

    bio: {
      type: String,
      default: '',
      trim: true,
      maxlength: 500
    },

    instructorStatus: {
      type: String,
      enum: ['not_applied', 'pending', 'approved', 'rejected'],
      default: 'not_applied'
    },

    resetPasswordToken: {
      type: String
    },

    resetPasswordExpires: {
      type: Date
    },

    instructorProfile: {
      teachingDomain: {
        type: String,
        default: ''
      },
      qualifications: {
        type: String,
        default: ''
      },
      experience: {
        type: String,
        default: ''
      },
      portfolioUrl: {
        type: String,
        default: ''
      },
      teachingIntroduction: {
        type: String,
        default: ''
      },
    }
  },
  { timestamps: true }
)

const users = mongoose.model('users', userSchema)

module.exports = users
