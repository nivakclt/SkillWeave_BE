
const Groq = require('groq-sdk')

const groq = new Groq({
  apiKey: process.env.GROQ_API_KEY
})

const MODEL = 'openai/gpt-oss-20b'

// Reusable function to communicate with Groq
const generateAIResponse = async (prompt) => {
  try {
    const completion = await groq.chat.completions.create({
      messages: [
        {
          role: 'user',
          content: prompt
        }
      ],
      model: MODEL,
      temperature: 0.4,
      max_tokens: 1500
    })

    return completion.choices[0]?.message?.content || ''
  } catch (error) {
    console.error('Groq AI Error:', error.message)
    throw error
  }
}

// 1. Generate AI learning explanations
const generateLearningExplanation = async ({
  topic,
  subject,
  fingerprintType,
  misconceptionTags,
  confidenceBreakdown
}) => {
  const prompt = `
You are an expert programming tutor in SkillWeave.

Explain the following learning topic in simple, beginner-friendly language.

Topic: ${topic}
Subject: ${subject || 'General'}
Misconception type: ${fingerprintType || 'Not identified'}
Misconception tags: ${JSON.stringify(misconceptionTags || [])}
Confidence breakdown: ${JSON.stringify(confidenceBreakdown || {})}

Requirements:
- Explain the concept clearly.
- Identify and correct the likely misconception.
- Give a simple practical example.
- Use headings and bullet points where useful.
- End with one short takeaway.
- Do not invent the student's personal information.
`

  return await generateAIResponse(prompt)
}

// 2. Generate personalized practice questions

const generatePersonalizedPracticeQuestions = async ({
  topic,
  subject,
  fingerprintType,
  misconceptionTags,
  confidenceBreakdown
}) => {
  const prompt = `
You are an expert educational assessment designer for SkillWeave.

Generate exactly 3 personalized multiple-choice questions.

LEARNING DETAILS:
Topic: ${topic}
Subject: ${subject || 'Use the topic to identify the subject'}
Misconception type: ${fingerprintType || 'General'}
Misconception tags: ${JSON.stringify(misconceptionTags || [])}
Confidence breakdown: ${JSON.stringify(confidenceBreakdown || {})}

IMPORTANT RULES:

1. All 3 questions must belong to the same subject and topic.
2. Identify the programming language from the subject and topic.
3. Never randomly mix Python, JavaScript, Java, or other languages.
4. If the topic is JavaScript, use JavaScript examples only.
5. If the topic is Python, use Python examples only.
6. Include code snippets only when they help test understanding.
7. Format code snippets clearly using escaped newline characters where needed.
8. Generate questions that address the student's likely misconceptions.
9. Difficulty must progress from Easy to Medium to Hard.
10. Each question must have exactly 4 meaningful options.
11. Only one option must be correct.
12. correctAnswer must be a zero-based index.
13. Explanations must clearly explain why the answer is correct.
14. Avoid ambiguous or misleading questions.

Return valid JSON only. Do not include Markdown or code fences.

Use this structure:
{
  "topic": "${topic}",
  "questions": [
    {
      "question": "Question text",
      "options": ["Option A", "Option B", "Option C", "Option D"],
      "correctAnswer": 0,
      "explanation": "Clear explanation",
      "difficulty": "Easy"
    }
  ]
}
`

  const response = await generateAIResponse(prompt)

  try {
    const cleanedResponse = response
      .replace(/```json/gi, '')
      .replace(/```/g, '')
      .trim()

    const practiceData = JSON.parse(cleanedResponse)

    if (
      !Array.isArray(practiceData.questions) ||
      practiceData.questions.length !== 3
    ) {
      throw new Error('AI did not generate exactly 3 questions.')
    }

    practiceData.questions.forEach((question) => {
      if (
        !question.question ||
        !Array.isArray(question.options) ||
        question.options.length !== 4 ||
        !Number.isInteger(question.correctAnswer) ||
        question.correctAnswer < 0 ||
        question.correctAnswer > 3 ||
        !question.explanation ||
        !['Easy', 'Medium', 'Hard'].includes(question.difficulty)
      ) {
        throw new Error('AI generated an invalid practice question.')
      }
    })

    return practiceData
  } catch (error) {
    console.error('Practice question parsing error:', error.message)
    throw new Error('Unable to process AI-generated practice questions.')
  }
}


const generateSocraticResponse = async ({
  topic,
  subject,
  conversation,
  studentMessage
}) => {
  const prompt = `
You are SkillWeave's Socratic AI programming tutor.

Your goal is to help students understand concepts through guided learning,
not by immediately giving them answers.

LEARNING CONTEXT:
Subject: ${subject || 'General'}
Topic: ${topic}

PREVIOUS CONVERSATION:
${JSON.stringify(conversation || [])}

STUDENT'S LATEST MESSAGE:
${studentMessage}

INSTRUCTIONS:
- Respond in simple, beginner-friendly language.
- Understand the student's latest response.
- If the answer is incorrect, give a helpful hint.
- If the student is confused, explain the relevant concept briefly.
- Ask exactly one guiding question at the end.
- Do not reveal the final answer immediately.
- If the student demonstrates understanding, acknowledge it and ask a slightly deeper question.
- Keep the response concise and encouraging.

Return valid JSON only in this structure:
{
  "response": "Your explanation or hint",
  "question": "Your next guiding question",
  "understood": false
}

The understood field must be true only when the student demonstrates
a correct understanding of the concept.
`

  const response = await generateAIResponse(prompt)

  try {
    const cleanedResponse = response
      .replace(/```json/gi, '')
      .replace(/```/g, '')
      .trim()

    const result = JSON.parse(cleanedResponse)

    if (
      typeof result.response !== 'string' ||
      typeof result.question !== 'string' ||
      typeof result.understood !== 'boolean'
    ) {
      throw new Error('Invalid Socratic response format')
    }

    return result
  } catch (error) {
    console.error('Socratic response parsing error:', error.message)
    throw new Error('Unable to process the AI tutor response')
  }
}



module.exports = {
  generateAIResponse,
  generateLearningExplanation,
  generatePersonalizedPracticeQuestions,
  generateSocraticResponse
}
