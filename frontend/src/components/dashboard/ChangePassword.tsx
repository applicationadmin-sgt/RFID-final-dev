'use client'

import React, { useState } from 'react'
import { useRouter } from 'next/navigation'
import { apiClient } from '@/lib/api'

export default function ChangePassword() {
  const router = useRouter()
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [showPasswords, setShowPasswords] = useState({
    current: false,
    new: false,
    confirm: false
  })
  const [formData, setFormData] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: ''
  })

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    setSuccess('')

    // Validation
    if (formData.newPassword !== formData.confirmPassword) {
      setError('New password and confirm password do not match')
      return
    }

    if (formData.newPassword.length < 6) {
      setError('New password must be at least 6 characters long')
      return
    }

    if (formData.currentPassword === formData.newPassword) {
      setError('New password must be different from current password')
      return
    }

    setIsLoading(true)

    try {
      const res = await apiClient.request({
        url: '/auth/change-password',
        method: 'put',
        data: {
          currentPassword: formData.currentPassword,
          newPassword: formData.newPassword
        }
      })

      if (res && res.success) {
        setSuccess('Password changed successfully! Redirecting to login...')
        setFormData({
          currentPassword: '',
          newPassword: '',
          confirmPassword: ''
        })
        
        // Clear localStorage and redirect to login after 2 seconds
        setTimeout(() => {
          localStorage.clear()
          router.push('/')
        }, 2000)
      } else {
        setError(res.error || 'Failed to change password')
      }
    } catch (err: any) {
      console.error('Error changing password:', err)
      setError(err.message || 'Failed to change password')
    } finally {
      setIsLoading(false)
    }
  }

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value
    })
  }

  const togglePasswordVisibility = (field: 'current' | 'new' | 'confirm') => {
    setShowPasswords({
      ...showPasswords,
      [field]: !showPasswords[field]
    })
  }

  return (
    <div className="max-w-2xl mx-auto">
      <div className="bg-white/90 backdrop-blur-sm rounded-3xl shadow-2xl border border-[#b3cde0]/30 overflow-hidden">
        {/* Header */}
        <div className="bg-gradient-to-r from-[#011f4b] to-[#03396c] px-8 py-6">
          <div className="flex items-center gap-3">
            <div className="w-2 h-12 bg-gradient-to-b from-[#6497b1] to-[#b3cde0] rounded-full"></div>
            <div>
              <h1 className="text-3xl font-bold text-white">Change Password</h1>
              <p className="text-[#b3cde0] font-medium">Update your account password</p>
            </div>
          </div>
        </div>

        {/* Form */}
        <div className="px-8 py-8">
          {error && (
            <div className="mb-6 bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-xl flex items-center gap-2">
              <span className="text-xl">⚠️</span>
              <span>{error}</span>
            </div>
          )}

          {success && (
            <div className="mb-6 bg-green-50 border border-green-200 text-green-700 px-4 py-3 rounded-xl flex items-center gap-2">
              <span className="text-xl">✅</span>
              <span>{success}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-6">
            {/* Current Password */}
            <div>
              <label className="block text-sm font-semibold text-[#011f4b] mb-2">
                Current Password
              </label>
              <div className="relative">
                <input
                  type={showPasswords.current ? 'text' : 'password'}
                  name="currentPassword"
                  value={formData.currentPassword}
                  onChange={handleChange}
                  className="w-full px-4 py-3 pr-12 border border-[#b3cde0] rounded-xl focus:outline-none focus:ring-2 focus:ring-[#6497b1] focus:border-transparent transition-all"
                  required
                />
                <button
                  type="button"
                  onClick={() => togglePasswordVisibility('current')}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-500 hover:text-gray-700"
                >
                  {showPasswords.current ? '👁️' : '👁️‍🗨️'}
                </button>
              </div>
            </div>

            {/* New Password */}
            <div>
              <label className="block text-sm font-semibold text-[#011f4b] mb-2">
                New Password
              </label>
              <div className="relative">
                <input
                  type={showPasswords.new ? 'text' : 'password'}
                  name="newPassword"
                  value={formData.newPassword}
                  onChange={handleChange}
                  className="w-full px-4 py-3 pr-12 border border-[#b3cde0] rounded-xl focus:outline-none focus:ring-2 focus:ring-[#6497b1] focus:border-transparent transition-all"
                  required
                  minLength={6}
                />
                <button
                  type="button"
                  onClick={() => togglePasswordVisibility('new')}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-500 hover:text-gray-700"
                >
                  {showPasswords.new ? '👁️' : '👁️‍🗨️'}
                </button>
              </div>
              <p className="mt-1 text-xs text-gray-500">
                Password must be at least 6 characters long
              </p>
            </div>

            {/* Confirm Password */}
            <div>
              <label className="block text-sm font-semibold text-[#011f4b] mb-2">
                Confirm New Password
              </label>
              <div className="relative">
                <input
                  type={showPasswords.confirm ? 'text' : 'password'}
                  name="confirmPassword"
                  value={formData.confirmPassword}
                  onChange={handleChange}
                  className="w-full px-4 py-3 pr-12 border border-[#b3cde0] rounded-xl focus:outline-none focus:ring-2 focus:ring-[#6497b1] focus:border-transparent transition-all"
                  required
                  minLength={6}
                />
                <button
                  type="button"
                  onClick={() => togglePasswordVisibility('confirm')}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-500 hover:text-gray-700"
                >
                  {showPasswords.confirm ? '👁️' : '👁️‍🗨️'}
                </button>
              </div>
            </div>

            {/* Password strength indicator */}
            {formData.newPassword && (
              <div className="bg-[#f8fafc] p-4 rounded-xl border border-[#b3cde0]/20">
                <p className="text-sm font-semibold text-[#011f4b] mb-2">Password Strength:</p>
                <div className="space-y-1">
                  <div className={`flex items-center gap-2 text-xs ${formData.newPassword.length >= 6 ? 'text-green-600' : 'text-gray-400'}`}>
                    <span>{formData.newPassword.length >= 6 ? '✓' : '○'}</span>
                    <span>At least 6 characters</span>
                  </div>
                  <div className={`flex items-center gap-2 text-xs ${/[A-Z]/.test(formData.newPassword) ? 'text-green-600' : 'text-gray-400'}`}>
                    <span>{/[A-Z]/.test(formData.newPassword) ? '✓' : '○'}</span>
                    <span>Contains uppercase letter</span>
                  </div>
                  <div className={`flex items-center gap-2 text-xs ${/[a-z]/.test(formData.newPassword) ? 'text-green-600' : 'text-gray-400'}`}>
                    <span>{/[a-z]/.test(formData.newPassword) ? '✓' : '○'}</span>
                    <span>Contains lowercase letter</span>
                  </div>
                  <div className={`flex items-center gap-2 text-xs ${/[0-9]/.test(formData.newPassword) ? 'text-green-600' : 'text-gray-400'}`}>
                    <span>{/[0-9]/.test(formData.newPassword) ? '✓' : '○'}</span>
                    <span>Contains number</span>
                  </div>
                </div>
              </div>
            )}

            <div className="flex gap-4 pt-4">
              <button
                type="submit"
                disabled={isLoading}
                className="flex-1 bg-gradient-to-r from-[#005b96] to-[#6497b1] hover:from-[#6497b1] hover:to-[#b3cde0] text-white font-semibold py-3 px-6 rounded-xl transition-all duration-200 transform hover:scale-105 shadow-lg disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {isLoading ? 'Changing Password...' : 'Change Password'}
              </button>
              <button
                type="button"
                onClick={() => router.back()}
                className="px-6 py-3 border border-[#b3cde0] text-[#03396c] font-semibold rounded-xl hover:bg-[#f8fafc] transition-all"
              >
                Cancel
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  )
}
