import { useState, useEffect } from 'react'
import { useAuth } from '../context/AuthContext'
import { notesService, quizzesService, tasksService, statsService, achievementsService } from '../services/database'
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  BarElement,
  ArcElement,
  Title,
  Tooltip,
  Legend,
  Filler
} from 'chart.js'
import { Line, Bar, Doughnut } from 'react-chartjs-2'
import {
  TrendingUp,
  BookOpen,
  Brain,
  CheckCircle,
  Clock,
  Trophy,
  Target,
  Flame
} from 'lucide-react'

ChartJS.register(
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  BarElement,
  ArcElement,
  Title,
  Tooltip,
  Legend,
  Filler
)

export default function Analytics() {
  const { user, profile } = useAuth()
  const [loading, setLoading] = useState(true)
  const [stats, setStats] = useState([])
  const [summary, setSummary] = useState({
    notesCount: 0,
    quizzesCount: 0,
    totalScore: 0,
    avgScore: 0,
    tasksCompleted: 0,
    totalTasks: 0,
    studyHours: 0,
    streak: 0
  })
  const [achievements, setAchievements] = useState([])

  useEffect(() => {
    if (user) loadData()
  }, [user])

  const loadData = async () => {
    try {
      const [notes, quizzes, tasks, statsData, achievementsData] = await Promise.all([
        notesService.getAll(user.id).catch(() => []),
        quizzesService.getAll(user.id).catch(() => []),
        tasksService.getAll(user.id).catch(() => []),
        statsService.get(user.id, 30).catch(() => []),
        achievementsService.getAll(user.id).catch(() => [])
      ])

      setStats(statsData)
      setAchievements(achievementsData)

      const completedQuizzes = quizzes.filter(q => q.completed_at)
      const totalScore = completedQuizzes.reduce((sum, q) => sum + (q.score || 0), 0)
      const avgScore = completedQuizzes.length > 0 ? totalScore / completedQuizzes.length : 0

      const completedTasks = tasks.filter(t => t.status === 'completed').length
      const totalStudyMinutes = statsData.reduce((sum, s) => sum + (s.study_minutes || 0), 0)

      setSummary({
        notesCount: notes.length,
        quizzesCount: quizzes.length,
        totalScore,
        avgScore: Math.round(avgScore),
        tasksCompleted: completedTasks,
        totalTasks: tasks.length,
        studyHours: Math.round(totalStudyMinutes / 60 * 10) / 10,
        streak: profile?.study_streak || 0
      })
    } catch (error) {
      console.error('Error loading analytics:', error)
    } finally {
      setLoading(false)
    }
  }

  // Chart configurations
  const weeklyChartData = {
    labels: stats.slice(-7).map(s => new Date(s.date).toLocaleDateString('en-US', { weekday: 'short' })),
    datasets: [
      {
        label: 'Notes Uploaded',
        data: stats.slice(-7).map(s => s.notes_uploaded || 0),
        backgroundColor: 'rgba(59, 130, 246, 0.8)',
        borderRadius: 8
      },
      {
        label: 'Quizzes Taken',
        data: stats.slice(-7).map(s => s.quizzes_taken || 0),
        backgroundColor: 'rgba(34, 197, 94, 0.8)',
        borderRadius: 8
      }
    ]
  }

  const scoreChartData = {
    labels: stats.slice(-14).map(s => new Date(s.date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })),
    datasets: [
      {
        label: 'Quiz Scores',
        data: stats.slice(-14).map(s => {
          const scores = s.quiz_scores || []
          return scores.length > 0 ? Math.round(scores.reduce((a, b) => a + b, 0) / scores.length * 100) / 100 : null
        }),
        borderColor: 'rgb(59, 130, 246)',
        backgroundColor: 'rgba(59, 130, 246, 0.1)',
        fill: true,
        tension: 0.4,
        pointBackgroundColor: 'rgb(59, 130, 246)',
        pointRadius: 4,
        pointHoverRadius: 6
      }
    ]
  }

  const performanceChartData = {
    labels: ['Notes', 'Quizzes', 'Tasks'],
    datasets: [
      {
        data: [summary.notesCount, summary.quizzesCount, summary.tasksCompleted],
        backgroundColor: [
          'rgba(59, 130, 246, 0.8)',
          'rgba(34, 197, 94, 0.8)',
          'rgba(234, 179, 8, 0.8)'
        ],
        borderWidth: 0
      }
    ]
  }

  const studyHoursData = {
    labels: stats.slice(-7).map(s => new Date(s.date).toLocaleDateString('en-US', { weekday: 'short' })),
    datasets: [
      {
        label: 'Study Hours',
        data: stats.slice(-7).map(s => Math.round((s.study_minutes || 0) / 60 * 10) / 10),
        backgroundColor: 'rgba(168, 85, 247, 0.8)',
        borderRadius: 8
      }
    ]
  }

  const chartOptions = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: {
        position: 'bottom',
        labels: { usePointStyle: true, padding: 20 }
      }
    },
    scales: {
      y: {
        beginAtZero: true,
        grid: { color: 'rgba(0, 0, 0, 0.05)' }
      },
      x: {
        grid: { display: false }
      }
    }
  }

  const lineOptions = {
    ...chartOptions,
    scales: {
      ...chartOptions.scales,
      y: {
        ...chartOptions.scales.y,
        min: 0,
        max: 100
      }
    }
  }

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="h-12 w-48 skeleton rounded-xl" />
        <div className="grid grid-cols-4 gap-4">
          {[...Array(4)].map((_, i) => (
            <div key={i} className="h-32 skeleton rounded-xl" />
          ))}
        </div>
        <div className="grid grid-cols-2 gap-6">
          <div className="h-80 skeleton rounded-xl" />
          <div className="h-80 skeleton rounded-xl" />
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Header */}
      <div>
        <h1 className="text-3xl font-bold text-dark-900 dark:text-white">Analytics Dashboard</h1>
        <p className="text-dark-500 dark:text-dark-400 mt-1">
          Track your learning progress and performance
        </p>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <SummaryCard
          icon={BookOpen}
          label="Notes Uploaded"
          value={summary.notesCount}
          color="primary"
        />
        <SummaryCard
          icon={Brain}
          label="Quizzes Taken"
          value={summary.quizzesCount}
          color="secondary"
        />
        <SummaryCard
          icon={Target}
          label="Avg Score"
          value={`${summary.avgScore}%`}
          color={summary.avgScore >= 70 ? 'green' : summary.avgScore >= 50 ? 'yellow' : 'red'}
        />
        <SummaryCard
          icon={Flame}
          label="Study Streak"
          value={`${summary.streak} days`}
          color="orange"
        />
      </div>

      {/* Charts Grid */}
      <div className="grid lg:grid-cols-2 gap-6">
        {/* Weekly Activity */}
        <div className="card p-6">
          <h2 className="text-lg font-semibold mb-4">Weekly Activity</h2>
          <div className="h-64">
            <Bar data={weeklyChartData} options={chartOptions} />
          </div>
        </div>

        {/* Score Trend */}
        <div className="card p-6">
          <h2 className="text-lg font-semibold mb-4">Score Trend</h2>
          <div className="h-64">
            <Line data={scoreChartData} options={lineOptions} />
          </div>
        </div>

        {/* Performance Distribution */}
        <div className="card p-6">
          <h2 className="text-lg font-semibold mb-4">Performance Distribution</h2>
          <div className="h-64 flex items-center justify-center">
            <div className="w-48 h-48">
              <Doughnut
                data={performanceChartData}
                options={{
                  responsive: true,
                  maintainAspectRatio: true,
                  plugins: {
                    legend: {
                      position: 'bottom',
                      labels: { usePointStyle: true }
                    }
                  }
                }}
              />
            </div>
          </div>
        </div>

        {/* Study Hours */}
        <div className="card p-6">
          <h2 className="text-lg font-semibold mb-4">Study Hours</h2>
          <div className="h-64">
            <Bar data={studyHoursData} options={chartOptions} />
          </div>
        </div>
      </div>

      {/* Additional Stats */}
      <div className="grid lg:grid-cols-3 gap-6">
        {/* Completion Rate */}
        <div className="card p-6">
          <div className="flex items-center gap-3 mb-4">
            <CheckCircle className="w-5 h-5 text-secondary-500" />
            <h3 className="font-semibold">Task Completion</h3>
          </div>
          <div className="text-4xl font-bold mb-2">
            {summary.totalTasks > 0
              ? Math.round((summary.tasksCompleted / summary.totalTasks) * 100)
              : 0}%
          </div>
          <p className="text-sm text-dark-500">
            {summary.tasksCompleted} of {summary.totalTasks} tasks completed
          </p>
          <div className="mt-4 progress">
            <div
              className="progress-bar bg-secondary-500"
              style={{
                width: `${summary.totalTasks > 0
                  ? (summary.tasksCompleted / summary.totalTasks) * 100
                  : 0}%`
              }}
            />
          </div>
        </div>

        {/* Total Study Hours */}
        <div className="card p-6">
          <div className="flex items-center gap-3 mb-4">
            <Clock className="w-5 h-5 text-purple-500" />
            <h3 className="font-semibold">Total Study Hours</h3>
          </div>
          <div className="text-4xl font-bold mb-2">{summary.studyHours}</div>
          <p className="text-sm text-dark-500">Hours spent studying</p>
        </div>

        {/* Achievements Count */}
        <div className="card p-6">
          <div className="flex items-center gap-3 mb-4">
            <Trophy className="w-5 h-5 text-accent-500" />
            <h3 className="font-semibold">Achievements</h3>
          </div>
          <div className="text-4xl font-bold mb-2">{achievements.length}</div>
          <p className="text-sm text-dark-500">Badges earned</p>
        </div>
      </div>

      {/* Achievements */}
      {achievements.length > 0 && (
        <div className="card p-6">
          <h2 className="text-lg font-semibold mb-4">Achievement Wall</h2>
          <div className="flex flex-wrap gap-4">
            {achievements.map(achievement => (
              <div
                key={achievement.id}
                className="flex items-center gap-3 px-4 py-3 rounded-xl bg-gradient-to-r from-accent-50 to-accent-100 dark:from-accent-900/20 dark:to-accent-800/20 border border-accent-200 dark:border-accent-700"
              >
                <span className="text-3xl">{achievement.icon}</span>
                <div>
                  <p className="font-semibold text-sm">{achievement.title}</p>
                  <p className="text-xs text-dark-500">{achievement.description}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Insights */}
      <div className="card p-6 bg-gradient-to-r from-primary-50 to-secondary-50 dark:from-primary-900/10 dark:to-secondary-900/10 border-primary-200 dark:border-primary-800">
        <div className="flex items-start gap-4">
          <TrendingUp className="w-8 h-8 text-primary-500 flex-shrink-0" />
          <div>
            <h3 className="font-semibold text-primary-900 dark:text-primary-100 mb-2">
              Learning Insights
            </h3>
            <ul className="space-y-2 text-sm text-primary-700 dark:text-primary-300">
              {summary.avgScore >= 80 && (
                <li>Excellent performance! You're scoring above 80% on average.</li>
              )}
              {summary.streak >= 7 && (
                <li>Amazing dedication! {summary.streak}-day learning streak.</li>
              )}
              {summary.tasksCompleted > 5 && (
                <li>Great progress! You've completed {summary.tasksCompleted} tasks.</li>
              )}
              {summary.studyHours > 10 && (
                <li>You've invested {summary.studyHours} hours in learning. Keep it up!</li>
              )}
              {summary.avgScore < 50 && summary.quizzesCount > 0 && (
                <li>Tip: Review your notes and try the AI Assistant for concept clarification.</li>
              )}
            </ul>
          </div>
        </div>
      </div>
    </div>
  )
}

function SummaryCard({ icon: Icon, label, value, color }) {
  const colors = {
    primary: 'from-primary-500 to-primary-600',
    secondary: 'from-secondary-500 to-secondary-600',
    green: 'from-green-500 to-green-600',
    yellow: 'from-yellow-500 to-yellow-600',
    red: 'from-red-500 to-red-600',
    orange: 'from-orange-500 to-orange-600',
    purple: 'from-purple-500 to-purple-600'
  }

  return (
    <div className="card p-6">
      <div className="flex items-center justify-between mb-4">
        <div className={`w-12 h-12 rounded-xl bg-gradient-to-br ${colors[color]} flex items-center justify-center text-white`}>
          <Icon className="w-6 h-6" />
        </div>
      </div>
      <p className="text-3xl font-bold mb-1">{value}</p>
      <p className="text-sm text-dark-500">{label}</p>
    </div>
  )
}
