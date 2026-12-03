
const LearningActivity = require('../Models/learningActivityModel')

// Get date in Indian Standard Time
const getDateKey = (date = new Date()) => {
  const parts = new Intl.DateTimeFormat('en', {
    timeZone: 'Asia/Kolkata',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit'
  }).formatToParts(date)

  const value = (type) =>
    parts.find((part) => part.type === type).value

  return `${value('year')}-${value('month')}-${value('day')}`
}

// Convert date key into a UTC date for calendar calculations
const getUTCDate = (dateKey) => {
  return new Date(`${dateKey}T00:00:00.000Z`)
}

// Convert UTC date back into YYYY-MM-DD
const formatDateKey = (date) => {
  return date.toISOString().slice(0, 10)
}

// Get authenticated student ID
const getStudentId = (req) => {
  return req.user?.userId || req.user?._id
}

// Record student learning activity
exports.recordActivity = async (req, res) => {
  try {
    const student = getStudentId(req)

    if (!student) {
      return res.status(401).json({
        message: 'Student authentication required'
      })
    }

    const now = new Date()
    const date = getDateKey(now)

    // Create today's activity record if it does not exist
    let activity = await LearningActivity.findOneAndUpdate(
      { student, date },
      {
        $setOnInsert: {
          student,
          date,
          seconds: 0
        }
      },
      {
        upsert: true,
        new: true
      }
    )

    // Allow only one 60-second credit per minute
    const cutoff = new Date(now.getTime() - 60000)

    activity = await LearningActivity.findOneAndUpdate(
      {
        _id: activity._id,
        $or: [
          { lastRecordedAt: null },
          { lastRecordedAt: { $lte: cutoff } }
        ]
      },
      {
        $inc: { seconds: 60 },
        $set: { lastRecordedAt: now }
      },
      { new: true }
    )

    return res.status(200).json({
      message: activity
        ? 'Activity recorded'
        : 'Activity already recorded recently'
    })

  } catch (error) {
    console.error('Record activity error:', error)

    return res.status(500).json({
      message: 'Unable to record learning activity',
      error: error.message
    })
  }
}

// Get student learning summary
exports.getActivitySummary = async (req, res) => {
  try {
    const student = getStudentId(req)

    if (!student) {
      return res.status(401).json({
        message: 'Student authentication required'
      })
    }

    const records = await LearningActivity.find({ student })

    // Calculate total learning hours
    const totalSeconds = records.reduce(
      (sum, record) => sum + Number(record.seconds || 0),
      0
    )

    const learningHours = Number(
      (totalSeconds / 3600).toFixed(2)
    )

    // Collect dates with actual learning activity
    const dates = new Set(
      records
        .filter(record => record.seconds > 0)
        .map(record => record.date)
    )

    const today = getDateKey()

    // Calculate current learning streak
    let cursor = getUTCDate(today)

    // If the student has not studied today,
    // start checking from yesterday
    if (!dates.has(today)) {
      cursor.setUTCDate(cursor.getUTCDate() - 1)
    }

    let currentStreak = 0

    while (dates.has(formatDateKey(cursor))) {
      currentStreak++

      cursor.setUTCDate(cursor.getUTCDate() - 1)
    }

    // Calculate activity for the last 7 calendar days
    const weeklyStart = getUTCDate(today)

    weeklyStart.setUTCDate(weeklyStart.getUTCDate() - 6)

    const startDate = formatDateKey(weeklyStart)

    // Prepare seven days with zero hours initially
    const weeklyMap = {}

    for (let i = 0; i < 7; i++) {
      const date = getUTCDate(startDate)

      date.setUTCDate(date.getUTCDate() + i)

      const dateKey = formatDateKey(date)

      const dayNames = [
        'Sun',
        'Mon',
        'Tue',
        'Wed',
        'Thu',
        'Fri',
        'Sat'
      ]

      weeklyMap[dateKey] = {
        date: dateKey,
        day: dayNames[date.getUTCDay()],
        seconds: 0
      }
    }

    // Add recorded seconds to the corresponding day
    records.forEach(record => {
      if (weeklyMap[record.date]) {
        weeklyMap[record.date].seconds += Number(
          record.seconds || 0
        )
      }
    })

    // Convert daily seconds into hours
    const weeklyActivity = Object.values(weeklyMap).map(item => ({
      day: item.day,
      hours: Number((item.seconds / 3600).toFixed(2))
    }))

    return res.status(200).json({
      learningHours,
      currentStreak,
      weeklyActivity
    })

  } catch (error) {
    console.error('Activity summary error:', error)

    return res.status(500).json({
      message: 'Unable to fetch learning summary',
      error: error.message
    })
  }
}
