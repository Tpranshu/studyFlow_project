import { useState, useEffect, useMemo } from 'react'
import { useAuth } from '../../context/AuthContext'
import { tasksService, statsService } from '../../services/database'
import toast from 'react-hot-toast'
import { format, startOfWeek, addDays, isToday, isPast, parseISO } from 'date-fns'
import {
  Plus,
  Calendar,
  Check,
  Clock,
  Trash2,
  Edit2,
  ChevronLeft,
  ChevronRight,
  Target,
  AlertCircle,
  X
} from 'lucide-react'

export default function StudyPlanner() {
  const { user } = useAuth()

  const [tasks, setTasks] = useState([])
  const [loading, setLoading] = useState(true)
  const [showModal, setShowModal] = useState(false)
  const [editingTask, setEditingTask] = useState(null)
  const [currentWeek, setCurrentWeek] = useState(new Date())
  const [filter, setFilter] = useState('all')

  useEffect(() => {
    if (user) loadTasks()
  }, [user])

  const loadTasks = async () => {
    try {
      const data = await tasksService.getAll(user.id)
      setTasks(data)
    } catch (error) {
      console.error('Error loading tasks:', error)
      toast.error('Failed to load tasks')
    } finally {
      setLoading(false)
    }
  }

  const weekDays = useMemo(() => {
    const start = startOfWeek(currentWeek, { weekStartsOn: 1 })
    return Array.from({ length: 7 }, (_, i) => addDays(start, i))
  }, [currentWeek])

  const filteredTasks = useMemo(() => {
    let result = tasks
    if (filter === 'pending') {
      result = tasks.filter(t => t.status === 'pending')
    } else if (filter === 'in_progress') {
      result = tasks.filter(t => t.status === 'in_progress')
    } else if (filter === 'completed') {
      result = tasks.filter(t => t.status === 'completed')
    }
    return result
  }, [tasks, filter])

  const previousWeek = () => {
    setCurrentWeek(prev => addDays(prev, -7))
  }

  const nextWeek = () => {
    setCurrentWeek(prev => addDays(prev, 7))
  }

  const goToToday = () => {
    setCurrentWeek(new Date())
  }

  const handleAddTask = () => {
    setEditingTask(null)
    setShowModal(true)
  }

  const handleEditTask = (task) => {
    setEditingTask(task)
    setShowModal(true)
  }

  const handleCompleteTask = async (taskId) => {
    try {
      await tasksService.markComplete(taskId)
      setTasks(prev => prev.map(t =>
        t.id === taskId ? { ...t, status: 'completed', completed_at: new Date().toISOString() } : t
      ))
      await statsService.incrementTasks(user.id)
      toast.success('Task completed!')
    } catch (error) {
      toast.error('Failed to complete task')
    }
  }

  const handleDeleteTask = async (taskId) => {
    if (window.confirm('Delete this task?')) {
      try {
        await tasksService.delete(taskId)
        setTasks(prev => prev.filter(t => t.id !== taskId))
        toast.success('Task deleted')
      } catch (error) {
        toast.error('Failed to delete task')
      }
    }
  }

  const getTasksForDate = (date) => {
    const dateStr = format(date, 'yyyy-MM-dd')
    return tasks.filter(t => t.due_date === dateStr)
  }

  const taskStats = useMemo(() => {
    const total = tasks.length
    const completed = tasks.filter(t => t.status === 'completed').length
    const pending = tasks.filter(t => t.status === 'pending').length
    const inProgress = tasks.filter(t => t.status === 'in_progress').length
    const overdue = tasks.filter(t => t.status !== 'completed' && t.due_date && isPast(parseISO(t.due_date)) && !isToday(parseISO(t.due_date))).length

    return { total, completed, pending, inProgress, overdue }
  }, [tasks])

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="h-12 w-48 skeleton rounded-xl" />
        <div className="h-96 skeleton rounded-xl" />
      </div>
    )
  }

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-dark-900 dark:text-white">Study Planner</h1>
          <p className="text-dark-500 dark:text-dark-400 mt-1">
            Organize your study schedule and track progress
          </p>
        </div>
        <button onClick={handleAddTask} className="btn-primary">
          <Plus className="w-5 h-5" />
          Add Task
        </button>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
        <StatCard label="Total" value={taskStats.total} color="dark" />
        <StatCard label="Completed" value={taskStats.completed} color="green" icon={Check} />
        <StatCard label="In Progress" value={taskStats.inProgress} color="primary" />
        <StatCard label="Pending" value={taskStats.pending} color="yellow" />
        <StatCard label="Overdue" value={taskStats.overdue} color="red" icon={AlertCircle} />
      </div>

      {/* Week Calendar */}
      <div className="card p-6">
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center gap-4">
            <button onClick={previousWeek} className="p-2 rounded-lg hover:bg-dark-100 dark:hover:bg-dark-700">
              <ChevronLeft className="w-5 h-5" />
            </button>
            <h2 className="text-xl font-semibold">
              {format(weekDays[0], 'MMM d')} - {format(weekDays[6], 'MMM d, yyyy')}
            </h2>
            <button onClick={nextWeek} className="p-2 rounded-lg hover:bg-dark-100 dark:hover:bg-dark-700">
              <ChevronRight className="w-5 h-5" />
            </button>
          </div>
          <button onClick={goToToday} className="btn-outline text-sm">
            Today
          </button>
        </div>

        <div className="grid grid-cols-7 gap-2">
          {weekDays.map((day, i) => {
            const dayTasks = getTasksForDate(day)
            const isCurrentDay = isToday(day)

            return (
              <div
                key={i}
                className={`rounded-xl p-3 ${
                  isCurrentDay
                    ? 'bg-primary-50 dark:bg-primary-900/20 border-2 border-primary-500'
                    : 'bg-dark-50 dark:bg-dark-700/50'
                }`}
              >
                <div className="text-center mb-3">
                  <p className="text-xs font-medium text-dark-500 uppercase">
                    {format(day, 'EEE')}
                  </p>
                  <p className={`text-lg font-semibold ${isCurrentDay ? 'text-primary-600' : ''}`}>
                    {format(day, 'd')}
                  </p>
                </div>

                <div className="space-y-1 max-h-32 overflow-y-auto">
                  {dayTasks.map(task => (
                    <div
                      key={task.id}
                      onClick={() => handleEditTask(task)}
                      className={`p-2 rounded text-xs cursor-pointer truncate transition-colors ${
                        task.status === 'completed'
                          ? 'bg-green-100 dark:bg-green-900/30 line-through text-dark-400'
                          : task.priority === 'high'
                            ? 'bg-red-100 dark:bg-red-900/30 text-red-700 dark:text-red-400'
                            : 'bg-white dark:bg-dark-600'
                      }`}
                    >
                      {task.title}
                    </div>
                  ))}
                </div>

                {dayTasks.length === 0 && (
                  <button
                    onClick={() => {
                      setEditingTask({ due_date: format(day, 'yyyy-MM-dd') })
                      setShowModal(true)
                    }}
                    className="w-full text-center text-xs text-dark-400 hover:text-primary-500 py-2"
                  >
                    + Add
                  </button>
                )}
              </div>
            )
          })}
        </div>
      </div>

      {/* Task List */}
      <div className="card p-6">
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-xl font-semibold">All Tasks</h2>
          <select
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
            className="input py-2 w-32"
          >
            <option value="all">All</option>
            <option value="pending">Pending</option>
            <option value="in_progress">In Progress</option>
            <option value="completed">Completed</option>
          </select>
        </div>

        {filteredTasks.length > 0 ? (
          <div className="space-y-3">
            {filteredTasks.map(task => (
              <TaskItem
                key={task.id}
                task={task}
                onComplete={handleCompleteTask}
                onEdit={handleEditTask}
                onDelete={handleDeleteTask}
              />
            ))}
          </div>
        ) : (
          <div className="text-center py-12">
            <Target className="w-12 h-12 mx-auto text-dark-300 dark:text-dark-600 mb-4" />
            <p className="text-dark-500 mb-4">No tasks found</p>
            <button onClick={handleAddTask} className="btn-primary">
              <Plus className="w-5 h-5" />
              Add Your First Task
            </button>
          </div>
        )}
      </div>

      {/* Task Modal */}
      {showModal && (
        <TaskModal
          task={editingTask}
          onClose={() => setShowModal(false)}
          onSave={async (taskData) => {
            try {
              if (editingTask?.id) {
                await tasksService.update(editingTask.id, taskData)
                setTasks(prev => prev.map(t => t.id === editingTask.id ? { ...t, ...taskData } : t))
                toast.success('Task updated')
              } else {
                const newTask = await tasksService.create({ ...taskData, user_id: user.id })
                setTasks(prev => [newTask, ...prev])
                toast.success('Task created')
              }
              setShowModal(false)
            } catch (error) {
              toast.error('Failed to save task')
            }
          }}
        />
      )}
    </div>
  )
}

