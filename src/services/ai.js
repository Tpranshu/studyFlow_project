// AI Service - Groq/OpenRouter API Integration
// Uses GROQ_API_KEY from environment or fallback to OpenRouter

const GROQ_API_KEY = import.meta.env.VITE_GROQ_API_KEY
const OPENROUTER_API_KEY = import.meta.env.VITE_OPENROUTER_API_KEY

const GROQ_API_URL = 'https://api.groq.com/openai/v1/chat/completions'
const OPENROUTER_API_URL = 'https://openrouter.ai/api/v1/chat/completions'

// ─── PDF Text Extraction using PDF.js (CDN) ─────────────────────────────────
const extractPDFText = async (file) => {
  return new Promise((resolve, reject) => {
    const runExtraction = async () => {
      try {
        const pdfjsLib = window['pdfjs-dist/build/pdf']
        pdfjsLib.GlobalWorkerOptions.workerSrc =
          'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js'

        const arrayBuffer = await file.arrayBuffer()
        const pdf = await pdfjsLib.getDocument({ data: arrayBuffer }).promise

        let fullText = ''
        for (let i = 1; i <= pdf.numPages; i++) {
          const page = await pdf.getPage(i)
          const textContent = await page.getTextContent()
          const pageText = textContent.items.map(item => item.str).join(' ')
          fullText += pageText + '\n'
        }

        if (fullText.trim().length > 50) {
          resolve(fullText.trim())
        } else {
          reject(new Error('No text found in PDF'))
        }
      } catch (err) {
        reject(err)
      }
    }

    if (window['pdfjs-dist/build/pdf']) {
      runExtraction().catch(reject)
    } else {
      const s = document.createElement('script')
      s.src = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js'
      s.onload = () => runExtraction().catch(reject)
      s.onerror = () => reject(new Error('PDF.js load failed'))
      document.head.appendChild(s)
    }
  })
}

// ─── Main file text extractor ─────────────────────────────────────────────────
const extractTextFromFile = async (file) => {
  const fileType = file.name?.split('.').pop().toLowerCase()

  // TXT — read directly
  if (fileType === 'txt' || file.type === 'text/plain') {
    try {
      const text = await file.text()
      if (text && text.trim().length > 50) return text
    } catch (_) {}
  }

  // PDF — use PDF.js for real text extraction
  if (fileType === 'pdf' || file.type === 'application/pdf') {
    try {
      const text = await extractPDFText(file)
      return text
    } catch (err) {
      console.warn('PDF extraction failed:', err)
      return `[PDF File: ${file.name}]\n\nNote: Could not extract text. This may be a scanned/image-based PDF. Please use a text-based PDF for best results.`
    }
  }

  // DOCX — strip XML tags
  if (fileType === 'docx' || fileType === 'doc') {
    try {
      const raw = await file.text()
      const cleaned = raw
        .replace(/<[^>]+>/g, ' ')
        .replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>')
        .replace(/&nbsp;/g, ' ')
        .replace(/\s{3,}/g, '\n')
        .trim()
      if (cleaned.length > 100) return cleaned
    } catch (_) {}
  }

  // PPT/PPTX — try raw text cleaning
  try {
    const raw = await file.text()
    const cleaned = raw
      .replace(/<[^>]+>/g, ' ')
      .replace(/[^\x20-\x7E\n\r\t\u00A0-\uFFFF]/g, ' ')
      .replace(/\s{3,}/g, '\n')
      .trim()
    if (cleaned.length > 200) return cleaned
  } catch (_) {}

  return `[File: ${file.name}] — Could not extract text. Please upload a text-based PDF or TXT file.`
}

