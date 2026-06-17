import { useState, useEffect } from 'react'
import { Outlet, NavLink, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { useTheme } from '../context/ThemeContext'
import {
  LayoutDashboard,
  Upload,
  Book,
  FileText,
  Brain,
  MessageCircle,
  Calendar,
  BarChart3,
  User,
  Settings,
  LogOut,
  Menu,
  X,
  Moon,
  Sun,
  Bell,
  ChevronRight
} from 'lucide-react'

const navItems = [
  { path: '/dashboard', icon: LayoutDashboard, label: 'Dashboard' },
  { path: '/upload', icon: Upload, label: 'Upload Notes' },
  { path: '/library', icon: Book, label: 'Notes Library' },
  { path: '/summary', icon: FileText, label: 'AI Summary' },
  { path: '/quiz', icon: Brain, label: 'Quiz Generator' },
  { path: '/assistant', icon: MessageCircle, label: 'AI Assistant' },
  { path: '/planner', icon: Calendar, label: 'Study Planner' },
  { path: '/analytics', icon: BarChart3, label: 'Analytics' },
]

const bottomNavItems = [
  { path: '/profile', icon: User, label: 'Profile' },
  { path: '/settings', icon: Settings, label: 'Settings' },
]

export default function MainLayout() {
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false)
  const { user, profile, signOut } = useAuth()
  const { theme, toggleTheme, isDark } = useTheme()
  const navigate = useNavigate()

  const handleSignOut = async () => {
    try {
      await signOut()
      navigate('/login')
    } catch (error) {
      console.error('Sign out error:', error)
    }
  }

  // Handle responsive sidebar
  useEffect(() => {
    const handleResize = () => {
      if (window.innerWidth < 1024) {
        setSidebarCollapsed(true)
      }
    }

    handleResize()
    window.addEventListener('resize', handleResize)
    return () => window.removeEventListener('resize', handleResize)
  }, [])

  const NavItem = ({ item, collapsed }) => {
    const content = (
      <NavLink
        to={item.path}
        onClick={() => window.innerWidth < 1024 && setSidebarOpen(false)}
        className={({ isActive }) =>
          `flex items-center ${collapsed ? 'justify-center' : 'gap-3'} px-4 py-3 rounded-xl transition-all duration-200 group ${
            isActive
              ? 'bg-primary-100 dark:bg-primary-900/30 text-primary-700 dark:text-primary-400 font-medium'
              : 'text-dark-600 dark:text-dark-300 hover:bg-dark-100 dark:hover:bg-dark-700'
          }`
        }
      >
        <item.icon className={`w-5 h-5 flex-shrink-0 ${
          collapsed ? 'group-hover:scale-110' : ''
        } transition-transform`} />
        {!collapsed && (
          <span className="truncate">{item.label}</span>
        )}
      </NavLink>
    )

    if (collapsed) {
      return (
        <div className="relative group">
          {content}
          <div className="absolute left-full ml-2 top-1/2 -translate-y-1/2 px-3 py-2 bg-dark-900 dark:bg-dark-100 text-white dark:text-dark-900 text-sm font-medium rounded-lg opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-all duration-200 whitespace-nowrap z-50 pointer-events-none">
            {item.label}
          </div>
        </div>
      )
    }

    return content
  }

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-dark-950 flex">
      {/* Mobile Overlay */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 bg-black/50 backdrop-blur-sm z-30 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside
        className={`fixed lg:sticky top-0 h-screen z-40 transition-all duration-300 ${
          sidebarOpen ? '-translate-x-full lg:translate-x-0' : 'translate-x-0'
        } ${sidebarCollapsed ? 'w-20' : 'w-72'}`}
      >
        <div className="h-full glass flex flex-col">
          {/* Logo */}
          <div className={`p-6 border-b border-dark-200/10 dark:border-dark-700/50 ${sidebarCollapsed ? 'px-4' : ''}`}>
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl gradient-primary flex items-center justify-center flex-shrink-0">
                <svg className="w-6 h-6 text-white" fill="currentColor" viewBox="0 0 24 24">
                  <path d="M12 3L1 9l5.5 3L1 15l11 6 11-6-5.5-3L23 9L12 3zm0 3l6.5 3.5L12 13 5.5 9.5 12 6zM12 21l-6.5-3.5 6.5-3.5 6.5 3.5L12 21z" />
                </svg>
              </div>
              {!sidebarCollapsed && (
                <div>
                  <h1 className="text-lg font-bold text-dark-900 dark:text-white">StudyFlow</h1>
                  <p className="text-xs text-dark-500 dark:text-dark-400">AI Learning Assistant</p>
                </div>
              )}
            </div>
          </div>

          {/* Navigation */}
          <nav className="flex-1 px-4 py-6 space-y-2 overflow-y-auto no-scrollbar">
            {navItems.map((item) => (
              <NavItem key={item.path} item={item} collapsed={sidebarCollapsed} />
            ))}
          </nav>

          {/* Bottom Section */}
          <div className="p-4 space-y-2 border-t border-dark-200/10 dark:border-dark-700/50">
            {bottomNavItems.map((item) => (
              <NavItem key={item.path} item={item} collapsed={sidebarCollapsed} />
            ))}

            {/* Theme Toggle */}
            <button
              onClick={toggleTheme}
              className={`flex items-center ${sidebarCollapsed ? 'justify-center' : 'gap-3'} px-4 py-3 rounded-xl text-dark-600 dark:text-dark-300 hover:bg-dark-100 dark:hover:bg-dark-700 transition-all w-full`}
            >
              {isDark ? <Sun className="w-5 h-5" /> : <Moon className="w-5 h-5" />}
              {!sidebarCollapsed && <span>{isDark ? 'Light Mode' : 'Dark Mode'}</span>}
            </button>

            {/* Sign Out */}
            <button
              onClick={handleSignOut}
              className={`flex items-center ${sidebarCollapsed ? 'justify-center' : 'gap-3'} px-4 py-3 rounded-xl text-red-500 hover:bg-red-50 dark:hover:bg-red-900/20 transition-all w-full`}
            >
              <LogOut className="w-5 h-5" />
              {!sidebarCollapsed && <span>Sign Out</span>}
            </button>
          </div>

          {/* Collapse Toggle (Desktop) */}
          <button
            onClick={() => setSidebarCollapsed(!sidebarCollapsed)}
            className="hidden lg:flex absolute -right-3 top-20 w-6 h-6 bg-primary-500 rounded-full items-center justify-center text-white shadow-lg hover:bg-primary-600 transition-colors"
          >
            <ChevronRight className={`w-4 h-4 transition-transform ${sidebarCollapsed ? 'rotate-180' : ''}`} />
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-h-screen">
        {/* Top Header */}
        <header className="sticky top-0 z-20 glass-light px-6 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              {/* Mobile Menu Toggle */}
              <button
                onClick={() => setSidebarOpen(!sidebarOpen)}
                className="lg:hidden p-2 rounded-xl hover:bg-dark-100 dark:hover:bg-dark-700 transition-colors"
              >
                {sidebarOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
              </button>

              {/* Welcome Message */}
              <div>
                <h2 className="text-xl font-semibold text-dark-900 dark:text-white">
                  Welcome back, {profile?.name || 'Student'}!
                </h2>
                <p className="text-sm text-dark-500 dark:text-dark-400">
                  Let's continue your learning journey
                </p>
              </div>
            </div>

            <div className="flex items-center gap-4">
              {/* Quick Actions */}
              <div className="hidden md:flex items-center gap-2">
                <NavLink
                  to="/upload"
                  className="btn-ghost px-4 py-2 text-sm"
                >
                  <Upload className="w-4 h-4" />
                  Upload
                </NavLink>
                <NavLink
                  to="/assistant"
                  className="btn-primary px-4 py-2 text-sm"
                >
                  <MessageCircle className="w-4 h-4" />
                  AI Assistant
                </NavLink>
              </div>

              {/* Notifications */}
              <button className="relative p-2 rounded-xl hover:bg-dark-100 dark:hover:bg-dark-700 transition-colors">
                <Bell className="w-5 h-5" />
                <span className="absolute top-1 right-1 w-2 h-2 bg-red-500 rounded-full" />
              </button>

              {/* Profile */}
              <NavLink
                to="/profile"
                className="flex items-center gap-3 px-3 py-2 rounded-xl hover:bg-dark-100 dark:hover:bg-dark-700 transition-colors"
              >
                <div className="w-8 h-8 rounded-full bg-primary-100 dark:bg-primary-900 flex items-center justify-center">
                  {profile?.avatar ? (
                    <img
                      src={profile.avatar}
                      alt={profile.name}
                      className="w-8 h-8 rounded-full object-cover"
                    />
                  ) : (
                    <span className="text-sm font-semibold text-primary-600 dark:text-primary-400">
                      {profile?.name?.charAt(0).toUpperCase() || 'U'}
                    </span>
                  )}
                </div>
                <span className="hidden md:block text-sm font-medium">{profile?.name}</span>
              </NavLink>
            </div>
          </div>
        </header>

        {/* Page Content */}
        <main className="flex-1 p-6 overflow-y-auto">
          <Outlet />
        </main>
      </div>
    </div>
  )
}
