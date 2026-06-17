import { useState, useEffect } from 'react'
import { useAuth } from '../context/AuthContext'
import { notesService, quizzesService, tasksService, achievementsService } from '../services/database'
import { supabase } from '../lib/supabase'
import toast from 'react-hot-toast'
import {
  User,
  Mail,
  Edit2,
  Camera,
  Save,
  Loader2,
  Book,
  Brain,
  CheckCircle,
  Trophy,
  Calendar
} from 'lucide-react'

export default function Profile() {
  const { user, profile, updateProfile } = useAuth()

  const [editing, setEditing] = useState(false)
  const [formData, setFormData] = useState({
    name: '',
    email: ''
  })
  const [stats, setStats] = useState({
    notesCount: 0,
    quizzesCount: 0,
    tasksCompleted: 0,
    achievements: 0
  })
  const [achievements, setAchievements] = useState([])
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [uploadingAvatar, setUploadingAvatar] = useState(false)

  useEffect(() => {
    if (user && profile) {
      setFormData({
        name: profile.name || '',
        email: profile.email || user.email || ''
      })
      loadStats()
    }
  }, [user, profile])

  const loadStats = async () => {
    try {
      const [notes, quizzes, tasks, achievementsData] = await Promise.all([
        notesService.getAll(user.id).catch(() => []),
        quizzesService.getAll(user.id).catch(() => []),
        tasksService.getAll(user.id).catch(() => []),
        achievementsService.getAll(user.id).catch(() => [])
      ])

      setStats({
        notesCount: notes.length,
        quizzesCount: quizzes.length,
        tasksCompleted: tasks.filter(t => t.status === 'completed').length,
        achievements: achievementsData.length
      })
      setAchievements(achievementsData)
    } catch (error) {
      console.error('Error loading stats:', error)
    } finally {
      setLoading(false)
    }
  }

  const handleSave = async () => {
    if (!formData.name.trim()) {
      toast.error('Name is required')
      return
    }

    setSaving(true)

    try {
      await updateProfile({
        name: formData.name
      })
      setEditing(false)
      toast.success('Profile updated')
    } catch (error) {
      console.error('Error updating profile:', error)
      toast.error('Failed to update profile')
    } finally {
      setSaving(false)
    }
  }

  const handleAvatarUpload = async (e) => {
    const file = e.target.files?.[0]
    if (!file) return

    if (!file.type.startsWith('image/')) {
      toast.error('Please upload an image file')
      return
    }

    if (file.size > 5 * 1024 * 1024) {
      toast.error('Image size should be less than 5MB')
      return
    }

    setUploadingAvatar(true)

    try {
      const fileExt = file.name.split('.').pop()
      const fileName = `${user.id}/avatar.${fileExt}`

      const { error: uploadError } = await supabase.storage
        .from('avatars')
        .upload(fileName, file, { upsert: true })

      if (uploadError) throw uploadError

      const { data: { publicUrl } } = supabase.storage
        .from('avatars')
        .getPublicUrl(fileName)

      await updateProfile({
        avatar: publicUrl
      })

      toast.success('Avatar updated!')
    } catch (error) {
      console.error('Error uploading avatar:', error)
      toast.error('Failed to upload avatar')
    } finally {
      setUploadingAvatar(false)
    }
  }

  const memberSince = user?.created_at
    ? new Date(user.created_at).toLocaleDateString('en-US', {
        month: 'long',
        year: 'numeric'
      })
    : 'Unknown'

  if (loading) {
    return (
      <div className="max-w-4xl mx-auto space-y-6">
        <div className="h-48 skeleton rounded-xl" />
        <div className="h-96 skeleton rounded-xl" />
      </div>
    )
  }

  return (
    <div className="max-w-4xl mx-auto space-y-6 animate-fade-in">
      {/* Header */}
      <div className="card overflow-hidden">
        {/* Cover Image */}
        <div className="h-32 bg-gradient-to-r from-primary-500 via-secondary-500 to-accent-500" />

        {/* Profile Info */}
        <div className="relative px-6 pb-6 pt-16">
          {/* Avatar */}
          <div className="absolute -top-12 left-6">
            <div className="relative">
              <div className="w-24 h-24 rounded-full bg-primary-100 dark:bg-primary-900 flex items-center justify-center border-4 border-white dark:border-dark-800 overflow-hidden">
                {profile?.avatar ? (
                  <img
                    src={profile.avatar}
                    alt={profile.name}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <User className="w-10 h-10 text-primary-600 dark:text-primary-400" />
                )}
              </div>

              <label className="absolute bottom-0 right-0 w-8 h-8 rounded-full bg-primary-500 flex items-center justify-center cursor-pointer hover:bg-primary-600 transition-colors text-white shadow-lg">
                {uploadingAvatar ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Camera className="w-4 h-4" />
                )}
                <input
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={handleAvatarUpload}
                  disabled={uploadingAvatar}
                />
              </label>
            </div>
          </div>

          {/* Name & Email */}
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="ml-28 md:ml-0">
              {editing ? (
                <input
                  type="text"
                  value={formData.name}
                  onChange={(e) => setFormData(prev => ({ ...prev, name: e.target.value }))}
                  className="input text-2xl font-bold w-full md:w-auto"
                  placeholder="Your name"
                />
              ) : (
                <h1 className="text-2xl font-bold">{profile?.name || 'Student'}</h1>
              )}
              <div className="flex items-center gap-2 text-dark-500 mt-1">
                <Mail className="w-4 h-4" />
                <span>{profile?.email || user?.email}</span>
              </div>
              <div className="flex items-center gap-2 text-dark-500 text-sm mt-1">
                <Calendar className="w-4 h-4" />
                <span>Member since {memberSince}</span>
              </div>
            </div>

            <div className="flex gap-2">
              {editing ? (
                <>
                  <button
                    onClick={() => setEditing(false)}
                    className="btn-outline"
                    disabled={saving}
                  >
                    Cancel
                  </button>
                  <button
                    onClick={handleSave}
                    disabled={saving}
                    className="btn-primary"
                  >
                    {saving ? (
                      <>
                        <Loader2 className="w-5 h-5 animate-spin" />
                        Saving...
                      </>
                    ) : (
                      <>
                        <Save className="w-5 h-5" />
                        Save
                      </>
                    )}
                  </button>
                </>
              ) : (
                <button
                  onClick={() => setEditing(true)}
                  className="btn-primary"
                >
                  <Edit2 className="w-5 h-5" />
                  Edit Profile
                </button>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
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
          color="green"
        />
        <StatCard
          icon={Trophy}
          label="Badges"
          value={stats.achievements}
          color="accent"
        />
      </div>

      {/* Achievements */}
      {achievements.length > 0 && (
        <div className="card p-6">
          <h2 className="text-xl font-semibold mb-4">Achievements</h2>
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
            {achievements.map(achievement => (
              <div
                key={achievement.id}
                className="flex flex-col items-center gap-3 p-4 rounded-xl bg-gradient-to-br from-accent-50 to-accent-100 dark:from-accent-900/20 dark:to-accent-800/20 border border-accent-200 dark:border-accent-700"
              >
                <span className="text-4xl">{achievement.icon}</span>
                <div className="text-center">
                  <p className="font-semibold text-sm">{achievement.title}</p>
                  <p className="text-xs text-dark-500 mt-1">{achievement.description}</p>
                </div>
                <span className="text-xs text-dark-400">
                  {new Date(achievement.earned_at).toLocaleDateString()}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Account Settings Link */}
      <div className="card p-6">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="font-semibold">Account Settings</h3>
            <p className="text-sm text-dark-500">Manage your account preferences and settings</p>
          </div>
          <a
            href="/settings"
            className="btn-outline"
          >
            Manage Settings
          </a>
        </div>
      </div>
    </div>
  )
}

function StatCard({ icon: Icon, label, value, color }) {
  const colors = {
    primary: 'bg-primary-100 dark:bg-primary-900/30 text-primary-600',
    secondary: 'bg-secondary-100 dark:bg-secondary-900/30 text-secondary-600',
    green: 'bg-green-100 dark:bg-green-900/30 text-green-600',
    accent: 'bg-accent-100 dark:bg-accent-900/30 text-accent-600'
  }

  return (
    <div className="card p-4">
      <div className="flex items-center gap-3">
        <div className={`w-10 h-10 rounded-lg ${colors[color]} flex items-center justify-center`}>
          <Icon className="w-5 h-5" />
        </div>
        <div>
          <p className="text-2xl font-bold">{value}</p>
          <p className="text-xs text-dark-500">{label}</p>
        </div>
      </div>
    </div>
  )
}
