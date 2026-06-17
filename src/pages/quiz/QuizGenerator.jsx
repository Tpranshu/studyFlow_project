import { useState, useEffect } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext'
import { notesService, quizzesService } from '../../services/database'
import { aiService } from '../../services/ai'
import toast from 'react-hot-toast'
import {
  Brain,
  FileText,
  Settings,
  Loader2,
  ArrowRight,
  BookOpen,
  Sparkles
} from 'lucide-react'

export default function QuizGenerator() {
  const location = useLocation()
  const navigate = useNavigate()
  const { user } = useAuth()

  const [notes, setNotes] = useState([])
  const [loading, setLoading] = useState(true)
  const [generating, setGenerating] = useState(false)
  const [selectedNote, setSelectedNote] = useState(location.state?.noteId || null)
  const [config, setConfig] = useState({
    questionCount: 10,
    questionTypes: ['mcq', 'true_false', 'fill_blank']
  })

  useEffect(() => {
    loadNotes()
  }, [user])

  const loadNotes = async () => {
    try {
      const data = await notesService.getAll(user.id)
      setNotes(data)

      if (location.state?.noteId) {
        setSelectedNote(location.state.noteId)
      }
    } catch (error) {
      console.error('Error loading notes:', error)
      toast.error('Failed to load notes')
    } finally {
      setLoading(false)
    }
  }

  const handleTypeToggle = (type) => {
    setConfig(prev => ({
      ...prev,
      questionTypes: prev.questionTypes.includes(type)
        ? prev.questionTypes.filter(t => t !== type)
        : [...prev.questionTypes, type]
    }))
  }

  const generateQuiz = async () => {
    if (!selectedNote) {
      toast.error('Please select a note')
      return
    }

    if (config.questionTypes.length === 0) {
      toast.error('Please select at least one question type')
      return
    }

    setGenerating(true)

    try {
      const note = notes.find(n => n.id === selectedNote)
      if (!note) throw new Error('Note not found')

      // FIX: Fetch actual file content from storage URL instead of reusing cached summary
      let noteContent = note.summary?.detailed_summary || note.summary?.medium_summary || ''

      if (note.file_url) {
        try {
          const res = await fetch(note.file_url)
          if (res.ok) {
            const raw = await res.text()
const cleaned = raw
  .replace(/[\x00-\x1F\x7F-\x9F]/g, ' ')
  .replace(/\s{3,}/g, '\n')
  .trim()
            if (cleaned.length > 200) noteContent = cleaned
          }
        } catch (fetchErr) {
          console.warn('Could not fetch file from storage, using stored summary:', fetchErr)
        }
      }

      const simulatedFile = {
        name: note.file_name || (note.title + '.txt'),
        type: note.file_type || 'text/plain',
        text: () => Promise.resolve(noteContent)
      }

      const quizData = await aiService.generateQuiz(simulatedFile, {
        questionCount: config.questionCount,
        questionTypes: config.questionTypes
      })

      const quiz = await quizzesService.create({
        user_id: user.id,
        note_id: note.id,
        title: `Quiz: ${note.title}`,
        questions: quizData.questions,
        total_questions: quizData.questions.length
      })

      toast.success('Quiz generated successfully!')
      navigate(`/quiz/${quiz.id}`)
    } catch (error) {
      console.error('Quiz generation error:', error)
      toast.error('Failed to generate quiz')
    } finally {
      setGenerating(false)
    }
  }

  if (loading) {
    return (
      <div className="max-w-3xl mx-auto space-y-6">
        <div className="h-12 w-48 skeleton rounded-xl" />
        <div className="card p-6 space-y-4">
          <div className="h-20 skeleton rounded-xl" />
          <div className="h-12 skeleton rounded-xl" />
          <div className="h-12 skeleton rounded-xl" />
        </div>
      </div>
    )
  }

  return (
    <div className="max-w-3xl mx-auto space-y-6 animate-fade-in">
      {/* Header */}
      <div>
        <h1 className="text-3xl font-bold text-dark-900 dark:text-white">Quiz Generator</h1>
        <p className="text-dark-500 dark:text-dark-400 mt-1">
          Create AI-powered quizzes from your notes
        </p>
      </div>

      {/* Note Selection */}
      <div className="card p-6">
        <div className="flex items-center gap-3 mb-4">
          <div className="w-10 h-10 rounded-xl bg-primary-100 dark:bg-primary-900/30 flex items-center justify-center">
            <BookOpen className="w-5 h-5 text-primary-600 dark:text-primary-400" />
          </div>
          <div>
            <h2 className="text-lg font-semibold">Select Notes</h2>
            <p className="text-sm text-dark-500">Choose a note to generate quiz from</p>
          </div>
        </div>

        {notes.length > 0 ? (
          <div className="space-y-2 max-h-64 overflow-y-auto">
            {notes.map(note => (
              <button
                key={note.id}
                onClick={() => setSelectedNote(note.id)}
                className={`w-full p-4 rounded-xl text-left transition-all ${
                  selectedNote === note.id
                    ? 'bg-primary-50 dark:bg-primary-900/20 border-2 border-primary-500'
                    : 'bg-dark-50 dark:bg-dark-700/50 hover:bg-dark-100 dark:hover:bg-dark-700 border-2 border-transparent'
                }`}
              >
                <div className="flex items-center gap-3">
                  <FileText className="w-5 h-5 text-primary-500 flex-shrink-0" />
                  <div className="flex-1 min-w-0">
                    <p className="font-medium truncate">{note.title}</p>
                    <p className="text-xs text-dark-500">{note.file_type} • {new Date(note.created_at).toLocaleDateString()}</p>
                  </div>
                  {note.is_summarized && (
                    <span className="badge-success text-xs">Summarized</span>
                  )}
                </div>
              </button>
            ))}
          </div>
        ) : (
          <div className="text-center py-8">
            <FileText className="w-12 h-12 mx-auto text-dark-300 dark:text-dark-600 mb-3" />
            <p className="text-dark-500">No notes uploaded yet</p>
            <button
              onClick={() => navigate('/upload')}
              className="btn-primary mt-4"
            >
              Upload Notes
            </button>
          </div>
        )}
      </div>

      {/* Quiz Configuration */}
      <div className="card p-6">
        <div className="flex items-center gap-3 mb-6">
          <div className="w-10 h-10 rounded-xl bg-secondary-100 dark:bg-secondary-900/30 flex items-center justify-center">
            <Settings className="w-5 h-5 text-secondary-600 dark:text-secondary-400" />
          </div>
          <div>
            <h2 className="text-lg font-semibold">Quiz Settings</h2>
            <p className="text-sm text-dark-500">Customize your quiz</p>
          </div>
        </div>

        {/* Question Count */}
        <div className="mb-6">
          <label className="input-label mb-3 block">Number of Questions</label>
          <div className="flex gap-3">
            {[10, 20, 50].map(count => (
              <button
                key={count}
                onClick={() => setConfig(prev => ({ ...prev, questionCount: count }))}
                className={`flex-1 py-3 px-4 rounded-xl font-medium transition-all ${
                  config.questionCount === count
                    ? 'bg-primary-500 text-white shadow-lg shadow-primary-500/30'
                    : 'bg-dark-100 dark:bg-dark-700 text-dark-700 dark:text-dark-300 hover:bg-dark-200 dark:hover:bg-dark-600'
                }`}
              >
                {count} Questions
              </button>
            ))}
          </div>
        </div>

        {/* Question Types */}
        <div>
          <label className="input-label mb-3 block">Question Types</label>
          <div className="grid grid-cols-2 gap-3">
            {[
              { id: 'mcq', label: 'Multiple Choice', icon: 'a)' },
              { id: 'true_false', label: 'True / False', icon: '✓' },
              { id: 'fill_blank', label: 'Fill in the Blanks', icon: '_' },
              { id: 'short_answer', label: 'Short Answer', icon: '?' }
            ].map(type => (
              <button
                key={type.id}
                onClick={() => handleTypeToggle(type.id)}
                className={`flex items-center gap-3 p-4 rounded-xl transition-all ${
                  config.questionTypes.includes(type.id)
                    ? 'bg-primary-50 dark:bg-primary-900/20 border-2 border-primary-500'
                    : 'bg-dark-50 dark:bg-dark-700/50 border-2 border-transparent hover:border-dark-300 dark:hover:border-dark-600'
                }`}
              >
                <span className={`w-8 h-8 rounded-lg flex items-center justify-center text-sm font-mono ${
                  config.questionTypes.includes(type.id)
                    ? 'bg-primary-500 text-white'
                    : 'bg-dark-200 dark:bg-dark-600'
                }`}>
                  {type.icon}
                </span>
                <span className="font-medium text-sm">{type.label}</span>
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Generate Button */}
      <button
        onClick={generateQuiz}
        disabled={generating || !selectedNote || config.questionTypes.length === 0}
        className="btn-primary w-full py-4"
      >
        {generating ? (
          <>
            <Loader2 className="w-5 h-5 animate-spin" />
            Generating Quiz...
          </>
        ) : (
          <>
            <Sparkles className="w-5 h-5" />
            Generate Quiz
            <ArrowRight className="w-5 h-5" />
          </>
        )}
      </button>

      {/* Preview Card */}
      <div className="card p-6 bg-gradient-to-r from-primary-50 to-secondary-50 dark:from-primary-900/10 dark:to-secondary-900/10 border-primary-200 dark:border-primary-800">
        <div className="flex items-start gap-4">
          <Brain className="w-10 h-10 text-primary-500 flex-shrink-0" />
          <div>
            <h3 className="font-semibold text-primary-900 dark:text-primary-100 mb-2">
              AI-Powered Quiz
            </h3>
            <p className="text-sm text-primary-700 dark:text-primary-300">
              Our AI analyzes your notes and generates diverse, challenging questions to test your understanding.
              Questions are automatically evaluated with detailed explanations.
            </p>
          </div>
        </div>
      </div>
    </div>
  )
}
