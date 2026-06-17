import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { notesService, quizzesService, tasksService, statsService, achievementsService } from '../services/database'
import {
  Book,
  Brain,
  CheckCircle,
  Clock,
  TrendingUp,
  Upload,
  MessageCircle,
  Flame,
  Target,
  ChevronRight
} from 'lucide-react'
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
import { Line, Doughnut } from 'react-chartjs-2'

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

export default function Dashboard() {
  const { user, profile } = useAuth()
  const [stats, setStats] = useState({
    notesCount: 0,
    quizzesCount: 0,
    tasksCompleted: 0,
    streak: 0,
    studyHours: 0
  })
  const [recentNotes, setRecentNotes] = useState([])
  const [pendingTasks, setPendingTasks] = useState([])
  const [achievements, setAchievements] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (user) {
      loadDashboardData()
    }
  }, [user])

  const loadDashboardData = async () => {
    try {
      const [notes, quizzes, tasks, statsData, achievementsData] = await Promise.all([
        notesService.getAll(user.id).catch(() => []),
        quizzesService.getAll(user.id).catch(() => []),
        tasksService.getAll(user.id).catch(() => []),
        statsService.get(user.id, 30).catch(() => []),
        achievementsService.getAll(user.id).catch(() => [])
      ])

      setRecentNotes(notes.slice(0, 4))

      const pending = tasks.filter(t => t.status !== 'completed').slice(0, 5)
      setPendingTasks(pending)

      const completedTasks = tasks.filter(t => t.status === 'completed').length
      const totalStudyMinutes = statsData.reduce((sum, s) => sum + (s.study_minutes || 0), 0)

      setStats({
        notesCount: notes.length,
        quizzesCount: quizzes.length,
        tasksCompleted: completedTasks,
        streak: profile?.study_streak || achievementsData.filter(a => a.type.includes('streak')).length > 0 ? 7 : 0,
        studyHours: Math.round(totalStudyMinutes / 60 * 10) / 10
      })

      setAchievements(achievementsData.slice(0, 5))

      // Check for new achievements
      if (notes.length >= 1 || quizzes.length >= 1) {
        await achievementsService.check(user.id, {
          notesCount: notes.length,
          quizCount: quizzes.length,
          tasksCount: completedTasks,
          streak: profile?.study_streak || 0,
          perfectScore: quizzes.some(q => q.score === q.total_questions)
        })
      }
    } catch (error) {
      console.error('Error loading dashboard:', error)
    } finally {
      setLoading(false)
    }
  }

  if (loading) {
    return <DashboardSkeleton />
  }

  return (
    <div className="space-y-8 animate-fade-in">
      {/* Welcome Section */}
      <div className="glass-card gradient-primary text-white p-8">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6">
          <div>
            <h1 className="text-3xl font-bold mb-2">
              Welcome to StudyFlow AI, {profile?.name || 'Student'}!
            </h1>
            <p className="text-white/80 text-lg max-w-xl">
              Your AI-powered learning companion. Upload notes, generate summaries,
              take quizzes, and track your progress.
            </p>
          </div>
          <div className="flex gap-4">
            <Link to="/upload" className="btn bg-white/20 backdrop-blur hover:bg-white/30 text-white">
              <Upload className="w-5 h-5" />
              Upload Notes
            </Link>
            <Link to="/assistant" className="btn bg-white text-primary-600 hover:bg-white/90">
              <MessageCircle className="w-5 h-5" />
              Ask AI
            </Link>
          </div>
        </div>
      </div>

      {/* Quick Actions Grid */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-4">
        {[
          { icon: Upload, label: 'Upload', path: '/upload', color: 'primary' },
          { icon: Book, label: 'Library', path: '/library', color: 'secondary' },
          { icon: Brain, label: 'Quiz', path: '/quiz', color: 'accent' },
          { icon: MessageCircle, label: 'AI Chat', path: '/assistant', color: 'primary' },
          { icon: Target, label: 'Planner', path: '/planner', color: 'secondary' },
        ].map((action, i) => (
          <Link
            key={i}
            to={action.path}
            className={`card-hover p-6 flex flex-col items-center gap-3 group`}
          >
            <div className={`w-12 h-12 rounded-xl bg-${action.color}-100 dark:bg-${action.color}-900/30 flex items-center justify-center group-hover:scale-110 transition-transform`}>
              <action.icon className={`w-6 h-6 text-${action.color}-600 dark:text-${action.color}-400`} />
            </div>
            <span className="font-medium text-center">{action.label}</span>
          </Link>
        ))}
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
        <StatCard
          icon={Book}
          label="Notes"
          value={stats.notesCount}
          color="primary"
        />
        <StatCard
          icon={Brain}
          label="Quizzes"
          value={stats.quizzesCount}
          color="secondary"
        />
        <StatCard
          icon={CheckCircle}
          label="Tasks Done"
          value={stats.tasksCompleted}
          color="accent"
        />
        <StatCard
          icon={Flame}
          label="Streak"
          value={`${stats.streak} days`}
          color="orange"
        />
        <StatCard
          icon={Clock}
          label="Study Hours"
          value={stats.studyHours}
          color="purple"
        />
      </div>

      {/* Main Content Grid */}
      <div className="grid lg:grid-cols-3 gap-6">
        {/* Recent Notes */}
        <div className="lg:col-span-2 card p-6">
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-xl font-semibold">Recent Notes</h2>
            <Link to="/library" className="text-primary-600 hover:text-primary-700 text-sm font-medium flex items-center gap-1">
              View all <ChevronRight className="w-4 h-4" />
            </Link>
          </div>

          {recentNotes.length > 0 ? (
            <div className="grid sm:grid-cols-2 gap-4">
              {recentNotes.map(note => (
                <Link
                  key={note.id}
                  to={`/notes/${note.id}`}
                  className="p-4 rounded-xl bg-dark-50 dark:bg-dark-700/50 hover:bg-dark-100 dark:hover:bg-dark-700 transition-colors group"
                >
                  <div className="flex items-start gap-3">
                    <div className="w-10 h-10 rounded-lg bg-primary-100 dark:bg-primary-900/30 flex items-center justify-center flex-shrink-0">
                      <Book className="w-5 h-5 text-primary-600 dark:text-primary-400" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <h3 className="font-medium truncate group-hover:text-primary-600">
                        {note.title}
                      </h3>
                      <p className="text-xs text-dark-500 dark:text-dark-400 mt-1">
                        {note.file_type.toUpperCase()} • {new Date(note.created_at).toLocaleDateString()}
                      </p>
                    </div>
                  </div>
                </Link>
              ))}
            </div>
          ) : (
            <div className="text-center py-12">
              <Book className="w-12 h-12 mx-auto text-dark-300 dark:text-dark-600 mb-4" />
              <p className="text-dark-600 dark:text-dark-400">No notes uploaded yet</p>
              <Link to="/upload" className="btn-primary mt-4">
                Upload Your First Note
              </Link>
            </div>
          )}
        </div>

        {/* Pending Tasks */}
        <div className="card p-6">
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-xl font-semibold">Pending Tasks</h2>
            <Link to="/planner" className="text-primary-600 hover:text-primary-700 text-sm font-medium">
              Manage
            </Link>
          </div>

          {pendingTasks.length > 0 ? (
            <div className="space-y-3">
              {pendingTasks.map(task => (
                <div
                  key={task.id}
                  className="flex items-center gap-3 p-3 rounded-lg bg-dark-50 dark:bg-dark-700/50"
                >
                  <div className={`w-2 h-2 rounded-full ${
                    task.priority === 'high' ? 'bg-red-500' :
                    task.priority === 'medium' ? 'bg-yellow-500' : 'bg-green-500'
                  }`} />
                  <div className="flex-1 min-w-0">
                    <p className="font-medium truncate">{task.title}</p>
                    {task.due_date && (
                      <p className="text-xs text-dark-500">{new Date(task.due_date).toLocaleDateString()}</p>
                    )}
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="text-center py-8">
              <CheckCircle className="w-10 h-10 mx-auto text-green-500 mb-3" />
              <p className="text-dark-600 dark:text-dark-400">All caught up!</p>
            </div>
          )}
        </div>
      </div>

      {/* Achievements Section */}
      {achievements.length > 0 && (
        <div className="card p-6">
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-xl font-semibold">Achievements</h2>
            <Link to="/analytics" className="text-primary-600 hover:text-primary-700 text-sm font-medium">
              View all
            </Link>
          </div>
          <div className="flex flex-wrap gap-4">
            {achievements.map(achievement => (
              <div
                key={achievement.id}
                className="flex items-center gap-3 px-4 py-3 rounded-xl bg-accent-50 dark:bg-accent-900/20 border border-accent-200 dark:border-accent-800"
              >
                <span className="text-2xl">{achievement.icon}</span>
                <div>
                  <p className="font-medium text-sm">{achievement.title}</p>
                  <p className="text-xs text-dark-500">{achievement.description}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}

function StatCard({ icon: Icon, label, value, color }) {
  const colorClasses = {
    primary: 'bg-primary-100 dark:bg-primary-900/30 text-primary-600 dark:text-primary-400',
    secondary: 'bg-secondary-100 dark:bg-secondary-900/30 text-secondary-600 dark:text-secondary-400',
    accent: 'bg-accent-100 dark:bg-accent-900/30 text-accent-600 dark:text-accent-400',
    orange: 'bg-orange-100 dark:bg-orange-900/30 text-orange-600 dark:text-orange-400',
    purple: 'bg-purple-100 dark:bg-purple-900/30 text-purple-600 dark:text-purple-400',
  }

  return (
    <div className="card p-4 flex items-center gap-3">
      <div className={`w-12 h-12 rounded-xl flex items-center justify-center ${colorClasses[color]}`}>
        <Icon className="w-6 h-6" />
      </div>
      <div>
        <p className="2xl font-bold">{value}</p>
        <p className="text-xs text-dark-500 dark:text-dark-400">{label}</p>
      </div>
    </div>
  )
}

function DashboardSkeleton() {
  return (
    <div className="space-y-8 animate-pulse">
      <div className="h-40 rounded-2xl bg-dark-200 dark:bg-dark-700" />
      <div className="grid grid-cols-5 gap-4">
        {[...Array(5)].map((_, i) => (
          <div key={i} className="h-24 rounded-xl bg-dark-200 dark:bg-dark-700" />
        ))}
      </div>
      <div className="grid lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 h-80 rounded-xl bg-dark-200 dark:bg-dark-700" />
        <div className="h-80 rounded-xl bg-dark-200 dark:bg-dark-700" />
      </div>
    </div>
  )
}
