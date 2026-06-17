import { useState, useEffect } from 'react'
import { useParams, useNavigate, Link } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext'
import { notesService, quizzesService, statsService } from '../../services/database'
import { aiService } from '../../services/ai'
import toast from 'react-hot-toast'
import {
  ArrowLeft,
  Download,
  Brain,
  Trash2,
  Calendar,
  FileText,
  Loader2,
  Copy,
  Check,
  Key,
  Target,
  Lightbulb,
  FileSearch,
  BookOpen
} from 'lucide-react'

export default function NoteDetail() {
  const { id } = useParams()
  const { user } = useAuth()
  const navigate = useNavigate()

  const [note, setNote] = useState(null)
  const [loading, setLoading] = useState(true)
  const [summaryLoading, setSummaryLoading] = useState(false)
  const [generatingQuiz, setGeneratingQuiz] = useState(false)
  const [copied, setCopied] = useState(null)
  const [activeTab, setActiveTab] = useState('short')

  useEffect(() => {
    loadNote()
  }, [id, user])

  const loadNote = async () => {
    try {
      const data = await notesService.getById(id)
      setNote(data)
    } catch (error) {
      console.error('Error loading note:', error)
      toast.error('Note not found')
      navigate('/library')
    } finally {
      setLoading(false)
    }
  }

  const generateSummary = async () => {
    setSummaryLoading(true)
    try {
      // Create a file object from the stored info
      const simulatedFile = {
        name: note.file_name,
        type: note.file_type
      }

      const summary = await aiService.summarizeNotes(simulatedFile)

      await notesService.update(note.id, {
        summary: summary,
        is_summarized: true
      })

      setNote(prev => ({ ...prev, summary, is_summarized: true }))
      toast.success('Summary generated!')
    } catch (error) {
      console.error('Summary error:', error)
      toast.error('Failed to generate summary')
    } finally {
      setSummaryLoading(false)
    }
  }

  const generateQuiz = async () => {
    setGeneratingQuiz(true)
    try {
      const simulatedFile = {
        name: note.file_name,
        type: note.file_type
      }

      const quizData = await aiService.generateQuiz(simulatedFile, { questionCount: 10 })

      const quiz = await quizzesService.create({
        user_id: user.id,
        note_id: note.id,
        title: `Quiz: ${note.title}`,
        questions: quizData.questions,
        total_questions: quizData.questions.length
      })

      toast.success('Quiz generated!')
      navigate(`/quiz/${quiz.id}`)
    } catch (error) {
      console.error('Quiz error:', error)
      toast.error('Failed to generate quiz')
    } finally {
      setGeneratingQuiz(false)
    }
  }

  const copyToClipboard = async (text, label) => {
    try {
      await navigator.clipboard.writeText(text)
      setCopied(label)
      setTimeout(() => setCopied(null), 2000)
      toast.success('Copied to clipboard!')
    } catch (error) {
      toast.error('Failed to copy')
    }
  }

  const downloadSummary = () => {
    if (!note?.summary) return

    let content = `# ${note.title} - AI Summary\n\n`
    content += `Generated: ${new Date().toLocaleDateString()}\n\n`

    if (note.summary.short_summary) {
      content += `## Short Summary\n${note.summary.short_summary}\n\n`
    }

    if (note.summary.detailed_summary) {
      content += `## Detailed Summary\n${note.summary.detailed_summary}\n\n`
    }

    if (note.summary.key_concepts?.length) {
      content += `## Key Concepts\n${note.summary.key_concepts.map(c => `- ${c}`).join('\n')}\n\n`
    }

    if (note.summary.important_points?.length) {
      content += `## Important Points\n${note.summary.important_points.map(p => `- ${p}`).join('\n')}\n\n`
    }

    const blob = new Blob([content], { type: 'text/markdown' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `${note.title}-summary.md`
    a.click()
    URL.revokeObjectURL(url)
    toast.success('Summary downloaded!')
  }

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="h-12 w-48 skeleton rounded-xl" />
        <div className="h-96 skeleton rounded-xl" />
      </div>
    )
  }

  if (!note) {
    return (
      <div className="text-center py-12">
        <h2 className="text-xl font-semibold mb-4">Note not found</h2>
        <Link to="/library" className="btn-primary">
          Back to Library
        </Link>
      </div>
    )
  }

  const summary = note.summary || {}
  const hasSummary = note.is_summarized && summary

  return (
    <div className="max-w-5xl mx-auto space-y-6 animate-fade-in">
      {/* Header */}
      <div className="flex items-start gap-4">
        <button
          onClick={() => navigate(-1)}
          className="p-2 rounded-xl hover:bg-dark-100 dark:hover:bg-dark-700 transition-colors"
        >
          <ArrowLeft className="w-6 h-6" />
        </button>

        <div className="flex-1">
          <div className="flex items-center gap-3 mb-2">
            <span className="px-3 py-1 text-sm bg-primary-100 dark:bg-primary-900/30 text-primary-700 dark:text-primary-400 rounded-full">
              {note.file_type}
            </span>
            {hasSummary && (
              <span className="badge-success">AI Summarized</span>
            )}
          </div>
          <h1 className="text-3xl font-bold text-dark-900 dark:text-white">{note.title}</h1>
          <div className="flex items-center gap-4 mt-2 text-sm text-dark-500">
            <span className="flex items-center gap-1">
              <Calendar className="w-4 h-4" />
              {new Date(note.created_at).toLocaleDateString()}
            </span>
            {note.file_size && (
              <span>{(note.file_size / 1024).toFixed(1)} KB</span>
            )}
          </div>
        </div>

        <div className="flex gap-2">
          <button
            onClick={generateQuiz}
            disabled={generatingQuiz || summaryLoading}
            className="btn-secondary"
          >
            {generatingQuiz ? (
              <>
                <Loader2 className="w-5 h-5 animate-spin" />
                Generating...
              </>
            ) : (
              <>
                <Brain className="w-5 h-5" />
                Generate Quiz
              </>
            )}
          </button>
          <button
            onClick={() => window.open(note.file_url, '_blank')}
            className="btn-outline"
          >
            <Download className="w-5 h-5" />
            Download
          </button>
        </div>
      </div>

      {/* Summary Section */}
      <div className="card p-6">
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-primary-100 dark:bg-primary-900/30 flex items-center justify-center">
              <FileSearch className="w-5 h-5 text-primary-600 dark:text-primary-400" />
            </div>
            <h2 className="text-xl font-semibold">AI Summary</h2>
          </div>

          {hasSummary && (
            <button onClick={downloadSummary} className="btn-ghost text-sm">
              <Download className="w-4 h-4" />
              Download Summary
            </button>
          )}
        </div>

        {!hasSummary ? (
          <div className="text-center py-12">
            {summaryLoading ? (
              <div className="space-y-4">
                <Loader2 className="w-12 h-12 mx-auto animate-spin text-primary-500" />
                <p className="text-dark-500">Generating AI summary...</p>
              </div>
            ) : (
              <>
                <Lightbulb className="w-12 h-12 mx-auto text-dark-300 dark:text-dark-600 mb-4" />
                <p className="text-dark-600 dark:text-dark-400 mb-6">
                  Generate an AI-powered summary for this note
                </p>
                <button onClick={generateSummary} className="btn-primary">
                  <Brain className="w-5 h-5" />
                  Generate Summary
                </button>
              </>
            )}
          </div>
        ) : (
          <div className="space-y-6">
            {/* Tabs */}
            <div className="flex gap-2 overflow-x-auto no-scrollbar pb-2">
              {[
                { id: 'short', label: 'Short', icon: FileText },
                { id: 'medium', label: 'Medium', icon: BookOpen },
                { id: 'detailed', label: 'Detailed', icon: BookOpen },
                { id: 'key', label: 'Key Points', icon: Key },
                { id: 'exam', label: 'Exam Notes', icon: Target }
              ].map(tab => (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium whitespace-nowrap transition-colors ${
                    activeTab === tab.id
                      ? 'bg-primary-100 dark:bg-primary-900/30 text-primary-700 dark:text-primary-400'
                      : 'text-dark-600 dark:text-dark-400 hover:bg-dark-100 dark:hover:bg-dark-700'
                  }`}
                >
                  <tab.icon className="w-4 h-4" />
                  {tab.label}
                </button>
              ))}
            </div>

            {/* Tab Content */}
            <div className="prose prose-sm dark:prose-invert max-w-none">
              {activeTab === 'short' && summary.short_summary && (
                <SummarySection
                  title="Short Summary"
                  content={summary.short_summary}
                  onCopy={() => copyToClipboard(summary.short_summary, 'short')}
                  copied={copied === 'short'}
                />
              )}

              {activeTab === 'medium' && summary.medium_summary && (
                <SummarySection
                  title="Medium Summary"
                  content={summary.medium_summary}
                  onCopy={() => copyToClipboard(summary.medium_summary, 'medium')}
                  copied={copied === 'medium'}
                />
              )}

              {activeTab === 'detailed' && summary.detailed_summary && (
                <SummarySection
                  title="Detailed Summary"
                  content={summary.detailed_summary}
                  onCopy={() => copyToClipboard(summary.detailed_summary, 'detailed')}
                  copied={copied === 'detailed'}
                />
              )}

              {activeTab === 'key' && (
                <div className="space-y-4">
                  {summary.key_concepts?.length > 0 && (
                    <div className="p-4 rounded-xl bg-dark-50 dark:bg-dark-700/50">
                      <div className="flex items-center justify-between mb-3">
                        <h4 className="font-semibold">Key Concepts</h4>
                        <button
                          onClick={() => copyToClipboard(summary.key_concepts.join('\n'), 'concepts')}
                          className="p-1.5 rounded hover:bg-dark-100 dark:hover:bg-dark-600"
                        >
                          {copied === 'concepts' ? <Check className="w-4 h-4 text-green-500" /> : <Copy className="w-4 h-4" />}
                        </button>
                      </div>
                      <ul className="space-y-2">
                        {summary.key_concepts.map((concept, i) => (
                          <li key={i} className="flex items-start gap-2">
                            <span className="w-1.5 h-1.5 rounded-full bg-primary-500 mt-2 flex-shrink-0" />
                            {concept}
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}

                  {summary.important_points?.length > 0 && (
                    <div className="p-4 rounded-xl bg-dark-50 dark:bg-dark-700/50">
                      <div className="flex items-center justify-between mb-3">
                        <h4 className="font-semibold">Important Points</h4>
                        <button
                          onClick={() => copyToClipboard(summary.important_points.join('\n'), 'points')}
                          className="p-1.5 rounded hover:bg-dark-100 dark:hover:bg-dark-600"
                        >
                          {copied === 'points' ? <Check className="w-4 h-4 text-green-500" /> : <Copy className="w-4 h-4" />}
                        </button>
                      </div>
                      <ul className="space-y-2">
                        {summary.important_points.map((point, i) => (
                          <li key={i} className="flex items-start gap-2">
                            <span className="w-1.5 h-1.5 rounded-full bg-secondary-500 mt-2 flex-shrink-0" />
                            {point}
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}

                  {summary.quick_notes && (
                    <div className="p-4 rounded-xl bg-dark-50 dark:bg-dark-700/50">
                      <div className="flex items-center justify-between mb-3">
                        <h4 className="font-semibold">Quick Notes</h4>
                        <button
                          onClick={() => copyToClipboard(summary.quick_notes, 'quick')}
                          className="p-1.5 rounded hover:bg-dark-100 dark:hover:bg-dark-600"
                        >
                          {copied === 'quick' ? <Check className="w-4 h-4 text-green-500" /> : <Copy className="w-4 h-4" />}
                        </button>
                      </div>
                      <pre className="whitespace-pre-wrap text-sm">{summary.quick_notes}</pre>
                    </div>
                  )}
                </div>
              )}

              {activeTab === 'exam' && summary.exam_notes?.length > 0 && (
                <div className="p-4 rounded-xl bg-dark-50 dark:bg-dark-700/50">
                  <div className="flex items-center justify-between mb-3">
                    <h4 className="font-semibold">Exam Revision Notes</h4>
                    <button
                      onClick={() => copyToClipboard(summary.exam_notes.join('\n'), 'exam')}
                      className="p-1.5 rounded hover:bg-dark-100 dark:hover:bg-dark-600"
                    >
                      {copied === 'exam' ? <Check className="w-4 h-4 text-green-500" /> : <Copy className="w-4 h-4" />}
                    </button>
                  </div>
                  <ul className="space-y-2">
                    {summary.exam_notes.map((note, i) => (
                      <li key={i} className="flex items-start gap-2">
                        <Target className="w-4 h-4 text-accent-500 mt-0.5 flex-shrink-0" />
                        {note}
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>

            {/* Topic Breakdown */}
            {summary.topic_breakdown?.length > 0 && (
              <div className="mt-6 pt-6 border-t border-dark-200 dark:border-dark-700">
                <h3 className="font-semibold mb-4">Topic Breakdown</h3>
                <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
                  {summary.topic_breakdown.map((topic, i) => (
                    <div
                      key={i}
                      className="p-3 rounded-lg bg-dark-50 dark:bg-dark-700/50"
                    >
                      <p className="font-medium text-sm mb-1">{topic.topic}</p>
                      <div className="flex items-center gap-3 text-xs text-dark-500">
                        <span className={`px-2 py-0.5 rounded ${
                          topic.importance === 'High' ? 'bg-red-100 text-red-600' :
                          topic.importance === 'Medium' ? 'bg-yellow-100 text-yellow-600' :
                          'bg-green-100 text-green-600'
                        }`}>
                          {topic.importance}
                        </span>
                        <span>{topic.difficulty}</span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  )
}

function SummarySection({ title, content, onCopy, copied }) {
  return (
    <div className="p-4 rounded-xl bg-dark-50 dark:bg-dark-700/50">
      <div className="flex items-center justify-between mb-3">
        <h4 className="font-semibold">{title}</h4>
        <button
          onClick={onCopy}
          className="p-1.5 rounded hover:bg-dark-100 dark:hover:bg-dark-600 transition-colors"
        >
          {copied ? <Check className="w-4 h-4 text-green-500" /> : <Copy className="w-4 h-4" />}
        </button>
      </div>
      <p className="text-dark-700 dark:text-dark-300 leading-relaxed">{content}</p>
    </div>
  )
}
