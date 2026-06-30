'use client'

import { useEffect, useState } from 'react'
import { useParams } from 'next/navigation'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card'
import { getApiEndpoint, getBackendUrl } from '@/lib/config'
import { User, Phone, Mail, BookOpen, Building, GraduationCap, Briefcase } from 'lucide-react'

interface PublicProfile {
  type: 'student' | 'faculty' | 'staff' | 'employee'
  name: string
  registrationNo?: string
  empId?: string
  phone?: string
  email?: string
  address?: string
  photo?: string
  bloodGroup?: string
  faculty?: string
  department?: string
  program?: string
  designation?: string
}

export default function PublicProfilePage() {
  const params = useParams()
  const uid = params?.uid as string
  const [profile, setProfile] = useState<PublicProfile | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const maskInfo = (value: string | undefined | null): string => {
    if (!value) return ''
    const s = String(value)
    const n = s.length
    if (n <= 2) return s
    const parts: string[] = []
    let i = 0
    while (i < n - 2) {
      parts.push(s[i]); i++
      if (i < n - 2) { parts.push('*'); i++ }
    }
    if (parts.length > 0 && parts[parts.length - 1] !== '*') parts.push('*')
    parts.push(s[n - 2]); parts.push(s[n - 1])
    return parts.join('')
  }

  const maskEmail = (value: string | undefined | null): string => {
    if (!value) return ''
    const email = String(value)
    const atIndex = email.indexOf('@')
    if (atIndex <= 0) return maskInfo(email)

    const localPart = email.slice(0, atIndex)
    const domainPart = email.slice(atIndex)
    return `${maskInfo(localPart)}${domainPart}`
  }

  const getProfilePhotoUrl = (photo: string | undefined): string | null => {
    if (!photo) return null

    // Keep absolute URLs as-is; normalize relative paths to backend static URL.
    if (/^https?:\/\//i.test(photo)) return photo

    const normalizedPath = photo.replace(/^\/+/, '')
    return `${getBackendUrl()}/${normalizedPath}`
  }

  useEffect(() => {
    if (!uid) return

    const fetchProfile = async () => {
      try {
        const response = await fetch(`${getApiEndpoint(`public/profile/${uid}`)}`)
        const result = await response.json()

        if (result.success) {
          setProfile(result.data)
        } else {
          setError(result.error || 'Profile not found')
        }
      } catch (err) {
        console.error('Error fetching profile:', err)
        setError('Failed to load profile')
      } finally {
        setLoading(false)
      }
    }

    fetchProfile()
  }, [uid])

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto"></div>
          <p className="mt-4 text-gray-600">Loading profile...</p>
        </div>
      </div>
    )
  }

  if (error || !profile) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 flex items-center justify-center p-4">
        <Card className="w-full max-w-md">
          <CardContent className="pt-6">
            <div className="text-center">
              <div className="w-16 h-16 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-4">
                <User className="w-8 h-8 text-red-600" />
              </div>
              <h2 className="text-xl font-semibold text-gray-900 mb-2">Profile Not Found</h2>
              <p className="text-gray-600">{error || 'The requested profile could not be found.'}</p>
            </div>
          </CardContent>
        </Card>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-3xl mx-auto">
        <Card className="overflow-hidden">
          <div className="bg-gradient-to-r from-blue-600 to-indigo-600 h-32"></div>
          
          <CardContent className="relative px-6 pb-6">
            {/* Profile Photo */}
            <div className="flex justify-center -mt-16 mb-4">
              <div className="w-32 h-32 rounded-full border-4 border-white bg-white shadow-lg overflow-hidden">
                {profile.photo ? (
                  <img
                    src={getProfilePhotoUrl(profile.photo) || undefined}
                    alt={profile.name}
                    className="w-full h-full object-cover"
                    onError={(e) => {
                      const target = e.target as HTMLImageElement
                      target.style.display = 'none'
                      target.nextElementSibling?.classList.remove('hidden')
                    }}
                  />
                ) : null}
                <div className={`w-full h-full flex items-center justify-center bg-gradient-to-br from-blue-500 to-indigo-600 ${profile.photo ? 'hidden' : ''}`}>
                  <User className="w-16 h-16 text-white" />
                </div>
              </div>
            </div>

            {/* Name and ID */}
            <div className="text-center mb-6">
              <h1 className="text-3xl font-bold text-gray-900 mb-2">{profile.name}</h1>
              <div className="flex items-center justify-center gap-2 text-gray-600">
                <span className="px-3 py-1 bg-blue-100 text-blue-800 rounded-full text-sm font-medium capitalize">
                  {profile.type}
                </span>
                {profile.registrationNo && (
                  <span className="text-sm font-medium">Reg. No: {maskInfo(profile.registrationNo)}</span>
                )}
                {profile.empId && (
                  <span className="text-sm font-medium">Emp ID: {maskInfo(profile.empId)}</span>
                )}
              </div>
            </div>

            {/* Details Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-8">
              {/* Contact Information */}
              {profile.phone && (
                <div className="flex items-start gap-3 p-4 bg-gray-50 rounded-lg">
                  <div className="w-10 h-10 bg-blue-100 rounded-full flex items-center justify-center flex-shrink-0">
                    <Phone className="w-5 h-5 text-blue-600" />
                  </div>
                  <div>
                    <p className="text-sm font-medium text-gray-500">Phone</p>
                    <p className="text-gray-900 font-medium">{maskInfo(profile.phone)}</p>
                  </div>
                </div>
              )}

              {profile.email && (
                <div className="flex items-start gap-3 p-4 bg-gray-50 rounded-lg">
                  <div className="w-10 h-10 bg-green-100 rounded-full flex items-center justify-center flex-shrink-0">
                    <Mail className="w-5 h-5 text-green-600" />
                  </div>
                  <div>
                    <p className="text-sm font-medium text-gray-500">Email</p>
                    <p className="text-gray-900 font-medium break-all">{maskEmail(profile.email)}</p>
                  </div>
                </div>
              )}

              {profile.bloodGroup && (
                <div className="flex items-start gap-3 p-4 bg-gray-50 rounded-lg">
                  <div className="w-10 h-10 bg-red-100 rounded-full flex items-center justify-center flex-shrink-0">
                    <span className="text-red-600 text-lg">🩸</span>
                  </div>
                  <div>
                    <p className="text-sm font-medium text-gray-500">Blood Group</p>
                    <p className="text-gray-900 font-medium">{profile.bloodGroup}</p>
                  </div>
                </div>
              )}

              {/* Student Information */}
              {profile.type === 'student' && (
                <>
                  {profile.faculty && (
                    <div className="flex items-start gap-3 p-4 bg-gray-50 rounded-lg">
                      <div className="w-10 h-10 bg-purple-100 rounded-full flex items-center justify-center flex-shrink-0">
                        <GraduationCap className="w-5 h-5 text-purple-600" />
                      </div>
                      <div>
                        <p className="text-sm font-medium text-gray-500">Faculty</p>
                        <p className="text-gray-900 font-medium">{profile.faculty}</p>
                      </div>
                    </div>
                  )}

                  {profile.department && (
                    <div className="flex items-start gap-3 p-4 bg-gray-50 rounded-lg">
                      <div className="w-10 h-10 bg-orange-100 rounded-full flex items-center justify-center flex-shrink-0">
                        <Building className="w-5 h-5 text-orange-600" />
                      </div>
                      <div>
                        <p className="text-sm font-medium text-gray-500">Department</p>
                        <p className="text-gray-900 font-medium">{profile.department}</p>
                      </div>
                    </div>
                  )}

                  {profile.program && (
                    <div className="flex items-start gap-3 p-4 bg-gray-50 rounded-lg md:col-span-2">
                      <div className="w-10 h-10 bg-indigo-100 rounded-full flex items-center justify-center flex-shrink-0">
                        <BookOpen className="w-5 h-5 text-indigo-600" />
                      </div>
                      <div>
                        <p className="text-sm font-medium text-gray-500">Program</p>
                        <p className="text-gray-900 font-medium">{profile.program}</p>
                      </div>
                    </div>
                  )}
                </>
              )}

              {/* Employee Information */}
              {(profile.type === 'faculty' || profile.type === 'staff' || profile.type === 'employee') && (
                <>
                  {profile.designation && (
                    <div className="flex items-start gap-3 p-4 bg-gray-50 rounded-lg">
                      <div className="w-10 h-10 bg-indigo-100 rounded-full flex items-center justify-center flex-shrink-0">
                        <Briefcase className="w-5 h-5 text-indigo-600" />
                      </div>
                      <div>
                        <p className="text-sm font-medium text-gray-500">Designation</p>
                        <p className="text-gray-900 font-medium">{profile.designation}</p>
                      </div>
                    </div>
                  )}

                  {profile.department && (
                    <div className="flex items-start gap-3 p-4 bg-gray-50 rounded-lg">
                      <div className="w-10 h-10 bg-orange-100 rounded-full flex items-center justify-center flex-shrink-0">
                        <Building className="w-5 h-5 text-orange-600" />
                      </div>
                      <div>
                        <p className="text-sm font-medium text-gray-500">Department</p>
                        <p className="text-gray-900 font-medium">{profile.department}</p>
                      </div>
                    </div>
                  )}
                </>
              )}

              
            </div>
            

            {/* Footer */}
            <div className="mt-8 pt-6 border-t border-gray-200 text-center text-sm text-gray-500">
              <p>SGT University - ID Card Verification</p>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