// ─── FIX 2: callAI now tells the caller when it's in offline/demo mode ────────
// Previously it silently fell to simulateAIResponse; now it throws so callers
// can show the user a proper "API key missing" message instead of fake output.
const callAI = async (messages, options = {}) => {
  const {
    maxTokens = 4096,
    temperature = 0.7,
    model = 'llama-3.3-70b-versatile'
  } = options

  // Try Groq first
  if (GROQ_API_KEY) {
    try {
      const response = await fetch(GROQ_API_URL, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${GROQ_API_KEY}`
        },
        body: JSON.stringify({
          model,
          messages,
          max_tokens: maxTokens,
          temperature
        })
      })

      if (response.ok) {
        const data = await response.json()
        return data.choices[0].message.content
      }

      const errData = await response.json().catch(() => ({}))
      console.error('Groq API error:', response.status, errData)
    } catch (error) {
      console.error('Groq network error:', error)
    }
  }

  // Fallback to OpenRouter
  if (OPENROUTER_API_KEY) {
    try {
      const response = await fetch(OPENROUTER_API_URL, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${OPENROUTER_API_KEY}`,
          'HTTP-Referer': window.location.origin,
          'X-Title': 'StudyFlow AI'
        },
        body: JSON.stringify({
          model: 'meta-llama/llama-3.3-70b-instruct',
          messages,
          max_tokens: maxTokens,
          temperature
        })
      })

      if (response.ok) {
        const data = await response.json()
        return data.choices[0].message.content
      }

      const errData = await response.json().catch(() => ({}))
      console.error('OpenRouter API error:', response.status, errData)
    } catch (error) {
      console.error('OpenRouter network error:', error)
    }
  }

  // No API key configured – throw so the UI can show a clear error
  if (!GROQ_API_KEY && !OPENROUTER_API_KEY) {
    throw new Error('NO_API_KEY')
  }

  // Keys exist but both failed
  throw new Error('API_UNAVAILABLE')
}