function StatCard({ label, value, color, icon: Icon }) {
  const colorClasses = {
    dark: 'bg-dark-100 dark:bg-dark-700 text-dark-700 dark:text-dark-300',
    green: 'bg-green-100 dark:bg-green-900/30 text-green-600',
    primary: 'bg-primary-100 dark:bg-primary-900/30 text-primary-600',
    yellow: 'bg-yellow-100 dark:bg-yellow-900/30 text-yellow-600',
    red: 'bg-red-100 dark:bg-red-900/30 text-red-600'
  }

  return (
    <div className={`card p-4 ${colorClasses[color]}`}>
      <div className="flex items-center gap-2">
        {Icon && <Icon className="w-5 h-5" />}
        <div>
          <p className="text-2xl font-bold">{value}</p>
          <p className="text-xs opacity-75">{label}</p>
        </div>
      </div>
    </div>
  )
}

function TaskItem({ task, onComplete, onEdit, onDelete }) {
  const priorityColors = {
    high: 'bg-red-500',
    medium: 'bg-yellow-500',
    low: 'bg-green-500'
  }

  return (
    <div className="flex items-center gap-4 p-4 rounded-xl bg-dark-50 dark:bg-dark-700/50 hover:bg-dark-100 dark:hover:bg-dark-700 transition-colors">
      <button
        onClick={() => task.status !== 'completed' && onComplete(task.id)}
        className={`w-6 h-6 rounded-full border-2 flex items-center justify-center transition-colors ${
          task.status === 'completed'
            ? 'bg-green-500 border-green-500 text-white'
            : 'border-dark-300 dark:border-dark-600 hover:border-primary-500'
        }`}
      >
        {task.status === 'completed' && <Check className="w-4 h-4" />}
      </button>

      <div className={`w-2 h-2 rounded-full ${priorityColors[task.priority || 'medium']}`} />

      <div className="flex-1 min-w-0">
        <p className={`font-medium ${task.status === 'completed' ? 'line-through text-dark-400' : ''}`}>
          {task.title}
        </p>
        {task.due_date && (
          <p className="text-xs text-dark-500 flex items-center gap-1">
            <Calendar className="w-3 h-3" />
            {format(parseISO(task.due_date), 'MMM d, yyyy')}
          </p>
        )}
      </div>

      {task.category && (
        <span className="badge bg-primary-100 dark:bg-primary-900/30 text-primary-600 text-xs">
          {task.category}
        </span>
      )}

      <div className="flex items-center gap-2">
        <button
          onClick={() => onEdit(task)}
          className="p-2 rounded-lg hover:bg-dark-200 dark:hover:bg-dark-600"
        >
          <Edit2 className="w-4 h-4" />
        </button>
        <button
          onClick={() => onDelete(task.id)}
          className="p-2 rounded-lg hover:bg-red-50 dark:hover:bg-red-900/20 text-red-500"
        >
          <Trash2 className="w-4 h-4" />
        </button>
      </div>
    </div>
  )
}

