const LearningActivity = require('../Models/learningActivityModel')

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

exports.recordActivity = async (req, res) => {
  try {
    const student = req.user._id
    const now = new Date()
    const date = getDateKey(now)

    let activity = await LearningActivity.findOneAndUpdate(
      { student, date },
      {
        $setOnInsert: {
          student,
          date,
          seconds: 0
        }
      },
      { upsert: true, new: true }
    )

    // Credit at most 60 seconds per minute.
    // The first request starts the activity record.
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

    res.status(200).json({
      message: activity
        ? 'Activity recorded'
        : 'Activity already recorded recently'
    })
  } catch (error) {
    res.status(500).json({ message: error.message })
  }
}

exports.getActivitySummary = async (req, res) => {
  try {
    const records = await LearningActivity.find({
      student: req.user._id
    })

    const dates = new Set(
      records
        .filter((record) => record.seconds > 0)
        .map((record) => record.date)
    )

    const cursor = new Date(`${getDateKey()}T00:00:00Z`)

    if (!dates.has(getDateKey())) {
      cursor.setUTCDate(cursor.getUTCDate() - 1)
    }

    let currentStreak = 0

    while (dates.has(cursor.toISOString().slice(0, 10))) {
      currentStreak++
      cursor.setUTCDate(cursor.getUTCDate() - 1)
    }

    const totalSeconds = records.reduce(
      (sum, record) => sum + record.seconds,
      0
    )

    res.status(200).json({
      learningHours: Number((totalSeconds / 3600).toFixed(2)),
      currentStreak
    })
  } catch (error) {
    res.status(500).json({ message: error.message })
  }
}