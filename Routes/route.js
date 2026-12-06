const express = require('express')
const router = new express.Router()
const upload = require('../Middlewares/uploadMiddleware')
const passport = require('../config/passport')
const {
  explainLearningTopic,
  generatePracticeQuestions,
  submitPracticeAnswers,chatWithAITutor
} = require('../Controllers/aiLearningController')
const {
    githubAuthCallback
} = require('../Controllers/githubAuthController')
const {
    googleAuthCallback,
    getOAuthSession
} = require('../Controllers/googleAuthController')
const {
  getAllUsers,
  getUserById
} = require('../Controllers/adminUserController')
const {
    getNotifications,
    getUnreadCount,
    markNotificationRead,
    markAllNotificationsRead
} = require('../Controllers/notificationController')
const {
    userRegister,
    userLogin,
    getUserProfile,
    updateUserProfile,
    forgotPassword,
    resetPassword,
    getInstructorProfile,
    updateInstructorProfile
} = require('../Controllers/userController')
const authMiddleware = require('../Middlewares/authMiddleware')
const roleMiddleware = require('../Middlewares/roleMiddleware')
const {submitInstructorApplication,getMyInstructorApplication
    ,getAllInstructorApplications,reviewInstructorApplication,submitTeachingDemo
}=require('../Controllers/instructorApplicationController')
const {createAssessment,getMyAssessment, submitAssessment, getAssessmentResult}=require('../Controllers/instructorAssessmentController')
const {
  createCourse,
  getMyCourses,
  getCourseForEdit,
  updateCourse,
  deleteCourse,
  getPendingCourses,
  reviewCourse,
  getPublishedCourses,
  updateCourseLessons,
  getEnrolledCourse,
  getInstructorDashboard,
  getAdminCourses
} = require('../Controllers/courseController')
const { getAdminDashboardStats } = require('../Controllers/adminController')
const {
  enrollCourse,
  getMyEnrollments,
  completeLesson,
  getInstructorStudents
} = require('../Controllers/enrollmentController')
const {
  recordActivity,
  getActivitySummary
} = require('../Controllers/activityController')

const { sendContactMessage } = require('../Controllers/contactController')
const {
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
} = require('../Controllers/quizController')

// Student AI Learning Assistant
router.post(
  '/student/ai/explain',
  authMiddleware,
  roleMiddleware('student'),
  explainLearningTopic
)
// Student AI Personalized Practice
router.post(
  '/student/ai/practice',
  authMiddleware,
  roleMiddleware('student'),
  generatePracticeQuestions
)
router.post(
  '/student/ai/practice/:sessionId/submit',
  authMiddleware,
  roleMiddleware('student'),
  submitPracticeAnswers
)
// Student Socratic AI Tutor
router.post(
  '/student/ai/tutor',
  authMiddleware,
  roleMiddleware('student'),
  chatWithAITutor
)
// ================= GITHUB AUTHENTICATION =================

// GitHub Login and Registration
router.get(
    '/auth/github',
    passport.authenticate('github', {
        scope: ['user:email'],
        session: false
    })
)

// GitHub callback
router.get(
    '/auth/github/callback',
    passport.authenticate('github', {
        session: false,
        failureRedirect: 'http://localhost:5173/login?error=github_auth_failed'
    }),
    githubAuthCallback
)
// Google OAuth - Login and Registration
router.get(
    '/auth/google',
    passport.authenticate('google', {
        scope: ['profile', 'email'],
        session: false
    })
)

router.get(
    '/auth/google/callback',
    passport.authenticate('google', {
        session: false,
        failureRedirect: 'http://localhost:5173/login?error=google_auth_failed'
    }),
    googleAuthCallback
)

// Exchange temporary OAuth cookie for SkillWeave JWT
router.get('/auth/oauth/session', getOAuthSession)
// ================= NOTIFICATION ROUTES =================

// Get all notifications
router.get(
    '/notifications',
    authMiddleware,
    getNotifications
)

// Get unread notification count
router.get(
    '/notifications/unread-count',
    authMiddleware,
    getUnreadCount
)

// Mark one notification as read
router.put(
    '/notifications/:id/read',
    authMiddleware,
    markNotificationRead
)

// Mark all notifications as read
router.put(
    '/notifications/read-all',
    authMiddleware,
    markAllNotificationsRead
)
// protected profile route
router.get('/profile',authMiddleware,getUserProfile)
// Instructor Profile
router.get(
    '/instructor/profile',
    authMiddleware,
    roleMiddleware('instructor'),
    getInstructorProfile
)

router.put(
    '/instructor/profile',
    authMiddleware,
    roleMiddleware('instructor'),
    updateInstructorProfile
)
router.post('/register',userRegister)
router.post('/login',userLogin)
router.post('/forgot-password', forgotPassword)
router.post('/reset-password/:token',resetPassword)
router.post('/contact',sendContactMessage)

// Instructor application routes
router.post('/instructor/apply',authMiddleware,submitInstructorApplication)
router.get('/instructor/my-application',authMiddleware,roleMiddleware('student'),getMyInstructorApplication)
// Instructor: create a course
router.post('/instructor/create-course',authMiddleware,roleMiddleware('instructor'),upload.single('thumbnail'),createCourse)
router.get(
  '/instructor/my-courses',
  authMiddleware,
  roleMiddleware('instructor'),
  getMyCourses
)

router.put(
  '/instructor/courses/:id/lessons',
  authMiddleware,
  roleMiddleware('instructor'),
  updateCourseLessons
)
router.post(
  '/instructor/quizzes',
  authMiddleware,
  roleMiddleware('instructor'),
  createQuiz
)