function TaskModal({ task, onClose, onSave }) {
  const [formData, setFormData] = useState(() => ({
    title: task?.title || '',
    description: task?.description || '',
    due_date: task?.due_date || format(new Date(), 'yyyy-MM-dd'),
    priority: task?.priority || 'medium',
    category: task?.category || '',
    status: task?.status || 'pending'
  }))

  const handleSubmit = (e) => {
    e.preventDefault()
    if (!formData.title.trim()) return
    onSave(formData)
  }

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-content" onClick={e => e.stopPropagation()}>
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-xl font-semibold">
            {task?.id ? 'Edit Task' : 'New Task'}
          </h2>
          <button onClick={onClose} className="p-2 rounded-lg hover:bg-dark-100 dark:hover:bg-dark-700">
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="input-group">
            <label className="input-label">Title</label>
            <input
              type="text"
              value={formData.title}
              onChange={e => setFormData(prev => ({ ...prev, title: e.target.value }))}
              className="input"
              placeholder="Task title..."
              required
            />
          </div>

          <div className="input-group">
            <label className="input-label">Description</label>
            <textarea
              value={formData.description}
              onChange={e => setFormData(prev => ({ ...prev, description: e.target.value }))}
              className="input min-h-[100px]"
              placeholder="Description..."
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="input-group">
              <label className="input-label">Due Date</label>
              <input
                type="date"
                value={formData.due_date}
                onChange={e => setFormData(prev => ({ ...prev, due_date: e.target.value }))}
                className="input"
              />
            </div>

            <div className="input-group">
              <label className="input-label">Priority</label>
              <select
                value={formData.priority}
                onChange={e => setFormData(prev => ({ ...prev, priority: e.target.value }))}
                className="input"
              >
                <option value="low">Low</option>
                <option value="medium">Medium</option>
                <option value="high">High</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="input-group">
              <label className="input-label">Category</label>
              <input
                type="text"
                value={formData.category}
                onChange={e => setFormData(prev => ({ ...prev, category: e.target.value }))}
                className="input"
                placeholder="e.g., Study, Project"
              />
            </div>

            <div className="input-group">
              <label className="input-label">Status</label>
              <select
                value={formData.status}
                onChange={e => setFormData(prev => ({ ...prev, status: e.target.value }))}
                className="input"
              >
                <option value="pending">Pending</option>
                <option value="in_progress">In Progress</option>
                <option value="completed">Completed</option>
              </select>
            </div>
          </div>

          <div className="flex justify-end gap-3 pt-4">
            <button type="button" onClick={onClose} className="btn-outline">
              Cancel
            </button>
            <button type="submit" className="btn-primary">
              {task?.id ? 'Save Changes' : 'Create Task'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
