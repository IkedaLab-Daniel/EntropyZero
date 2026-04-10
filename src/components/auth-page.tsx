import { useState } from 'react'
import { Eye, EyeOff, Loader2 } from 'lucide-react'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'

// TODO: Move these to environment variables
const VALID_USER = 'admin'
const VALID_PASS = 'your-password'

interface AuthPageProps {
  onLoginSuccess: () => void
}

export function AuthPage({ onLoginSuccess }: AuthPageProps) {
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState(false)
  const [shaking, setShaking] = useState(false)
  const [fadeOut, setFadeOut] = useState(false)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError(false)
    setIsLoading(true)

    // Artificial delay for UX
    await new Promise((resolve) => setTimeout(resolve, 600))

    if (username === VALID_USER && password === VALID_PASS) {
      setFadeOut(true)
      setTimeout(() => {
        onLoginSuccess()
      }, 500)
    } else {
      setIsLoading(false)
      setError(true)
      setShaking(true)
      setTimeout(() => setShaking(false), 400)
    }
  }

  return (
    <div className="min-h-screen w-full bg-[#0a0a0a] flex items-center justify-center relative overflow-hidden">
      {/* Animated dot grid overlay */}
      <div
        className="absolute inset-0 animate-grid-pulse"
        style={{
          backgroundImage: `radial-gradient(circle, rgba(255,255,255,0.15) 1px, transparent 1px)`,
          backgroundSize: '24px 24px',
        }}
      />

      {/* Auth card */}
      <div
        className={`
          relative z-10 w-[380px] bg-[#111111] border border-[#1f1f1f] rounded-sm p-8
          transition-opacity duration-500
          ${fadeOut ? 'opacity-0' : 'opacity-100'}
          ${shaking ? 'animate-shake' : ''}
        `}
      >
        {/* Wordmark */}
        <h1 className="text-white text-xl font-medium tracking-tight">Blocks.</h1>
        <p className="text-zinc-500 text-sm mb-8">Your day, structured.</p>

        {/* Form */}
        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Username */}
          <Input
            type="text"
            placeholder="Username"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            className={`
              bg-[#0d0d0d] border-zinc-800 text-white placeholder:text-zinc-600
              focus-visible:ring-cyan-500 focus-visible:ring-offset-0 focus-visible:border-transparent
              transition-colors
              ${error ? 'border-red-500/60' : ''}
            `}
            disabled={isLoading}
          />

          {/* Password */}
          <div className="relative">
            <Input
              type={showPassword ? 'text' : 'password'}
              placeholder="Password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className={`
                bg-[#0d0d0d] border-zinc-800 text-white placeholder:text-zinc-600 pr-10
                focus-visible:ring-cyan-500 focus-visible:ring-offset-0 focus-visible:border-transparent
                transition-colors
                ${error ? 'border-red-500/60' : ''}
              `}
              disabled={isLoading}
            />
            <button
              type="button"
              onClick={() => setShowPassword(!showPassword)}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-zinc-500 hover:text-zinc-400 transition-colors"
              tabIndex={-1}
            >
              {showPassword ? (
                <EyeOff className="h-4 w-4" />
              ) : (
                <Eye className="h-4 w-4" />
              )}
            </button>
          </div>

          {/* Submit button */}
          <Button
            type="submit"
            disabled={isLoading}
            className="w-full bg-cyan-500 hover:bg-cyan-400 text-black font-medium border-0 transition-colors"
          >
            {isLoading ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              'Sign in'
            )}
          </Button>
        </form>
      </div>

      {/* CSS for animations */}
      <style>{`
        @keyframes grid-pulse {
          0%, 100% { opacity: 0.3; }
          50% { opacity: 0.6; }
        }
        .animate-grid-pulse {
          animation: grid-pulse 4s ease-in-out infinite;
        }
        @keyframes shake {
          0%, 100% { transform: translateX(0); }
          20% { transform: translateX(-8px); }
          40% { transform: translateX(8px); }
          60% { transform: translateX(-6px); }
          80% { transform: translateX(6px); }
        }
        .animate-shake {
          animation: shake 0.4s ease-in-out;
        }
      `}</style>
    </div>
  )
}
