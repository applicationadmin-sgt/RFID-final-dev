'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { Eye, EyeOff, Lock, Mail, Loader2, AlertTriangle, X } from 'lucide-react'
import { apiClient } from '@/lib/api'
import { getApiEndpoint } from '@/lib/config'
import { LoginRequest } from '@/types'

interface LoginFormProps {
  onSuccess?: () => void
  showForgotButton?: boolean
}

export function LoginForm({ onSuccess, showForgotButton = true }: LoginFormProps) {
  const router = useRouter()
  const [formData, setFormData] = useState<LoginRequest>({
    login: '',
    password: '',
  })
  const [showPassword, setShowPassword] = useState(false)
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState('')
  const [showCacheWarning, setShowCacheWarning] = useState(false)
  
  // Forgot password modal state
  const [showForgotPassword, setShowForgotPassword] = useState(false)
  const [forgotEmail, setForgotEmail] = useState('')
  const [otpCode, setOtpCode] = useState('')
  const [otpStep, setOtpStep] = useState<'email' | 'otp'>('email')
  const [isSendingReset, setIsSendingReset] = useState(false)
  const [resetMessage, setResetMessage] = useState<{type: 'success'|'error', text: string} | null>(null)

  // Check for cache issue on network devices
  useEffect(() => {
    if (typeof window !== 'undefined') {
      const hostname = window.location.hostname
      const isNetworkAccess = hostname !== 'localhost' && hostname !== '127.0.0.1'
      setShowCacheWarning(isNetworkAccess)
    }
  }, [])

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target
    setFormData(prev => ({
      ...prev,
      [name]: value,
    }))
    // Clear error when user starts typing
    if (error) setError('')
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setIsLoading(true)
    setError('')

    try {
      const response = await apiClient.login(formData.login, formData.password)
      
      if (response.success) {
        // Redirect based on user role
        const user = response.user
        onSuccess?.()
        
        // Route to appropriate dashboard
        router.push('/dashboard')
      } else {
        setError(response.error || 'Login failed')
      }
    } catch (err: any) {
      setError(
        err.response?.data?.error || 
        err.message || 
        'Login failed. Please try again.'
      )
    } finally {
      setIsLoading(false)
    }
  }

  const handleSendOTP = async () => {
    if (!forgotEmail || !forgotEmail.includes('@')) {
      setResetMessage({ type: 'error', text: 'Please enter a valid email address' })
      return
    }

    setIsSendingReset(true)
    setResetMessage(null)

    try {
      const response = await fetch(`${getApiEndpoint('auth/forgot-password')}`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ email: forgotEmail }),
      })

      const data = await response.json()

      if (response.ok && data.success) {
        setResetMessage({ 
          type: 'success', 
          text: 'OTP sent to your email! Valid for 10 minutes.'
        })
        setOtpStep('otp')
        setOtpCode('')
      } else {
        setResetMessage({ 
          type: 'error', 
          text: data.error || 'Failed to send OTP. Please try again.'
        })
      }
    } catch (err: any) {
      setResetMessage({ 
        type: 'error', 
        text: 'Network error. Please check your connection and try again.'
      })
    } finally {
      setIsSendingReset(false)
    }
  }

  const handleVerifyOTP = async () => {
    if (!otpCode || otpCode.length !== 6) {
      setResetMessage({ type: 'error', text: 'Please enter a valid 6-digit OTP' })
      return
    }

    setIsSendingReset(true)
    setResetMessage(null)

    try {
      const response = await fetch(`${getApiEndpoint('auth/verify-otp-reset')}`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ email: forgotEmail, otp: otpCode }),
      })

      const data = await response.json()

      if (response.ok && data.success) {
        // Check if temporary password is returned (email failed case)
        if (data.temporaryPassword) {
          setResetMessage({ 
            type: 'success', 
            text: `${data.message} Password: ${data.temporaryPassword}`
          })
          // Don't auto-close so user can copy password
        } else {
          setResetMessage({ 
            type: 'success', 
            text: data.message || 'Password reset successful! Check your email for new password.'
          })
          setTimeout(() => {
            setShowForgotPassword(false)
            setResetMessage(null)
            setOtpStep('email')
            setForgotEmail('')
            setOtpCode('')
          }, 3000)
        }
      } else {
        setResetMessage({ 
          type: 'error', 
          text: data.error || 'Invalid OTP. Please try again.'
        })
      }
    } catch (err: any) {
      setResetMessage({ 
        type: 'error', 
        text: 'Network error. Please check your connection and try again.'
      })
    } finally {
      setIsSendingReset(false)
    }
  }

  return (
    <>
    <form onSubmit={handleSubmit} className="space-y-5">
      {/* Cache Warning for Network Users */}
      {showCacheWarning && (
        <div className="bg-amber-50/90 backdrop-blur-sm border-2 border-amber-400 text-amber-900 px-4 py-4 rounded-xl text-sm flex items-start gap-3 shadow-md">
          <AlertTriangle className="w-6 h-6 flex-shrink-0 mt-0.5 text-amber-600" />
          <div>
            <p className="font-bold mb-1">🌐 Network Access Detected</p>
            <p className="mb-2">You're accessing from <strong>{typeof window !== 'undefined' ? window.location.hostname : 'network'}</strong></p>
            
          </div>
        </div>
      )}

      {error && (
        <div className="bg-red-50/80 backdrop-blur-sm border border-red-200 text-red-700 px-4 py-3 rounded-xl text-sm flex items-start gap-2 animate-shake">
          <svg className="w-5 h-5 flex-shrink-0 mt-0.5" fill="currentColor" viewBox="0 0 20 20">
            <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clipRule="evenodd" />
          </svg>
          <span>{error}</span>
        </div>
      )}

      <div>
        <label htmlFor="login" className="block text-sm font-semibold text-[#011f4b] mb-2">
          Email Address or UID
        </label>
        <div className="relative">
          <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
            <Mail className="h-5 w-5 text-[#6497b1]" />
          </div>
          <input
            id="login"
            name="login"
            type="text"
            autoComplete="username"
            required
            value={formData.login}
            onChange={handleChange}
            className="login-input block w-full pr-4 py-3.5 bg-white/50 border border-[#b3cde0]/40 rounded-xl placeholder-[#6497b1]/50 focus:outline-none focus:ring-2 focus:ring-[#005b96] focus:border-transparent focus:bg-white transition-all duration-200 text-[#011f4b] font-medium"
            placeholder="Enter your email or UID"
          />
        </div>
      </div>

      <div>
        <label htmlFor="password" className="block text-sm font-semibold text-[#011f4b] mb-2">
          Password
        </label>
        <div className="relative">
          <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
            <Lock className="h-5 w-5 text-[#6497b1]" />
          </div>
          <input
            id="password"
            name="password"
            type={showPassword ? 'text' : 'password'}
            autoComplete="current-password"
            required
            value={formData.password}
            onChange={handleChange}
            className="login-input block w-full pr-12 py-3.5 bg-white/50 border border-[#b3cde0]/40 rounded-xl placeholder-[#6497b1]/50 focus:outline-none focus:ring-2 focus:ring-[#005b96] focus:border-transparent focus:bg-white transition-all duration-200 text-[#011f4b] font-medium"
            placeholder="Enter your password"
          />
          <button
            type="button"
            className="absolute inset-y-0 right-0 pr-4 flex items-center z-10"
            onClick={() => setShowPassword(!showPassword)}
          >
            {showPassword ? (
              <EyeOff className="h-5 w-5 text-[#6497b1] hover:text-[#005b96] transition-colors" />
            ) : (
              <Eye className="h-5 w-5 text-[#6497b1] hover:text-[#005b96] transition-colors" />
            )}
          </button>
        </div>
      </div>

      <div className="pt-2">
        <button
          type="submit"
          disabled={isLoading || !formData.login || !formData.password}
          className="w-full flex justify-center items-center py-3.5 px-4 border border-transparent rounded-xl shadow-lg text-sm font-bold text-white bg-gradient-to-r from-[#011f4b] via-[#005b96] to-[#03396c] hover:shadow-xl hover:scale-[1.02] focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-[#005b96] disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:scale-100 transition-all duration-200"
        >
          {isLoading ? (
            <>
              <Loader2 className="animate-spin -ml-1 mr-3 h-5 w-5 text-white" />
              Signing In...
            </>
          ) : (
            <>
              <span>Sign In</span>
              <svg className="ml-2 w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 7l5 5m0 0l-5 5m5-5H6" />
              </svg>
            </>
          )}
        </button>
      </div>
    </form>

    {/* Forgot Password Link */}
    {showForgotButton && (
      <div className="mt-4 text-center">
        <button 
          type="button"
          onClick={() => {
            setShowForgotPassword(true)
            setResetMessage(null)
            setForgotEmail('')
            setOtpCode('')
            setOtpStep('email')
          }}
          className="text-[#005b96] text-sm font-semibold hover:text-[#03396c] transition-colors duration-200 hover:underline"
        >
          Forgot password?
        </button>
      </div>
    )}

    {/* Forgot Password Modal */}
    {showForgotPassword && (
      <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50 p-4">
        <div className="bg-white rounded-2xl shadow-2xl max-w-md w-full p-8 relative animate-fade-in">
          <button
            onClick={() => setShowForgotPassword(false)}
            className="absolute top-4 right-4 text-gray-400 hover:text-gray-600 transition-colors"
          >
            <X className="h-6 w-6" />
          </button>
          <div className="text-center mb-6">
            <div className="mx-auto w-16 h-16 bg-[#b3cde0]/20 rounded-full flex items-center justify-center mb-4">
              {otpStep === 'email' ? (
                <Mail className="h-8 w-8 text-[#005b96]" />
              ) : (
                <Lock className="h-8 w-8 text-[#005b96]" />
              )}
            </div>
            <h2 className="text-2xl font-bold text-[#011f4b] mb-2">
              {otpStep === 'email' ? 'Forgot Password?' : 'Enter OTP'}
            </h2>
            <p className="text-sm text-gray-600">
              {otpStep === 'email' 
                ? 'Enter your email address to receive an OTP'
                : 'Enter the 6-digit code sent to your email'}
            </p>
          </div>

          {resetMessage && (
            <div className={`mb-4 p-4 rounded-lg ${resetMessage.type === 'success' ? 'bg-green-50 text-green-700 border border-green-200' : 'bg-red-50 text-red-700 border border-red-200'}`}>
              <p className="text-sm font-medium">{resetMessage.text}</p>
            </div>
          )}

          <div className="space-y-4">
            {otpStep === 'email' ? (
              <>
                <div>
                  <label htmlFor="forgot-email" className="block text-sm font-semibold text-[#011f4b] mb-2">
                    Email Address
                  </label>
                  <input
                    id="forgot-email"
                    type="email"
                    value={forgotEmail}
                    onChange={(e) => setForgotEmail(e.target.value)}
                    placeholder="your.email@example.com"
                    className="w-full px-4 py-3 bg-white/50 border border-[#b3cde0]/40 rounded-xl placeholder-[#6497b1]/50 focus:outline-none focus:ring-2 focus:ring-[#005b96] focus:border-transparent transition-all duration-200 text-[#011f4b] font-medium"
                  />
                </div>

                <button
                  onClick={handleSendOTP}
                  disabled={isSendingReset || !forgotEmail}
                  className="w-full flex justify-center items-center py-3.5 px-4 border border-transparent rounded-xl shadow-lg text-sm font-bold text-white bg-gradient-to-r from-[#011f4b] via-[#005b96] to-[#03396c] hover:shadow-xl hover:scale-[1.02] focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-[#005b96] disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:scale-100 transition-all duration-200"
                >
                  {isSendingReset ? (
                    <>
                      <Loader2 className="animate-spin -ml-1 mr-3 h-5 w-5 text-white" />
                      Sending OTP...
                    </>
                  ) : (
                    'Send OTP'
                  )}
                </button>
              </>
            ) : (
              <>
                <div>
                  <label htmlFor="otp-code" className="block text-sm font-semibold text-[#011f4b] mb-2">
                    6-Digit OTP
                  </label>
                  <input
                    id="otp-code"
                    type="text"
                    maxLength={6}
                    value={otpCode}
                    onChange={(e) => setOtpCode(e.target.value.replace(/\D/g, ''))}
                    placeholder="000000"
                    className="w-full px-4 py-3 bg-white/50 border border-[#b3cde0]/40 rounded-xl placeholder-[#6497b1]/50 focus:outline-none focus:ring-2 focus:ring-[#005b96] focus:border-transparent transition-all duration-200 text-[#011f4b] font-bold text-center text-2xl tracking-widest"
                  />
                  <p className="mt-2 text-xs text-gray-500 text-center">
                    Sent to: {forgotEmail}
                  </p>
                </div>

                <button
                  onClick={handleVerifyOTP}
                  disabled={isSendingReset || !otpCode || otpCode.length !== 6}
                  className="w-full flex justify-center items-center py-3.5 px-4 border border-transparent rounded-xl shadow-lg text-sm font-bold text-white bg-gradient-to-r from-[#011f4b] via-[#005b96] to-[#03396c] hover:shadow-xl hover:scale-[1.02] focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-[#005b96] disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:scale-100 transition-all duration-200"
                >
                  {isSendingReset ? (
                    <>
                      <Loader2 className="animate-spin -ml-1 mr-3 h-5 w-5 text-white" />
                      Verifying...
                    </>
                  ) : (
                    'Verify & Reset Password'
                  )}
                </button>

                <button
                  onClick={() => {
                    setOtpStep('email')
                    setOtpCode('')
                    setResetMessage(null)
                  }}
                  className="w-full text-sm text-[#005b96] hover:text-[#03396c] font-semibold transition-colors"
                >
                  ← Change Email
                </button>
              </>
            )}
          </div>

          <div className="mt-6 text-center">
            <button
              onClick={() => {
                setShowForgotPassword(false)
                setOtpStep('email')
                setResetMessage(null)
              }}
              className="text-sm text-[#005b96] hover:text-[#03396c] font-semibold transition-colors"
            >
              Back to Login
            </button>
          </div>
        </div>
      </div>
    )}
    </>
  )
}
