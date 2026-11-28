const InstructorAssessment = require('../Models/instructorAssessmentModel')
const InstructorApplication = require('../Models/instructorApplicationModel')

// Admin creates an assessment
const createAssessment = async (req, res) => {
    try {
        const { applicationId, questions } = req.body

        if (!applicationId || !Array.isArray(questions) || questions.length === 0) {
            return res.status(400).json('Application ID and questions are required')
        }

        const application = await InstructorApplication.findById(applicationId)

        if (!application) {
            return res.status(404).json('Application not found')
        }

        if (application.status !== 'pending') {
            return res.status(400).json('Application is not pending')
        }

        const existing = await InstructorAssessment.findOne({
            application: applicationId
        })

        if (existing) {
            return res.status(409).json('Assessment already exists')
        }

        const assessment = await InstructorAssessment.create({
            application: applicationId,
            teachingDomain: application.teachingDomain,
            questions
        })

        return res.status(201).json({
            message: 'Assessment created successfully',
            assessmentId: assessment._id
        })

    } catch (error) {
        if (error.name === 'ValidationError' || error.name === 'CastError') {
            return res.status(400).json(error.message)
        }

        return res.status(500).json('Internal Server Error')
    }
}

// Applicant views their assessment
const getMyAssessment = async (req, res) => {
    try {
        const application = await InstructorApplication.findOne({
            applicant: req.user.userId
        })

        if (!application) {
            return res.status(404).json('Application not found')
        }

        const assessment = await InstructorAssessment.findOne({
            application: application._id
        }).select('-questions.correctAnswer')

        if (!assessment) {
            return res.status(404).json('Assessment not created yet')
        }

        return res.status(200).json(assessment)

    } catch (error) {
        return res.status(500).json('Internal Server Error')
    }
}
const submitAssessment = async (req, res) => {
    try {
        const { answers } = req.body

        // Find the logged-in student's pending application
        const application = await InstructorApplication.findOne({
            applicant: req.user.userId,
            status: 'pending'
        })

        if (!application) {
            return res.status(404).json('Pending application not found')
        }

        // Find the assessment belonging to this application
        const assessment = await InstructorAssessment.findOne({
            application: application._id
        })

        if (!assessment) {
            return res.status(404).json('Assessment not found')
        }

        const attempts = assessment.attempts ?? 0
        const questions = assessment.questions || []

        // Prevent submissions after passing
        if (
            assessment.status === 'submitted' &&
            assessment.score >= 80
        ) {
            return res.status(409).json('Assessment already passed')
        }

        // Maximum three attempts
        if (attempts >= 3) {
            return res.status(409).json('Maximum attempts reached')
        }

        // Validate submitted answers
        if (
            !questions.length ||
            !Array.isArray(answers) ||
            answers.length !== questions.length ||
            !answers.every((answer, index) =>
                Number.isInteger(answer) &&
                answer >= 0 &&
                answer < (questions[index].options?.length || 0)
            )
        ) {
            return res.status(400).json('Invalid answers')
        }

        // Calculate score on the server
        let correctCount = 0

        questions.forEach((question, index) => {
            if (question.correctAnswer === answers[index]) {
                correctCount++
            }
        })

        const score = Math.round(
            (correctCount / questions.length) * 100
        )

        // Support older documents without an attempts field
        const attemptFilter = attempts === 0
            ? {
                $or: [
                    { attempts: 0 },
                    { attempts: { $exists: false } }
                ]
            }
            : { attempts }

        // Support older documents without a status field
        const statusFilter = assessment.status == null
            ? { status: { $exists: false } }
            : { status: assessment.status }

        // Atomic update prevents concurrent submissions
        const updatedAssessment =
            await InstructorAssessment.findOneAndUpdate(
                {
                    _id: assessment._id,
                    ...statusFilter,
                    ...attemptFilter
                },
                {
                    $set: {
                        score,
                        status: 'submitted',
                        submittedAt: new Date()
                    },
                    $inc: {
                        attempts: 1
                    }
                },
                {
                    returnDocument: 'after',
                    runValidators: true
                }
            )

        if (!updatedAssessment) {
            return res.status(409).json(
                'Assessment changed. Please refresh and try again.'
            )
        }

        return res.status(200).json({
            message: 'Assessment submitted successfully',
            score: updatedAssessment.score,
            status: updatedAssessment.status,
            attempts: updatedAssessment.attempts
        })

    } catch (error) {
        console.error('Submit assessment error:', error)

        return res.status(500).json('Internal Server Error')
    }
}
const getAssessmentResult = async (req, res) => {
  try {
    const assessment = await InstructorAssessment.findOne({
      application: req.params.applicationId
    }).select('status score attempts')

    if (!assessment) {
      return res.status(404).json({
        message: 'Assessment not found'
      })
    }

    return res.status(200).json(assessment)
  } catch (err) {
    return res.status(500).json({
      message: 'Failed to fetch assessment'
    })
  }
}
module.exports = {
    createAssessment,
    getMyAssessment,submitAssessment,getAssessmentResult
}