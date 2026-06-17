import { Outlet } from 'react-router-dom'

export default function AuthLayout() {
  return (
    <div className="min-h-screen flex">
      {/* Left side - Branding */}
      <div className="hidden lg:flex lg:w-1/2 gradient-primary relative overflow-hidden">
        <div className="absolute inset-0 bg-black/20" />
        <div className="relative z-10 flex flex-col justify-center px-12 text-white">
          <div className="animate-fade-in">
            <div className="flex items-center gap-3 mb-8">
              <div className="w-12 h-12 rounded-xl bg-white/20 backdrop-blur flex items-center justify-center">
                <svg className="w-8 h-8" fill="currentColor" viewBox="0 0 24 24">
                  <path d="M12 3L1 9l5.5 3L1 15l11 6 11-6-5.5-3L23 9L12 3zm0 3l6.5 3.5L12 13 5.5 9.5 12 6zM12 21l-6.5-3.5 6.5-3.5 6.5 3.5L12 21z" />
                </svg>
              </div>
              <h1 className="text-3xl font-bold">StudyFlow AI</h1>
            </div>

            <h2 className="text-5xl font-bold mb-6 leading-tight">
              Transform Your<br />
              Learning Journey
            </h2>

            <p className="text-xl text-white/80 mb-8 max-w-md">
              AI-powered study assistant that helps you summarize notes, generate quizzes,
              and master any subject with intelligent tutoring.
            </p>

            <div className="grid grid-cols-2 gap-4">
              {[
                { icon: '📝', label: 'AI Summaries' },
                { icon: '🧠', label: 'Smart Quizzes' },
                { icon: '💡', label: 'AI Tutor' },
                { icon: '📊', label: 'Analytics' }
              ].map((feature, i) => (
                <div
                  key={i}
                  className="flex items-center gap-3 bg-white/10 backdrop-blur rounded-xl p-4"
                >
                  <span className="text-2xl">{feature.icon}</span>
                  <span className="font-medium">{feature.label}</span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Decorative elements */}
        <div className="absolute -bottom-32 -right-32 w-96 h-96 bg-white/10 rounded-full blur-3xl" />
        <div className="absolute -top-32 -left-32 w-96 h-96 bg-white/10 rounded-full blur-3xl" />
      </div>

      {/* Right side - Form */}
      <div className="flex-1 flex items-center justify-center p-8 bg-gray-50 dark:bg-dark-950">
        <div className="w-full max-w-md">
          <Outlet />
        </div>
      </div>
    </div>
  )
}
