import { useState } from 'react'
import { useAuth } from '../context/AuthContext'
import { useTheme } from '../context/ThemeContext'
import { useNavigate } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import toast from 'react-hot-toast'
import {
  User,
  Bell,
  Moon,
  Sun,
  Globe,
  Shield,
  Key,
  Trash2,
  LogOut,
  Loader2,
  AlertTriangle,
  Check
} from 'lucide-react'

export default function Settings() {
  const { user, profile, signOut } = useAuth()
  const { theme, setTheme, isDark } = useTheme()
  const navigate = useNavigate()

  const [notifications, setNotifications] = useState(true)
  const [saving, setSaving] = useState(false)
  const [showDeleteAccount, setShowDeleteAccount] = useState(false)
  const [deleteConfirmName, setDeleteConfirmName] = useState('')

  const handleSignOut = async () => {
    try {
      await signOut()
      navigate('/login')
      toast.success('Signed out successfully')
    } catch (error) {
      toast.error('Failed to sign out')
    }
  }

  const handleChangePassword = async () => {
    try {
      const { error } = await supabase.auth.resetPasswordForEmail(user.email, {
        redirectTo: `${window.location.origin}/reset-password`
      })
      if (error) throw error
      toast.success('Password reset email sent')
    } catch (error) {
      toast.error('Failed to send reset email')
    }
  }

  const handleDeleteAccount = async () => {
    if (deleteConfirmName !== profile?.name) {
      toast.error('Name does not match')
      return
    }

    try {
      setSaving(true)
      await supabase.rpc('delete_user_account')
      await signOut()
      toast.success('Account deleted')
      navigate('/login')
    } catch (error) {
      console.error('Delete account error:', error)
      toast.error('Failed to delete account. Please contact support.')
    } finally {
      setSaving(false)
      setShowDeleteAccount(false)
    }
  }

  const settingsSections = [
    {
      title: 'Appearance',
      icon: isDark ? Moon : Sun,
      content: (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="font-medium">Theme</p>
              <p className="text-sm text-dark-500">Choose your preferred theme</p>
            </div>
            <div className="flex gap-2">
              <button
                onClick={() => setTheme('light')}
                className={`flex items-center gap-2 px-4 py-2 rounded-lg transition-all ${
                  theme === 'light'
                    ? 'bg-primary-500 text-white shadow-lg shadow-primary-500/30'
                    : 'bg-dark-100 dark:bg-dark-700 text-dark-600 dark:text-dark-300'
                }`}
              >
                <Sun className="w-4 h-4" />
                Light
              </button>
              <button
                onClick={() => setTheme('dark')}
                className={`flex items-center gap-2 px-4 py-2 rounded-lg transition-all ${
                  theme === 'dark'
                    ? 'bg-primary-500 text-white shadow-lg shadow-primary-500/30'
                    : 'bg-dark-100 dark:bg-dark-700 text-dark-600 dark:text-dark-300'
                }`}
              >
                <Moon className="w-4 h-4" />
                Dark
              </button>
            </div>
          </div>
        </div>
      )
    },
    {
      title: 'Notifications',
      icon: Bell,
      content: (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="font-medium">Push Notifications</p>
              <p className="text-sm text-dark-500">Receive notifications about your progress</p>
            </div>
            <label className="relative inline-flex items-center cursor-pointer">
              <input
                type="checkbox"
                checked={notifications}
                onChange={(e) => setNotifications(e.target.checked)}
                className="sr-only peer"
              />
              <div className="w-11 h-6 bg-dark-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-primary-500/20 rounded-full peer dark:bg-dark-700 peer-checked:after:translate-x-full rtl:peer-checked:after:-translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:start-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-primary-500"></div>
            </label>
          </div>
          <div className="flex items-center justify-between">
            <div>
              <p className="font-medium">Study Reminders</p>
              <p className="text-sm text-dark-500">Get daily study reminders</p>
            </div>
            <label className="relative inline-flex items-center cursor-pointer">
              <input
                type="checkbox"
                defaultChecked
                className="sr-only peer"
              />
              <div className="w-11 h-6 bg-dark-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-primary-500/20 rounded-full peer dark:bg-dark-700 peer-checked:after:translate-x-full rtl:peer-checked:after:-translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:start-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-primary-500"></div>
            </label>
          </div>
        </div>
      )
    },
    {
      title: 'Language',
      icon: Globe,
      content: (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="font-medium">Language</p>
              <p className="text-sm text-dark-500">Select your preferred language</p>
            </div>
            <select className="input py-2 w-40">
              <option value="en">English</option>
              <option value="es">Spanish</option>
              <option value="fr">French</option>
              <option value="de">German</option>
            </select>
          </div>
        </div>
      )
    },
    {
      title: 'Security',
      icon: Shield,
      content: (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="font-medium">Change Password</p>
              <p className="text-sm text-dark-500">Update your password</p>
            </div>
            <button
              onClick={handleChangePassword}
              className="btn-outline"
            >
              <Key className="w-4 h-4" />
              Change
            </button>
          </div>
        </div>
      )
    },
    {
      title: 'Account',
      icon: User,
      content: (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="font-medium">Sign Out</p>
              <p className="text-sm text-dark-500">Sign out of your account</p>
            </div>
            <button
              onClick={handleSignOut}
              className="btn-outline"
            >
              <LogOut className="w-4 h-4" />
              Sign Out
            </button>
          </div>

          <div className="flex items-center justify-between pt-4 border-t border-dark-200 dark:border-dark-700">
            <div>
              <p className="font-medium text-red-600">Delete Account</p>
              <p className="text-sm text-dark-500">Permanently delete your account and all data</p>
            </div>
            <button
              onClick={() => setShowDeleteAccount(true)}
              className="btn-danger"
            >
              <Trash2 className="w-4 h-4" />
              Delete
            </button>
          </div>
        </div>
      )
    }
  ]

  return (
    <div className="max-w-3xl mx-auto space-y-6 animate-fade-in">
      {/* Header */}
      <div>
        <h1 className="text-3xl font-bold text-dark-900 dark:text-white">Settings</h1>
        <p className="text-dark-500 dark:text-dark-400 mt-1">
          Manage your account preferences and settings
        </p>
      </div>

      {/* Settings Sections */}
      <div className="space-y-4">
        {settingsSections.map((section, index) => (
          <div key={index} className="card p-6">
            <div className="flex items-center gap-3 mb-4">
              <div className="w-10 h-10 rounded-xl bg-primary-100 dark:bg-primary-900/30 flex items-center justify-center">
                <section.icon className="w-5 h-5 text-primary-600 dark:text-primary-400" />
              </div>
              <h2 className="text-lg font-semibold">{section.title}</h2>
            </div>
            {section.content}
          </div>
        ))}
      </div>

      {/* Version Info */}
      <div className="text-center text-sm text-dark-500">
        <p>StudyFlow AI v1.0.0</p>
        <p className="mt-1">Built with React, Supabase, and AI</p>
      </div>

      {/* Delete Account Modal */}
      {showDeleteAccount && (
        <div className="modal-overlay" onClick={() => setShowDeleteAccount(false)}>
          <div
            className="modal-content max-w-md"
            onClick={e => e.stopPropagation()}
          >
            <div className="flex items-center gap-3 mb-6 text-red-500">
              <AlertTriangle className="w-8 h-8" />
              <h2 className="text-xl font-bold">Delete Account</h2>
            </div>

            <div className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-xl p-4 mb-6">
              <p className="text-sm text-red-700 dark:text-red-400">
                This action cannot be undone. All your data including notes, quizzes,
                and progress will be permanently deleted.
              </p>
            </div>

            <div className="mb-6">
              <label className="input-label block mb-2">
                Type your name (<strong>{profile?.name}</strong>) to confirm:
              </label>
              <input
                type="text"
                value={deleteConfirmName}
                onChange={(e) => setDeleteConfirmName(e.target.value)}
                className="input"
                placeholder={profile?.name}
              />
            </div>

            <div className="flex gap-3">
              <button
                onClick={() => setShowDeleteAccount(false)}
                className="btn-outline flex-1"
                disabled={saving}
              >
                Cancel
              </button>
              <button
                onClick={handleDeleteAccount}
                disabled={saving || deleteConfirmName !== profile?.name}
                className="btn-danger flex-1"
              >
                {saving ? (
                  <>
                    <Loader2 className="w-5 h-5 animate-spin" />
                    Deleting...
                  </>
                ) : (
                  <>
                    <Trash2 className="w-5 h-5" />
                    Delete Account
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
