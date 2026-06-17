import { useState, useEffect, useCallback } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext'
import { quizzesService, statsService } from '../../services/database'
import toast from 'react-hot-toast'
import {
  Clock,
  ChevronRight,
  ChevronLeft,
  Check,
  X,
  AlertCircle,
  Loader2,
  Trophy,
  RotateCcw,
  Home,
  FileText
} from 'lucide-react'

export default function QuizPage() {
  const { id } = useParams()
  const { user } = useAuth()
  const navigate = useNavigate()

  const [quiz, setQuiz] = useState(null)
  const [loading, setLoading] = useState(true)
  const [currentQuestion, setCurrentQuestion] = useState(0)
  const [answers, setAnswers] = useState({})
  const [showResult, setShowResult] = useState(false)
  const [timeElapsed, setTimeElapsed] = useState(0)
  const [submitting, setSubmitting] = useState(false)

  useEffect(() => {
    if (id) loadQuiz()
  }, [id, user])

  useEffect(() => {
    if (quiz && !showResult) {
      const timer = setInterval(() => {
        setTimeElapsed(prev => prev + 1)
      }, 1000)
      return () => clearInterval(timer)
    }
  }, [quiz, showResult])

  const loadQuiz = async () => {
    try {
      const data = await quizzesService.getById(id)
      setQuiz(data)
    } catch (error) {
      console.error('Error loading quiz:', error)
      toast.error('Quiz not found')
      navigate('/quiz')
    } finally {
      setLoading(false)
    }
  }

  const handleAnswer = (answer) => {
    setAnswers(prev => ({
      ...prev,
      [currentQuestion]: answer
    }))
  }

  const nextQuestion = () => {
    if (currentQuestion < quiz.questions.length - 1) {
      setCurrentQuestion(prev => prev + 1)
    }
  }

  const prevQuestion = () => {
    if (currentQuestion > 0) {
      setCurrentQuestion(prev => prev - 1)
    }
  }

  const submitQuiz = async () => {
    const unanswered = quiz.questions.filter((_, i) =>
      answers[i] === undefined || answers[i] === ''
    )

    if (unanswered.length > 0) {
      const confirm = window.confirm(
        `You have ${unanswered.length} unanswered question(s). Submit anyway?`
      )
      if (!confirm) return
    }

    setSubmitting(true)

    try {
      let correct = 0
      quiz.questions.forEach((q, i) => {
        const userAnswer = answers[i]
        if (q.type === 'mcq') {
          if (userAnswer === q.correct_answer) correct++
        } else if (q.type === 'true_false') {
          if (userAnswer === q.correct_answer) correct++
        } else if (q.type === 'fill_blank') {
          const normalizedAnswer = (userAnswer || '').toString().toLowerCase().trim()
          const normalizedCorrect = q.correct_answer.toString().toLowerCase().trim()
          if (normalizedAnswer === normalizedCorrect) correct++
        }
      })

      const score = Math.round((correct / quiz.questions.length) * 100)

      await quizzesService.update(quiz.id, {
        completed_at: new Date().toISOString(),
        correct_answers: correct,
        score: score,
        time_taken: timeElapsed
      })

      await quizzesService.saveAttempt({
        user_id: user.id,
        quiz_id: quiz.id,
        answers: answers,
        score: score,
        correct_answers: correct,
        time_taken: timeElapsed
      })

      await statsService.incrementQuiz(user.id, score)

      setQuiz(prev => ({
        ...prev,
        completed_at: new Date().toISOString(),
        correct_answers: correct,
        score: score
      }))

      setShowResult(true)
      toast.success('Quiz completed!')
    } catch (error) {
      console.error('Error submitting quiz:', error)
      toast.error('Failed to submit quiz')
    } finally {
      setSubmitting(false)
    }
  }

  const restartQuiz = () => {
    setAnswers({})
    setCurrentQuestion(0)
    setTimeElapsed(0)
    setShowResult(false)
  }

  const formatTime = (seconds) => {
    const mins = Math.floor(seconds / 60)
    const secs = seconds % 60
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`
  }

  if (loading) {
    return (
      <div className="max-w-3xl mx-auto">
        <div className="card p-8">
          <div className="space-y-4">
            <div className="h-8 w-full skeleton rounded" />
            <div className="h-48 skeleton rounded-xl" />
            <div className="flex gap-4">
              <div className="h-12 flex-1 skeleton rounded-xl" />
              <div className="h-12 flex-1 skeleton rounded-xl" />
              <div className="h-12 flex-1 skeleton rounded-xl" />
            </div>
          </div>
        </div>
      </div>
    )
  }

  if (!quiz) {
    return (
      <div className="text-center py-12">
        <AlertCircle className="w-12 h-12 mx-auto text-dark-300 mb-4" />
        <h2 className="text-xl font-semibold mb-2">Quiz not found</h2>
        <button onClick={() => navigate('/quiz')} className="btn-primary mt-4">
          Back to Quiz Generator
        </button>
      </div>
    )
  }

  if (showResult) {
    return <QuizResult
      quiz={quiz}
      answers={answers}
      timeElapsed={timeElapsed}
      onRestart={restartQuiz}
      onGoHome={() => navigate('/dashboard')}
    />
  }

  const question = quiz.questions[currentQuestion]
  const progress = ((currentQuestion + 1) / quiz.questions.length) * 100
  const answeredCount = Object.keys(answers).length

  return (
    <div className="max-w-3xl mx-auto space-y-6 animate-fade-in">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-dark-900 dark:text-white">{quiz.title}</h1>
          <p className="text-dark-500">Question {currentQuestion + 1} of {quiz.questions.length}</p>
        </div>
        <div className="flex items-center gap-4">
          <div className="flex items-center gap-2 px-4 py-2 rounded-lg bg-dark-100 dark:bg-dark-700">
            <Clock className="w-5 h-5 text-primary-500" />
            <span className="font-mono font-semibold">{formatTime(timeElapsed)}</span>
          </div>
          <div className="px-4 py-2 rounded-lg bg-primary-100 dark:bg-primary-900/30 text-primary-700 dark:text-primary-400">
            {answeredCount}/{quiz.questions.length} answered
          </div>
        </div>
      </div>

      {/* Progress Bar */}
      <div className="progress h-2">
        <div
          className="progress-bar bg-primary-500"
          style={{ width: `${progress}%` }}
        />
      </div>

      {/* Question Card */}
      <div className="card p-8">
        {/* Question Type Badge */}
        <div className="mb-4">
          <span className={`px-3 py-1 rounded-full text-xs font-semibold uppercase ${
            question.type === 'mcq' ? 'bg-primary-100 text-primary-700 dark:bg-primary-900/30 dark:text-primary-400' :
            question.type === 'true_false' ? 'bg-secondary-100 text-secondary-700 dark:bg-secondary-900/30 dark:text-secondary-400' :
            question.type === 'fill_blank' ? 'bg-accent-100 text-accent-700 dark:bg-accent-900/30 dark:text-accent-400' :
            'bg-dark-100 text-dark-700 dark:bg-dark-700 dark:text-dark-300'
          }`}>
            {question.type === 'mcq' ? 'Multiple Choice' :
             question.type === 'true_false' ? 'True/False' :
             question.type === 'fill_blank' ? 'Fill in the Blank' : 'Short Answer'}
          </span>
        </div>

        {/* Question */}
        <h2 className="text-xl font-semibold mb-6">{question.question}</h2>

        {/* Answer Options */}
        <div className="space-y-3">
          {question.type === 'mcq' && (
            question.options.map((option, i) => (
              <button
                key={i}
                onClick={() => handleAnswer(i)}
                className={`w-full p-4 rounded-xl text-left transition-all flex items-center gap-3 ${
                  answers[currentQuestion] === i
                    ? 'bg-primary-100 dark:bg-primary-900/20 border-2 border-primary-500'
                    : 'bg-dark-50 dark:bg-dark-700/50 border-2 border-transparent hover:border-dark-300 dark:hover:border-dark-600'
                }`}
              >
                <span className={`w-8 h-8 rounded-lg flex items-center justify-center font-semibold ${
                  answers[currentQuestion] === i
                    ? 'bg-primary-500 text-white'
                    : 'bg-dark-200 dark:bg-dark-600'
                }`}>
                  {String.fromCharCode(65 + i)}
                </span>
                <span className="flex-1">{option}</span>
              </button>
            ))
          )}

          {question.type === 'true_false' && (
            <div className="grid grid-cols-2 gap-4">
              {[
                { value: true, label: 'True', icon: <Check className="w-6 h-6" /> },
                { value: false, label: 'False', icon: <X className="w-6 h-6" /> }
              ].map(option => (
                <button
                  key={option.label}
                  onClick={() => handleAnswer(option.value)}
                  className={`p-6 rounded-xl transition-all flex flex-col items-center gap-3 ${
                    answers[currentQuestion] === option.value
                      ? 'bg-primary-100 dark:bg-primary-900/20 border-2 border-primary-500'
                      : 'bg-dark-50 dark:bg-dark-700/50 border-2 border-transparent hover:border-dark-300'
                  }`}
                >
                  {option.icon}
                  <span className="font-semibold">{option.label}</span>
                </button>
              ))}
            </div>
          )}

          {question.type === 'fill_blank' && (
            <div className="space-y-4">
              <input
                type="text"
                value={answers[currentQuestion] || ''}
                onChange={(e) => handleAnswer(e.target.value)}
                placeholder="Type your answer..."
                className="input text-lg py-4"
                autoFocus
              />
              {question.correct_answer && (
                <p className="text-xs text-dark-500">
                  Hint: The answer contains {question.correct_answer.length} characters
                </p>
              )}
            </div>
          )}

          {question.type === 'short_answer' && (
            <textarea
              value={answers[currentQuestion] || ''}
              onChange={(e) => handleAnswer(e.target.value)}
              placeholder="Type your answer..."
              className="input min-h-[120px] resize-y text-lg"
            />
          )}
        </div>
      </div>

      {/* Navigation */}
      <div className="flex items-center justify-between">
        <button
          onClick={prevQuestion}
          disabled={currentQuestion === 0}
          className="btn-outline"
        >
          <ChevronLeft className="w-5 h-5" />
          Previous
        </button>

        {/* Question Nav */}
        <div className="flex gap-2 flex-wrap justify-center max-w-md">
          {quiz.questions.map((_, i) => (
            <button
              key={i}
              onClick={() => setCurrentQuestion(i)}
              className={`w-10 h-10 rounded-lg font-medium transition-all ${
                i === currentQuestion
                  ? 'bg-primary-500 text-white'
                  : answers[i] !== undefined
                    ? 'bg-green-100 dark:bg-green-900/30 text-green-600 dark:text-green-400'
                    : 'bg-dark-100 dark:bg-dark-700 text-dark-600 dark:text-dark-400 hover:bg-dark-200 dark:hover:bg-dark-600'
              }`}
            >
              {i + 1}
            </button>
          ))}
        </div>

        {currentQuestion === quiz.questions.length - 1 ? (
          <button
            onClick={submitQuiz}
            disabled={submitting}
            className="btn-primary"
          >
            {submitting ? (
              <>
                <Loader2 className="w-5 h-5 animate-spin" />
                Submitting...
              </>
            ) : (
              <>
                Submit Quiz
                <Check className="w-5 h-5" />
              </>
            )}
          </button>
        ) : (
          <button
            onClick={nextQuestion}
            className="btn-primary"
          >
            Next
            <ChevronRight className="w-5 h-5" />
          </button>
        )}
      </div>
    </div>
  )
}

function QuizResult({ quiz, answers, timeElapsed, onRestart, onGoHome }) {
  const score = quiz.score
  const correct = quiz.correct_answers
  const total = quiz.total_questions

  const formatTime = (seconds) => {
    const mins = Math.floor(seconds / 60)
    const secs = seconds % 60
    return `${mins}m ${secs}s`
  }

  const getScoreColor = () => {
    if (score >= 80) return 'text-green-500'
    if (score >= 60) return 'text-accent-500'
    if (score >= 40) return 'text-orange-500'
    return 'text-red-500'
  }

  return (
    <div className="max-w-3xl mx-auto space-y-6 animate-scale-in">
      {/* Score Card */}
      <div className="card p-8 text-center bg-gradient-to-br from-primary-50 to-secondary-50 dark:from-primary-900/20 dark:to-secondary-900/20 border-primary-200 dark:border-primary-800">
        <Trophy className="w-16 h-16 mx-auto text-accent-500 mb-4" />
        <h1 className="text-3xl font-bold mb-2">Quiz Completed!</h1>
        <p className="text-dark-600 dark:text-dark-400 mb-6">Here's how you did</p>

        <div className="flex justify-center items-center gap-8 mb-6">
          <div>
            <div className={`text-6xl font-bold ${getScoreColor()}`}>{score}%</div>
            <div className="text-dark-500">Score</div>
          </div>
          <div className="h-16 w-px bg-dark-200 dark:bg-dark-700" />
          <div>
            <div className="text-4xl font-bold text-dark-800 dark:text-dark-200">{correct}/{total}</div>
            <div className="text-dark-500">Correct</div>
          </div>
          <div className="h-16 w-px bg-dark-200 dark:bg-dark-700" />
          <div>
            <div className="text-4xl font-bold text-dark-800 dark:text-dark-200">{formatTime(timeElapsed)}</div>
            <div className="text-dark-500">Time</div>
          </div>
        </div>

        <div className="flex justify-center gap-4">
          <button onClick={onRestart} className="btn-outline">
            <RotateCcw className="w-5 h-5" />
            Try Again
          </button>
          <button onClick={onGoHome} className="btn-primary">
            <Home className="w-5 h-5" />
            Back to Dashboard
          </button>
        </div>
      </div>

      {/* Answer Review */}
      <div className="card p-6">
        <h2 className="text-xl font-semibold mb-4 flex items-center gap-2">
          <FileText className="w-5 h-5" />
          Answer Review
        </h2>
        <div className="space-y-6">
          {quiz.questions.map((q, i) => {
            const userAnswer = answers[i]
            let isCorrect = false

            if (q.type === 'mcq') {
              isCorrect = userAnswer === q.correct_answer
            } else if (q.type === 'true_false') {
              isCorrect = userAnswer === q.correct_answer
            } else if (q.type === 'fill_blank') {
              isCorrect = (userAnswer || '').toLowerCase().trim() === q.correct_answer.toLowerCase().trim()
            }

            return (
              <div
                key={i}
                className={`p-4 rounded-xl border ${
                  isCorrect
                    ? 'bg-green-50 dark:bg-green-900/10 border-green-200 dark:border-green-800'
                    : 'bg-red-50 dark:bg-red-900/10 border-red-200 dark:border-red-800'
                }`}
              >
                <div className="flex items-start gap-3">
                  <div className={`w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0 ${
                    isCorrect ? 'bg-green-100 dark:bg-green-900/30' : 'bg-red-100 dark:bg-red-900/30'
                  }`}>
                    {isCorrect ? (
                      <Check className="w-5 h-5 text-green-600 dark:text-green-400" />
                    ) : (
                      <X className="w-5 h-5 text-red-600 dark:text-red-400" />
                    )}
                  </div>
                  <div className="flex-1">
                    <p className="font-medium mb-2">{q.question}</p>
                    <div className="space-y-1 text-sm">
                      <p className="text-dark-600 dark:text-dark-400">
                        Your answer: <span className={isCorrect ? 'text-green-600 font-medium' : 'text-red-600 font-medium'}>
                          {q.type === 'mcq'
                            ? q.options[userAnswer] || 'Not answered'
                            : q.type === 'true_false'
                              ? userAnswer !== undefined ? (userAnswer ? 'True' : 'False') : 'Not answered'
                              : userAnswer || 'Not answered'}
                        </span>
                      </p>
                      {!isCorrect && (
                        <p className="text-dark-600 dark:text-dark-400">
                          Correct answer: <span className="text-green-600 font-medium">
                            {q.type === 'mcq'
                              ? q.options[q.correct_answer]
                              : q.type === 'true_false'
                                ? q.correct_answer ? 'True' : 'False'
                                : q.correct_answer}
                          </span>
                        </p>
                      )}
                      {q.explanation && (
                        <p className="text-dark-500 dark:text-dark-400 italic mt-2">
                          {q.explanation}
                        </p>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            )
          })}
        </div>
      </div>
    </div>
  )
}