// ─── FIX 3: Chat now surfaces real errors to the UI ──────────────────────────
// The chat function used to silently swallow errors and return a vague string.
// Now errors propagate so AIAssistant.jsx can show the correct toast.
export const aiService = {
  async summarizeNotes(file, options = {}) {
    // FIX: extract real content from the uploaded file every time
    const content = await extractTextFromFile(file)

    const prompt = `You are an expert educational content analyzer. Analyze the following study notes and provide comprehensive summaries.

IMPORTANT: Return ONLY valid JSON, no markdown formatting, no explanations outside the JSON.

Content to analyze:
${content}

Return a JSON object with these exact keys:
{
  "short_summary": "A 2-3 sentence overview",
  "medium_summary": "A paragraph summary of 5-6 sentences",
  "detailed_summary": "A comprehensive summary covering all major points",
  "key_concepts": ["Array of main concepts covered"],
  "important_points": ["Array of crucial points to remember"],
  "exam_notes": ["Array of exam preparation notes"],
  "quick_notes": "Bullet-point style quick reference",
  "topic_breakdown": [{"topic": "Topic name", "importance": "High/Medium/Low", "difficulty": "Easy/Medium/Hard"}]
}`

    try {
      const response = await callAI([{ role: 'user', content: prompt }], {
        maxTokens: 4000,
        temperature: 0.5
      })

      let cleanResponse = response.trim()
      if (cleanResponse.startsWith('```')) {
        cleanResponse = cleanResponse.replace(/```json?\n?/g, '').replace(/```/g, '')
      }

      return JSON.parse(cleanResponse)
    } catch (error) {
      if (error.message === 'NO_API_KEY') {
        throw new Error('AI API key not configured. Please add VITE_GROQ_API_KEY or VITE_OPENROUTER_API_KEY to your .env file.')
      }
      if (error.message === 'API_UNAVAILABLE') {
        throw new Error('AI service is currently unavailable. Please check your API key and try again.')
      }
      throw error
    }
  },

  async generateQuiz(file, options = {}) {
    const { questionCount = 10, questionTypes = ['mcq', 'true_false', 'fill_blank'] } = options

    // FIX: extract actual content from the file passed in (not cached summary)
    const content = await extractTextFromFile(file)

    const prompt = `You are an expert quiz creator. Create a quiz from the following study material.

IMPORTANT: Return ONLY valid JSON, no markdown formatting, no explanations outside the JSON.

Content:
${content}

Generate ${questionCount} questions.
Include these question types: ${questionTypes.join(', ')}

Return JSON with this structure:
{
  "title": "Quiz title based on the actual content",
  "questions": [
    {
      "id": 1,
      "type": "mcq",
      "question": "Question text",
      "options": ["Option A", "Option B", "Option C", "Option D"],
      "correct_answer": 0,
      "explanation": "Why this answer is correct"
    },
    {
      "id": 2,
      "type": "true_false",
      "question": "Statement to evaluate",
      "correct_answer": true,
      "explanation": "Explanation"
    },
    {
      "id": 3,
      "type": "fill_blank",
      "question": "Fill in the _____ with the correct term",
      "correct_answer": "answer",
      "explanation": "Explanation"
    }
  ]
}`

    try {
      const response = await callAI([{ role: 'user', content: prompt }], {
        maxTokens: 4000,
        temperature: 0.7
      })

      let cleanResponse = response.trim()
      if (cleanResponse.startsWith('```')) {
        cleanResponse = cleanResponse.replace(/```json?\n?/g, '').replace(/```/g, '')
      }

      return JSON.parse(cleanResponse)
    } catch (error) {
      if (error.message === 'NO_API_KEY') {
        throw new Error('AI API key not configured. Please add VITE_GROQ_API_KEY or VITE_OPENROUTER_API_KEY to your .env file.')
      }
      if (error.message === 'API_UNAVAILABLE') {
        throw new Error('AI service is currently unavailable. Please check your API key and try again.')
      }
      throw error
    }
  },

  async chat(messages, context = '') {
    const systemPrompt = `You are StudyFlow AI Assistant, a helpful and knowledgeable study companion. You help students understand concepts, solve problems, and learn effectively.

Your capabilities:
- Explain complex concepts in simple terms
- Help with coding and mathematical problems
- Provide study tips and learning strategies
- Generate examples and analogies
- Answer subject-specific questions
- Analyze and explain uploaded notes

Communication style:
- Be friendly, encouraging, and patient
- Use clear explanations with examples
- Break down complex topics into digestible parts
- Provide practical applications when relevant
- Celebrate student progress and efforts

${context ? `Context from uploaded notes:\n${context}\n\n` : ''}Provide helpful, accurate, and educational responses. If unsure about something, acknowledge it honestly.`

    const formattedMessages = [
      { role: 'system', content: systemPrompt },
      ...messages.map(m => ({
        role: m.role,
        content: m.content
      }))
    ]

    // FIX: let errors propagate so AIAssistant shows the right message
    try {
      return await callAI(formattedMessages, {
        maxTokens: 2048,
        temperature: 0.7,
        model: 'llama-3.3-70b-versatile'
      })
    } catch (error) {
      if (error.message === 'NO_API_KEY') {
        throw new Error('AI API key not configured. Please add VITE_GROQ_API_KEY or VITE_OPENROUTER_API_KEY to your .env file.')
      }
      throw error
    }
  },

  async explainConcept(concept, context = '') {
    const prompt = `Explain the concept of "${concept}" in detail.
${context ? `\nContext: ${context}` : ''}

Provide:
1. A clear definition
2. Key principles
3. How it works
4. Real-world examples
5. Common applications
6. Related concepts to explore`

    return await callAI([
      { role: 'system', content: 'You are an expert educator who explains concepts clearly with practical examples.' },
      { role: 'user', content: prompt }
    ], { temperature: 0.6 })
  },

  async solveProblem(problem, type = 'general') {
    const typePrompts = {
      math: 'You are an expert math tutor. Solve this problem step by step, showing all work.',
      coding: 'You are an expert programmer. Help solve this coding problem with clear explanations and code examples.',
      general: 'You are a knowledgeable tutor. Help solve this problem with clear explanations.'
    }

    return await callAI([
      { role: 'system', content: typePrompts[type] || typePrompts.general },
      { role: 'user', content: `Problem: ${problem}\n\nPlease provide a detailed solution.` }
    ], { temperature: 0.5 })
  },

  async getStudyTips(subject = 'general') {
    const prompt = `Provide effective study tips for ${subject === 'general' ? 'learning in general' : `studying ${subject}`}.
Include specific strategies, time management techniques, and memory retention methods.`

    return await callAI([
      { role: 'system', content: 'You are an expert study skills coach.' },
      { role: 'user', content: prompt }
    ], { temperature: 0.7 })
  }
}

export default aiService
