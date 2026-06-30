'use client'

import React, { useState, useEffect } from 'react'
import { apiClient } from '@/lib/api'

interface UserProfile {
  uid: string
  firstName: string
  lastName: string
  email: string
  phone: string
  role: string
  displayName?: string
  profilePhoto?: string
  avatar?: string
}

const AVATARS = [
  { id: 'avatar1', emoji: '👨‍💼', label: 'Professional' },
  { id: 'avatar2', emoji: '👩‍🎓', label: 'Student' },
  { id: 'avatar3', emoji: '👨‍🏫', label: 'Teacher' },
  { id: 'avatar4', emoji: '👩‍💻', label: 'Tech' },
  { id: 'avatar5', emoji: '🧑‍🔬', label: 'Scientist' },
  { id: 'avatar6', emoji: '👨‍⚕️', label: 'Doctor' },
  { id: 'avatar7', emoji: '👩‍🎨', label: 'Artist' },
  { id: 'avatar8', emoji: '👨‍🍳', label: 'Chef' },
  { id: 'avatar9', emoji: '👩‍✈️', label: 'Pilot' },
  { id: 'avatar10', emoji: '🧑‍⚖️', label: 'Judge' }
]

export default function ProfileSettings() {
  const [profile, setProfile] = useState<UserProfile | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [isSaving, setIsSaving] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [selectedAvatar, setSelectedAvatar] = useState('')
  const [showAvatarPicker, setShowAvatarPicker] = useState(false)

  useEffect(() => {
    loadProfile()
  }, [])

  const loadProfile = async () => {
    setIsLoading(true)
    setError('')
    
    try {
      // Fetch from API
      const response = await apiClient.getProfile()
      
      if (response.success && response.user) {
        const userData = response.user
        
        // Extract user information - handle both employee and student
        let userProfile: UserProfile = {
          uid: userData.uid || '',
          firstName: '',
          lastName: '',
          email: userData.email || '',
          phone: '',
          role: userData.role || '',
          displayName: '',
          profilePhoto: '',
          avatar: userData.avatar || 'avatar1'
        }

        // Check if user has employee details (faculty/staff)
        if (userData.employeeDetails) {
          userProfile.firstName = userData.employeeDetails.firstName || ''
          userProfile.lastName = userData.employeeDetails.lastName || ''
          userProfile.phone = userData.employeeDetails.phone || userData.employeeDetails.phoneNumber || ''
          userProfile.email = userData.employeeDetails.email || userData.email || ''
          userProfile.displayName = `${userData.employeeDetails.firstName || ''} ${userData.employeeDetails.lastName || ''}`.trim()
          userProfile.profilePhoto = userData.employeeDetails.profilePhoto || ''
        } else if (userData.studentDetails) {
          // For students, use studentDetails from the API response
          userProfile.firstName = userData.studentDetails.firstName || ''
          userProfile.lastName = userData.studentDetails.lastName || ''
          userProfile.phone = userData.studentDetails.phone || userData.studentDetails.phoneNumber || userData.studentDetails.mobileNumber || ''
          userProfile.email = userData.studentDetails.email || userData.email || ''
          userProfile.displayName = `${userData.studentDetails.firstName || ''} ${userData.studentDetails.lastName || ''}`.trim()
          userProfile.profilePhoto = userData.studentDetails.profilePhoto || userData.studentDetails.photo || ''
        } else {
          // Fallback - use basic user data
          userProfile.email = userData.email || ''
          userProfile.displayName = userData.name || ''
        }
        
        setProfile(userProfile)
        setSelectedAvatar(userProfile.avatar || 'avatar1')
        
        // Update localStorage with fresh data
        localStorage.setItem('user', JSON.stringify(userProfile))
      } else {
        // Fallback to localStorage if API fails
        const localData = localStorage.getItem('user')
        if (localData) {
          const user = JSON.parse(localData)
          setProfile(user)
          setSelectedAvatar(user.avatar || 'avatar1')
        } else {
          setError('Failed to load profile data')
        }
      }
    } catch (err: any) {
      console.error('Error loading profile:', err)
      
      // Fallback to localStorage
      const localData = localStorage.getItem('user')
      if (localData) {
        try {
          const user = JSON.parse(localData)
          setProfile(user)
          setSelectedAvatar(user.avatar || 'avatar1')
        } catch (parseErr) {
          setError('Failed to load profile data')
        }
      } else {
        setError('Failed to load profile data')
      }
    } finally {
      setIsLoading(false)
    }
  }

  const handleAvatarChange = async (avatarId: string) => {
    setSelectedAvatar(avatarId)
    setShowAvatarPicker(false)
    setSuccess('Avatar updated successfully!')
    
    // Update localStorage immediately without API call
    const userData = localStorage.getItem('user')
    if (userData) {
      try {
        const user = JSON.parse(userData)
        const updatedUser = { ...user, avatar: avatarId }
        localStorage.setItem('user', JSON.stringify(updatedUser))
        setProfile(updatedUser)
        
        // Reload page to update avatar everywhere
        setTimeout(() => {
          window.location.reload()
        }, 500)
      } catch (err) {
        console.error('Error updating avatar in localStorage:', err)
        setError('Failed to update avatar')
      }
    }
  }

  const getAvatarEmoji = (avatarId: string) => {
    const avatar = AVATARS.find(a => a.id === avatarId)
    return avatar?.emoji || AVATARS[0].emoji
  }

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-primary-500"></div>
      </div>
    )
  }

  return (
    <div className="max-w-4xl mx-auto">
      <div className="bg-white/90 backdrop-blur-sm rounded-3xl shadow-2xl border border-[#b3cde0]/30 overflow-hidden">
        {/* Header */}
        <div className="bg-gradient-to-r from-[#011f4b] to-[#03396c] px-8 py-6">
          <div className="flex items-center gap-3">
            <div className="w-2 h-12 bg-gradient-to-b from-[#6497b1] to-[#b3cde0] rounded-full"></div>
            <div>
              <h1 className="text-3xl font-bold text-white">Profile Settings</h1>
              <p className="text-[#b3cde0] font-medium">Manage your personal information</p>
            </div>
          </div>
        </div>

        {/* Profile Info Display */}
        {profile && (
          <div className="px-8 py-6 bg-gradient-to-r from-[#f8fafc] to-[#f1f5f9] border-b border-[#b3cde0]/20">
            <div className="flex items-center gap-6">
              <div className="relative">
                <div 
                  className="w-20 h-20 bg-gradient-to-r from-[#6497b1] to-[#b3cde0] rounded-full flex items-center justify-center shadow-lg cursor-pointer hover:scale-105 transition-transform"
                  onClick={() => setShowAvatarPicker(!showAvatarPicker)}
                >
                  {profile.profilePhoto ? (
                    <img
                      src={profile.profilePhoto}
                      alt={profile.displayName || profile.firstName}
                      className="w-20 h-20 rounded-full object-cover"
                    />
                  ) : (
                    <span className="text-5xl">
                      {getAvatarEmoji(selectedAvatar)}
                    </span>
                  )}
                </div>
                <button
                  onClick={() => setShowAvatarPicker(!showAvatarPicker)}
                  className="absolute bottom-0 right-0 w-7 h-7 bg-white rounded-full shadow-lg flex items-center justify-center border-2 border-[#6497b1] hover:bg-[#f8fafc] transition-colors"
                >
                  <span className="text-xs">✏️</span>
                </button>
                
                {/* Avatar Picker Dropdown */}
                {showAvatarPicker && (
                  <div className="absolute top-full left-0 mt-2 bg-white rounded-2xl shadow-2xl border border-[#b3cde0]/30 p-4 z-50 w-64">
                    <h3 className="text-sm font-bold text-[#011f4b] mb-3">Choose Avatar</h3>
                    <div className="grid grid-cols-5 gap-3">
                      {AVATARS.map((avatar) => (
                        <button
                          key={avatar.id}
                          onClick={() => handleAvatarChange(avatar.id)}
                          className={`w-12 h-12 rounded-full flex items-center justify-center text-2xl transition-all hover:scale-110 ${
                            selectedAvatar === avatar.id
                              ? 'bg-gradient-to-r from-[#6497b1] to-[#b3cde0] shadow-lg ring-4 ring-[#b3cde0]/50'
                              : 'bg-gray-100 hover:bg-gray-200'
                          }`}
                          title={avatar.label}
                        >
                          {avatar.emoji}
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>
              <div>
                <h2 className="text-xl font-bold text-[#011f4b]">
                  {profile.displayName || `${profile.firstName} ${profile.lastName}`}
                </h2>
                <p className="text-[#03396c] font-medium">UID: {profile.uid}</p>
                <p className="text-sm text-[#6497b1] font-semibold capitalize">{profile.role.replace('_', ' ')}</p>
              </div>
            </div>
          </div>
        )}

        {/* Profile Information (Read-only) */}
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

          {profile && (
            <div className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="bg-gradient-to-r from-[#f8fafc] to-[#f1f5f9] p-4 rounded-xl border border-[#b3cde0]/20">
                  <label className="block text-xs font-semibold text-[#6497b1] mb-1">
                    First Name
                  </label>
                  <p className="text-base font-medium text-[#011f4b]">{profile.firstName || 'N/A'}</p>
                </div>

                <div className="bg-gradient-to-r from-[#f8fafc] to-[#f1f5f9] p-4 rounded-xl border border-[#b3cde0]/20">
                  <label className="block text-xs font-semibold text-[#6497b1] mb-1">
                    Last Name
                  </label>
                  <p className="text-base font-medium text-[#011f4b]">{profile.lastName || 'N/A'}</p>
                </div>
              </div>

              <div className="bg-gradient-to-r from-[#f8fafc] to-[#f1f5f9] p-4 rounded-xl border border-[#b3cde0]/20">
                <label className="block text-xs font-semibold text-[#6497b1] mb-1">
                  Display Name
                </label>
                <p className="text-base font-medium text-[#011f4b]">{profile.displayName || 'N/A'}</p>
              </div>

              <div className="bg-gradient-to-r from-[#f8fafc] to-[#f1f5f9] p-4 rounded-xl border border-[#b3cde0]/20">
                <label className="block text-xs font-semibold text-[#6497b1] mb-1">
                  Email
                </label>
                <p className="text-base font-medium text-[#011f4b]">{profile.email || 'N/A'}</p>
              </div>

              <div className="bg-gradient-to-r from-[#f8fafc] to-[#f1f5f9] p-4 rounded-xl border border-[#b3cde0]/20">
                <label className="block text-xs font-semibold text-[#6497b1] mb-1">
                  Phone Number
                </label>
                <p className="text-base font-medium text-[#011f4b]">{profile.phone || 'N/A'}</p>
              </div>

              <div className="bg-gradient-to-r from-[#f8fafc] to-[#f1f5f9] p-4 rounded-xl border border-[#b3cde0]/20">
                <label className="block text-xs font-semibold text-[#6497b1] mb-1">
                  Role
                </label>
                <p className="text-base font-medium text-[#011f4b] capitalize">{profile.role.replace('_', ' ')}</p>
              </div>

              <div className="bg-gradient-to-r from-[#f8fafc] to-[#f1f5f9] p-4 rounded-xl border border-[#b3cde0]/20">
                <label className="block text-xs font-semibold text-[#6497b1] mb-1">
                  User ID
                </label>
                <p className="text-base font-medium text-[#011f4b]">{profile.uid}</p>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