router.get(
  '/instructor/quizzes',
  authMiddleware,
  roleMiddleware('instructor'),
  getMyQuizzes
)
router.patch(
  '/instructor/quizzes/:quizId/publish',
  authMiddleware,
  roleMiddleware('instructor'),
  publishQuiz
)
// Get one quiz for viewing or editing
router.get(
  '/instructor/quizzes/:quizId',
  authMiddleware,
  roleMiddleware('instructor'),
  getQuizById
)

// Update an existing quiz
router.put(
  '/instructor/quizzes/:quizId',
  authMiddleware,
  roleMiddleware('instructor'),
  updateQuiz
)

// Publish or unpublish a quiz
router.patch(
  '/instructor/quizzes/:quizId/status',
  authMiddleware,
  roleMiddleware('instructor'),
  toggleQuizStatus
)

// Delete a quiz
router.delete(
  '/instructor/quizzes/:quizId',
  authMiddleware,
  roleMiddleware('instructor'),
  deleteQuiz
)
// Instructor dashboard
router.get(
  '/instructor/dashboard-stats',
  authMiddleware,
  roleMiddleware('instructor'),
  getInstructorDashboard
)
// Instructor course management
router.post(
  '/instructor/create-course',
  authMiddleware,
  roleMiddleware('instructor'),
  upload.single('thumbnail'),
  createCourse
)

router.get(
  '/instructor/courses/:id',
  authMiddleware,
  roleMiddleware('instructor'),
  getCourseForEdit
)

router.put(
  '/instructor/courses/:id',
  authMiddleware,
  roleMiddleware('instructor'),
  upload.single('thumbnail'),
  updateCourse
)

router.delete(
  '/instructor/courses/:id',
  authMiddleware,
  roleMiddleware('instructor'),
  deleteCourse
)
// Instructor: view enrolled students
router.get(
  '/instructor/students',
  authMiddleware,
  roleMiddleware('instructor'),
  getInstructorStudents
)
// role based access
router.get('/student-dashboard', authMiddleware, roleMiddleware('student'), (req, res) => {
    res.status(200).json("Welcome to Student Dashboard")
})
router.get('/admin-dashboard', authMiddleware, roleMiddleware('admin'), (req, res) => {
    res.status(200).json("Welcome to Admin Dashboard")
})
// Admin User Management
router.get(
  '/admin/users',
  authMiddleware,
  roleMiddleware('admin'),
  getAllUsers
)

router.get(
  '/admin/users/:id',
  authMiddleware,
  roleMiddleware('admin'),
  getUserById
)
// Admin :view all instructor application
router.get('/admin/instructor-applications',authMiddleware,roleMiddleware('admin'),getAllInstructorApplications)
// Admin:approve or reject an application
router.patch('/admin/instructor-applications/:applicationId',authMiddleware,roleMiddleware('admin'),reviewInstructorApplication)
router.get('/admin/assessment/:applicationId',authMiddleware,roleMiddleware('admin'),getAssessmentResult)
router.get('/admin/pending-courses',authMiddleware,roleMiddleware('admin'),getPendingCourses)
router.get('/admin/courses',authMiddleware,roleMiddleware('admin'),getAdminCourses)
router.patch('/admin/courses/:id/review',authMiddleware,roleMiddleware('admin'),reviewCourse)
router.get(
  '/admin/dashboard-stats',
  authMiddleware,
  roleMiddleware('admin'),
  getAdminDashboardStats
)

router.post('/admin/create-assessment',authMiddleware,roleMiddleware('admin'),createAssessment)
router.get('/instructor/my-assessment',authMiddleware,getMyAssessment)
router.post('/instructor/submit-assessment',authMiddleware,submitAssessment)
router.post('/instructor/submit-demo',authMiddleware,submitTeachingDemo)
router.get(
  '/student/published-courses',
  authMiddleware,
  roleMiddleware('student'),
  getPublishedCourses
)
router.post(
  '/student/enroll/:courseId',
  authMiddleware,
  roleMiddleware('student'),
  enrollCourse
)

router.get(
  '/student/my-enrollments',
  authMiddleware,
  roleMiddleware('student'),
  getMyEnrollments
)
router.get(
  '/student/enrolled-courses/:courseId',
  authMiddleware,
  roleMiddleware('student'),
  getEnrolledCourse
)

router.patch(
  '/student/courses/:courseId/lessons/:lessonId/complete',
  authMiddleware,
  roleMiddleware('student'),
  completeLesson
)
router.post(
  '/student/activity/record',
  authMiddleware,
  roleMiddleware('student'),
  recordActivity
)

router.get(
  '/student/activity/summary',
  authMiddleware,
  roleMiddleware('student'),
  getActivitySummary
)
router.get(
  '/student/courses/:courseId/quizzes',
  authMiddleware,
  roleMiddleware('student'),
  getStudentCourseQuizzes
)
router.post(
  '/student/quizzes/:quizId/submit',
  authMiddleware,
  roleMiddleware('student'),
  submitQuizAttempt
)
router.get(
  '/student/quiz-attempts',
  authMiddleware,
  roleMiddleware('student'),
  getMyQuizAttempts
)
router.get(
  '/student/recovery-insights',
  authMiddleware,
  roleMiddleware('student'),
  getRecoveryInsights
)
// Student Profile
router.get('/profile', authMiddleware, getUserProfile)

router.patch(
  '/profile',
  authMiddleware,
  roleMiddleware('student'),
  updateUserProfile
)
module.exports=router