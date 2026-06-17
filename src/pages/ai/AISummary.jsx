import { useState } from 'react'
import { useAuth } from '../../context/AuthContext'
import { aiService } from '../../services/ai'
import toast from 'react-hot-toast'
import {
  FileText,
  Upload,
  Sparkles,
  Loader2,
  Copy,
  Check,
  Download,
  RefreshCw,
  BookOpen,
  Key,
  Target,
  List
} from 'lucide-react'

export default function AISummary() {
  const { user } = useAuth()
  const [content, setContent] = useState('')
  const [summary, setSummary] = useState(null)
  const [loading, setLoading] = useState(false)
  const [copied, setCopied] = useState(null)
  const [file, setFile] = useState(null)

  const handleFileSelect = (e) => {
    const selectedFile = e.target.files[0]
    if (selectedFile) {
      setFile(selectedFile)
      setSummary(null)  // Clear old summary when new file selected
      setContent('')    // Clear text area too
      toast.success(`Selected: ${selectedFile.name}`)
    }
  }

  const generateSummary = async () => {
    if (!content.trim() && !file) {
      toast.error('Please enter content or select a file')
      return
    }

    setLoading(true)
    setSummary(null)

    try {
      const fileOrText = file || { name: 'text-input.txt', text: () => Promise.resolve(content), type: 'text/plain' }

      const result = await aiService.summarizeNotes(fileOrText)
      setSummary(result)
      toast.success('Summary generated!')
    } catch (error) {
      console.error('Summary error:', error)
      if (error.message?.includes('API key')) {
        toast.error('⚠️ AI API key not configured. Check your .env file.', { duration: 5000 })
      } else if (error.message?.includes('unavailable')) {
        toast.error('AI service unavailable. Check your API key.')
      } else {
        toast.error('Failed to generate summary. Please try again.')
      }
    } finally {
      setLoading(false)
    }
  }

  const copyToClipboard = async (text, label) => {
    await navigator.clipboard.writeText(text)
    setCopied(label)
    setTimeout(() => setCopied(null), 2000)
    toast.success('Copied!')
  }

  const downloadSummary = () => {
    if (!summary) return

    const content = `# AI Summary\n\n## Short Summary\n${summary.short_summary || ''}\n\n## Medium Summary\n${summary.medium_summary || ''}\n\n## Detailed Summary\n${summary.detailed_summary || ''}\n\n## Key Concepts\n${(summary.key_concepts || []).join('\n- ')}\n\n## Important Points\n${(summary.important_points || []).join('\n- ')}\n\n## Exam Notes\n${(summary.exam_notes || []).join('\n- ')}`

    const blob = new Blob([content], { type: 'text/markdown' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = 'ai-summary.md'
    a.click()
    URL.revokeObjectURL(url)
    toast.success('Downloaded!')
  }

  return (
    <div className="max-w-5xl mx-auto space-y-6 animate-fade-in">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-dark-900 dark:text-white">AI Summary Generator</h1>
          <p className="text-dark-500 dark:text-dark-400 mt-1">
            Transform your notes into comprehensive summaries
          </p>
        </div>
        {summary && (
          <button onClick={downloadSummary} className="btn-outline">
            <Download className="w-5 h-5" />
            Download Summary
          </button>
        )}
      </div>

      {/* Input Section */}
      <div className="card p-6">
        <div className="space-y-4">
          <div className="flex items-center gap-4">
            <div className="flex-1">
              <label className="input-label mb-2 block">Paste your content here</label>
              <textarea
                value={content}
                onChange={(e) => setContent(e.target.value)}
                placeholder="Paste your notes, documents, or any study material here..."
                className="input min-h-[200px] resize-y"
                disabled={loading}
              />
            </div>

            <div className="text-center text-dark-400 dark:text-dark-500 py-4">OR</div>

            <div className="flex-1">
              <label className="input-label mb-2 block">Upload a file</label>
              <div
                onClick={() => document.getElementById('summaryFileInput').click()}
                className="drop-zone h-[200px] flex flex-col items-center justify-center cursor-pointer"
              >
                <input
                  type="file"
                  id="summaryFileInput"
                  accept=".pdf,.doc,.docx,.txt,.ppt,.pptx"
                  className="hidden"
                  onChange={handleFileSelect}
                />
                {file ? (
                  <div className="text-center">
                    <FileText className="w-12 h-12 mx-auto text-primary-500 mb-2" />
                    <p className="font-medium">{file.name}</p>
                    <button
                      onClick={(e) => { e.stopPropagation(); setFile(null); }}
                      className="text-sm text-red-500 hover:underline mt-2"
                    >
                      Remove
                    </button>
                  </div>
                ) : (
                  <>
                    <Upload className="w-10 h-10 text-dark-400 mb-2" />
                    <p className="text-dark-600 dark:text-dark-400">Click to upload</p>
                    <p className="text-xs text-dark-400 mt-1">PDF, DOC, TXT, PPT</p>
                  </>
                )}
              </div>
            </div>
          </div>

          <button
            onClick={generateSummary}
            disabled={loading || (!content.trim() && !file)}
            className="btn-primary w-full"
          >
            {loading ? (
              <>
                <Loader2 className="w-5 h-5 animate-spin" />
                Generating Summary...
              </>
            ) : (
              <>
                <Sparkles className="w-5 h-5" />
                Generate AI Summary
              </>
            )}
          </button>
        </div>
      </div>

      {/* Results Section */}
      {loading && !summary && (
        <div className="card p-12 text-center">
          <div className="space-y-4">
            <Loader2 className="w-12 h-12 mx-auto animate-spin text-primary-500" />
            <p className="text-dark-600 dark:text-dark-400">Analyzing your content...</p>
            <div className="flex justify-center gap-1">
              {[1, 2, 3].map(i => (
                <div
                  key={i}
                  className="w-2 h-2 rounded-full bg-primary-500 animate-bounce"
                  style={{ animationDelay: `${i * 0.1}s` }}
                />
              ))}
            </div>
          </div>
        </div>
      )}

      {summary && (
        <div className="space-y-6 animate-slide-up">
          {/* Short Summary */}
          <SummaryCard
            icon={FileText}
            title="Short Summary"
            content={summary.short_summary}
            onCopy={() => copyToClipboard(summary.short_summary, 'short')}
            copied={copied === 'short'}
          />

          {/* Medium Summary */}
          <SummaryCard
            icon={BookOpen}
            title="Medium Summary"
            content={summary.medium_summary}
            onCopy={() => copyToClipboard(summary.medium_summary, 'medium')}
            copied={copied === 'medium'}
          />

          {/* Detailed Summary */}
          <SummaryCard
            icon={BookOpen}
            title="Detailed Summary"
            content={summary.detailed_summary}
            onCopy={() => copyToClipboard(summary.detailed_summary, 'detailed')}
            copied={copied === 'detailed'}
          />

          {/* Key Concepts & Important Points */}
          <div className="grid md:grid-cols-2 gap-4">
            {/* Key Concepts */}
            <div className="card p-5">
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-2">
                  <Key className="w-5 h-5 text-primary-500" />
                  <h3 className="font-semibold">Key Concepts</h3>
                </div>
                <button
                  onClick={() => copyToClipboard(summary.key_concepts?.join('\n') || '', 'concepts')}
                  className="p-1.5 rounded hover:bg-dark-100 dark:hover:bg-dark-700"
                >
                  {copied === 'concepts' ? <Check className="w-4 h-4 text-green-500" /> : <Copy className="w-4 h-4" />}
                </button>
              </div>
              <ul className="space-y-2">
                {(summary.key_concepts || []).map((concept, i) => (
                  <li key={i} className="flex items-start gap-2 text-sm">
                    <span className="w-1.5 h-1.5 rounded-full bg-primary-500 mt-1.5 flex-shrink-0" />
                    {concept}
                  </li>
                ))}
              </ul>
            </div>

            {/* Important Points */}
            <div className="card p-5">
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-2">
                  <Target className="w-5 h-5 text-secondary-500" />
                  <h3 className="font-semibold">Important Points</h3>
                </div>
                <button
                  onClick={() => copyToClipboard(summary.important_points?.join('\n') || '', 'points')}
                  className="p-1.5 rounded hover:bg-dark-100 dark:hover:bg-dark-700"
                >
                  {copied === 'points' ? <Check className="w-4 h-4 text-green-500" /> : <Copy className="w-4 h-4" />}
                </button>
              </div>
              <ul className="space-y-2">
                {(summary.important_points || []).map((point, i) => (
                  <li key={i} className="flex items-start gap-2 text-sm">
                    <span className="w-1.5 h-1.5 rounded-full bg-secondary-500 mt-1.5 flex-shrink-0" />
                    {point}
                  </li>
                ))}
              </ul>
            </div>
          </div>

          {/* Exam Notes */}
          {summary.exam_notes && summary.exam_notes.length > 0 && (
            <div className="card p-5 border-accent-200 dark:border-accent-800">
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-2">
                  <Target className="w-5 h-5 text-accent-500" />
                  <h3 className="font-semibold">Exam Revision Notes</h3>
                </div>
                <button
                  onClick={() => copyToClipboard(summary.exam_notes?.join('\n') || '', 'exam')}
                  className="p-1.5 rounded hover:bg-dark-100 dark:hover:bg-dark-700"
                >
                  {copied === 'exam' ? <Check className="w-4 h-4 text-green-500" /> : <Copy className="w-4 h-4" />}
                </button>
              </div>
              <ul className="space-y-2">
                {summary.exam_notes.map((note, i) => (
                  <li key={i} className="flex items-start gap-2 text-sm">
                    <span className="text-accent-500">▸</span>
                    {note}
                  </li>
                ))}
              </ul>
            </div>
          )}

          {/* Quick Notes */}
          {summary.quick_notes && (
            <div className="card p-5">
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-2">
                  <List className="w-5 h-5 text-primary-500" />
                  <h3 className="font-semibold">Quick Notes</h3>
                </div>
                <button
                  onClick={() => copyToClipboard(summary.quick_notes, 'quick')}
                  className="p-1.5 rounded hover:bg-dark-100 dark:hover:bg-dark-700"
                >
                  {copied === 'quick' ? <Check className="w-4 h-4 text-green-500" /> : <Copy className="w-4 h-4" />}
                </button>
              </div>
              <pre className="whitespace-pre-wrap text-sm bg-dark-50 dark:bg-dark-700/50 p-4 rounded-lg">
                {summary.quick_notes}
              </pre>
            </div>
          )}

          {/* Topic Breakdown */}
          {summary.topic_breakdown && summary.topic_breakdown.length > 0 && (
            <div className="card p-5">
              <h3 className="font-semibold mb-4">Topic Breakdown</h3>
              <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
                {summary.topic_breakdown.map((topic, i) => (
                  <div
                    key={i}
                    className="p-3 rounded-lg bg-dark-50 dark:bg-dark-700/50"
                  >
                    <p className="font-medium text-sm mb-2">{topic.topic}</p>
                    <div className="flex items-center gap-2 text-xs">
                      <span className={`px-2 py-0.5 rounded ${
                        topic.importance === 'High' ? 'bg-red-100 text-red-600 dark:bg-red-900/30' :
                        topic.importance === 'Medium' ? 'bg-yellow-100 text-yellow-600 dark:bg-yellow-900/30' :
                        'bg-green-100 text-green-600 dark:bg-green-900/30'
                      }`}>
                        {topic.importance}
                      </span>
                      <span className="text-dark-500">{topic.difficulty}</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  )
}

function SummaryCard({ icon: Icon, title, content, onCopy, copied }) {
  if (!content) return null

  return (
    <div className="card p-5">
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-2">
          <Icon className="w-5 h-5 text-primary-500" />
          <h3 className="font-semibold">{title}</h3>
        </div>
        <button
          onClick={onCopy}
          className="p-1.5 rounded hover:bg-dark-100 dark:hover:bg-dark-700 transition-colors"
        >
          {copied ? <Check className="w-4 h-4 text-green-500" /> : <Copy className="w-4 h-4" />}
        </button>
      </div>
      <p className="text-dark-700 dark:text-dark-300 leading-relaxed">{content}</p>
    </div>
  )
}
