import { useState } from 'react'
import { Eye, EyeOff, Loader2 } from 'lucide-react'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { CATEGORIES } from '@/lib/time-blocker'
import { supabase } from '@/lib/supabase'

interface AuthPageProps {
  onLoginSuccess: () => void
}

export function AuthPage({ onLoginSuccess }: AuthPageProps) {
  const [isSignUp, setIsSignUp] = useState(false)
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [shaking, setShaking] = useState(false)
  const [fadeOut, setFadeOut] = useState(false)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError(null)
    setIsLoading(true)

    if (!email || !password) {
      setIsLoading(false)
      setError('Please enter both email and password.')
      setShaking(true)
      setTimeout(() => setShaking(false), 400)
      return
    }

    const authAction = isSignUp
      ? supabase.auth.signUp({ email, password })
      : supabase.auth.signInWithPassword({ email, password })

    const { error: authError } = await authAction

    if (!authError) {
      setFadeOut(true)
      setTimeout(() => {
        onLoginSuccess()
      }, 500)
    } else {
      setIsLoading(false)
      setError(authError.message || 'Authentication failed. Please try again.')
      setShaking(true)
      setTimeout(() => setShaking(false), 400)
    }
  }

  return (
    <div
      className={`min-h-screen w-full bg-background flex transition-opacity duration-500 ${
        fadeOut ? 'opacity-0' : 'opacity-100'
      }`}
    >
      {/* Left Side - Auth Form */}
      <div className="w-full lg:w-1/2 flex items-center justify-center p-6 lg:p-12 relative">
        {/* Subtle dot grid background */}
        <div
          className="absolute inset-0 animate-grid-pulse pointer-events-none"
          style={{
            backgroundImage: `radial-gradient(circle, rgba(255,255,255,0.08) 1px, transparent 1px)`,
            backgroundSize: '24px 24px',
          }}
        />

        <div
          className={`relative z-10 w-full max-w-[380px] ${shaking ? 'animate-shake' : ''}`}
        >
          {/* Wordmark */}
          <h1 className="text-foreground text-2xl font-semibold tracking-tight">WakeUp</h1>
          <p className="text-muted-foreground text-sm mb-8">Take control of your time</p>

          {/* Toggle Login/Sign Up */}
          <div className="flex gap-1 mb-6 p-1 bg-secondary rounded-lg">
            <button
              type="button"
              onClick={() => setIsSignUp(false)}
              className={`flex-1 py-2 text-sm font-medium rounded-md transition-colors ${
                !isSignUp
                  ? 'bg-background text-foreground shadow-sm'
                  : 'text-muted-foreground hover:text-foreground'
              }`}
            >
              Sign in
            </button>
            <button
              type="button"
              onClick={() => setIsSignUp(true)}
              className={`flex-1 py-2 text-sm font-medium rounded-md transition-colors ${
                isSignUp
                  ? 'bg-background text-foreground shadow-sm'
                  : 'text-muted-foreground hover:text-foreground'
              }`}
            >
              Sign up
            </button>
          </div>

          {/* Form */}
          <form onSubmit={handleSubmit} className="space-y-4">
            {/* Email */}
            <div className="space-y-2">
              <label htmlFor="email" className="text-xs font-medium text-muted-foreground">
                Email
              </label>
              <Input
                id="email"
                type="email"
                placeholder="you@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className={`bg-secondary border-border text-foreground placeholder:text-muted-foreground focus-visible:ring-chart-1 focus-visible:ring-offset-0 focus-visible:border-transparent transition-colors h-11 ${
                  error ? 'border-destructive/60' : ''
                }`}
                disabled={isLoading}
              />
            </div>

            {/* Password */}
            <div className="space-y-2">
              <label htmlFor="password" className="text-xs font-medium text-muted-foreground">
                Password
              </label>
              <div className="relative">
                <Input
                  id="password"
                  type={showPassword ? 'text' : 'password'}
                  placeholder="••••••••"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className={`bg-secondary border-border text-foreground placeholder:text-muted-foreground pr-10 focus-visible:ring-chart-1 focus-visible:ring-offset-0 focus-visible:border-transparent transition-colors h-11 ${
                    error ? 'border-destructive/60' : ''
                  }`}
                  disabled={isLoading}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors"
                  tabIndex={-1}
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            {/* Error message */}
            {error && <p className="text-destructive text-xs">{error}</p>}

            {/* Submit button */}
            <Button
              type="submit"
              disabled={isLoading}
              className="w-full h-11 bg-chart-1 hover:bg-chart-1/90 text-background font-medium border-0 transition-all shadow-lg shadow-chart-1/20"
            >
              {isLoading ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : isSignUp ? (
                'Create account'
              ) : (
                'Sign in'
              )}
            </Button>
          </form>

          <p className="text-muted-foreground text-xs text-center mt-6">
            {isSignUp ? 'Already have an account?' : "Don't have an account?"}{' '}
            <button
              type="button"
              onClick={() => setIsSignUp(!isSignUp)}
              className="text-foreground hover:underline font-medium"
            >
              {isSignUp ? 'Sign in' : 'Sign up'}
            </button>
          </p>
        </div>
      </div>

      {/* Right Side - Hero Preview */}
      <div className="hidden lg:flex w-1/2 bg-secondary/30 items-center justify-center p-8 relative overflow-hidden">
        {/* Glassmorphism blur background */}
        <div className="absolute inset-0 bg-gradient-to-br from-chart-1/5 via-transparent to-chart-2/5" />

        {/* Floating preview card */}
        <div
          className="relative w-full max-w-[700px] animate-float"
          style={{
            perspective: '1000px',
          }}
        >
          <div
            className="bg-card border border-border rounded-xl shadow-2xl overflow-hidden transform hover:scale-[1.02] transition-transform duration-500"
            style={{
              transform: 'rotateY(-5deg) rotateX(5deg)',
            }}
          >
            {/* Preview Header */}
            <div className="px-4 py-3 border-b border-border flex items-center justify-between">
              <div className="flex items-center gap-3">
                <h3 className="text-sm font-semibold text-foreground">WakeUp</h3>
                <div className="flex items-center gap-1.5">
                  <div className="h-6 w-6 rounded bg-secondary flex items-center justify-center">
                    <span className="text-[10px] text-muted-foreground">{'<'}</span>
                  </div>
                  <div className="h-6 px-2 rounded bg-secondary flex items-center justify-center">
                    <span className="text-[10px] text-muted-foreground">Today</span>
                  </div>
                  <div className="h-6 w-6 rounded bg-secondary flex items-center justify-center">
                    <span className="text-[10px] text-muted-foreground">{'>'}</span>
                  </div>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <div className="h-6 px-2 rounded bg-secondary flex items-center gap-1">
                  <span className="text-[10px] text-muted-foreground">5 days</span>
                </div>
                <div className="h-6 px-2 rounded bg-primary flex items-center">
                  <span className="text-[10px] text-primary-foreground">+ Add</span>
                </div>
              </div>
            </div>

            {/* Category Legend */}
            <div className="px-4 py-2 border-b border-border flex items-center gap-4">
              {CATEGORIES.map((cat) => (
                <div key={cat.value} className="flex items-center gap-1.5">
                  <span className={`w-2 h-2 rounded-full ${cat.color}`} />
                  <span className="text-[10px] text-muted-foreground">{cat.label}</span>
                </div>
              ))}
            </div>

            {/* Main Content - Calendar + Sidebar */}
            <div className="flex">
              {/* Calendar Grid Preview */}
              <div className="flex-1 p-3">
                <div className="flex">
                  {/* Time labels */}
                  <div className="w-10 flex-shrink-0">
                    {['6 AM', '7 AM', '8 AM', '9 AM', '10 AM', '11 AM', '12 PM'].map((time) => (
                      <div key={time} className="h-8 flex items-start justify-end pr-2">
                        <span className="text-[9px] text-muted-foreground">{time}</span>
                      </div>
                    ))}
                  </div>

                  {/* Day columns */}
                  <div className="flex-1 flex">
                    {['Mon', 'Tue', 'Wed', 'Thu', 'Fri'].map((day, i) => (
                      <div key={day} className="flex-1 min-w-0 border-l border-border/50 first:border-l-0">
                        {/* Day header */}
                        <div
                          className={`h-6 flex items-center justify-center text-[10px] font-medium text-muted-foreground mb-1 ${
                            i === 2 ? 'text-foreground' : ''
                          }`}
                        >
                          <span
                            className={
                              i === 2
                                ? 'bg-primary text-primary-foreground px-1.5 py-0.5 rounded-full text-[9px]'
                                : ''
                            }
                          >
                            {day} {10 + i}
                          </span>
                        </div>
                        {/* Time slots with sample events */}
                        <div className="space-y-px relative">
                          {[0, 1, 2, 3, 4, 5, 6].map((slot) => (
                            <div key={slot} className="h-8 border-b border-border/30 relative">
                              {/* Sample events */}
                              {i === 0 && slot === 1 && (
                                <div className="absolute inset-x-0.5 top-0 h-[30px] bg-class rounded-md px-1 py-0.5">
                                  <span className="text-[8px] text-background font-medium">
                                    Physics 101
                                  </span>
                                </div>
                              )}
                              {i === 1 && slot === 2 && (
                                <div className="absolute inset-x-0.5 top-0 h-[62px] bg-coding rounded-md px-1 py-0.5">
                                  <span className="text-[8px] text-background font-medium">
                                    React Project
                                  </span>
                                </div>
                              )}
                              {i === 2 && slot === 0 && (
                                <div className="absolute inset-x-0.5 top-0 h-[30px] bg-scheduled rounded-md px-1 py-0.5">
                                  <span className="text-[8px] text-background font-medium">
                                    Meeting
                                  </span>
                                </div>
                              )}
                              {i === 2 && slot === 3 && (
                                <div className="absolute inset-x-0.5 top-0 h-[30px] bg-completed rounded-md px-1 py-0.5">
                                  <span className="text-[8px] text-background font-medium">
                                    Workout
                                  </span>
                                </div>
                              )}
                              {i === 3 && slot === 1 && (
                                <div className="absolute inset-x-0.5 top-0 h-[62px] bg-class rounded-md px-1 py-0.5">
                                  <span className="text-[8px] text-background font-medium">
                                    Math 201
                                  </span>
                                </div>
                              )}
                              {i === 4 && slot === 4 && (
                                <div className="absolute inset-x-0.5 top-0 h-[30px] bg-scheduled rounded-md px-1 py-0.5">
                                  <span className="text-[8px] text-background font-medium">
                                    Code Review
                                  </span>
                                </div>
                              )}
                            </div>
                          ))}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              {/* Stats Sidebar Preview */}
              <div className="w-[180px] border-l border-border bg-muted/20 p-3">
                <h4 className="text-[10px] uppercase tracking-wider text-muted-foreground font-medium mb-2">
                  This Week
                </h4>

                {/* Stats cards */}
                <div className="grid grid-cols-1 gap-1.5 mb-4">
                  <Card className="p-2 gap-0.5 border-border/50">
                    <span className="text-[9px] text-muted-foreground">Scheduled</span>
                    <span className="text-sm font-semibold text-foreground">24h</span>
                  </Card>
                  <Card className="p-2 gap-0.5 border-border/50">
                    <span className="text-[9px] text-muted-foreground">Completed</span>
                    <span className="text-sm font-semibold text-foreground">18h</span>
                  </Card>
                  <Card className="p-2 gap-0.5 border-border/50">
                    <span className="text-[9px] text-muted-foreground">Rate</span>
                    <span className="text-sm font-semibold text-foreground">75%</span>
                  </Card>
                </div>

                {/* Category bars */}
                <h4 className="text-[10px] uppercase tracking-wider text-muted-foreground font-medium mb-2">
                  By Category
                </h4>
                <div className="space-y-2">
                  {CATEGORIES.map((cat, i) => (
                    <div key={cat.value} className="space-y-1">
                      <div className="flex items-center justify-between text-[9px]">
                        <span className="text-muted-foreground">{cat.label}</span>
                        <span className="font-medium text-foreground">{[8, 6, 5, 5, 7][i]}h</span>
                      </div>
                      <div className="h-1.5 bg-secondary rounded-full overflow-hidden">
                        <div
                          className={`h-full rounded-full ${cat.color}`}
                          style={{ width: `${[100, 75, 62, 62, 87][i]}%` }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
