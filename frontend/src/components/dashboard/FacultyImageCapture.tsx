'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { apiClient } from '@/lib/api'

interface Faculty {
  id: string
  employeeId: string
  employee: {
    empId?: string
    firstName?: string
    lastName?: string
    userLogin?: {
      firstName: string
      middleName?: string
      lastName: string
      email: string
      phone: string
    }
    department?: { 
      departmentName: string 
    }
  }
  metadata?: {
    photoPath?: string
    photoCaptureAllowed?: boolean
  }
  designation?: string
  qualification?: string
  createdAt: string
}

interface FacultyResponse {
  success: boolean
  data: Faculty[]
}

export default function FacultyImageCapture() {
  const router = useRouter()
  const [showCapturedList, setShowCapturedList] = useState(false)
  const [faculty, setFaculty] = useState<Faculty[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [searchTerm, setSearchTerm] = useState('')
  const [currentPage, setCurrentPage] = useState(1)
  const [totalPages, setTotalPages] = useState(1)
  const [totalCount, setTotalCount] = useState(0)
  const [successMessage, setSuccessMessage] = useState<string | null>(null)

  // Fetch approved faculty with filtered pagination
  const fetchFaculty = async (page = 1, search = '', captured = false) => {
    try {
      setLoading(true)
      const response = await apiClient.get<FacultyResponse>(
        `/faculty-approvals/hr-teaching/ready-for-photo?captured=${captured}`
      )
      
      if (response.success) {
        let facultyData = response.data || []
        
        // Apply search filter if search term exists
        if (search) {
          const searchLower = search.toLowerCase()
          facultyData = facultyData.filter(f => {
            const firstNameMatch = f.employee?.firstName?.toLowerCase().includes(searchLower)
            const lastNameMatch = f.employee?.lastName?.toLowerCase().includes(searchLower)
            return (
              firstNameMatch ||
              lastNameMatch ||
              f.employee?.userLogin?.firstName?.toLowerCase().includes(searchLower) ||
              f.employee?.userLogin?.lastName?.toLowerCase().includes(searchLower) ||
              f.employee?.userLogin?.email?.toLowerCase().includes(searchLower) ||
              f.employeeId?.toLowerCase().includes(searchLower)
            )
          })
        }
        
        setFaculty(facultyData)
        setTotalCount(facultyData.length)
        // Calculate pagination (client-side for now)
        const itemsPerPage = 10
        const totalPagesCalc = Math.ceil(facultyData.length / itemsPerPage)
        setTotalPages(totalPagesCalc || 1)
        setCurrentPage(page)
      } else {
        setError('Failed to fetch faculty')
      }
    } catch (err: any) {
      console.error('Error fetching faculty:', err)
      setError(err.response?.data?.error || 'Failed to fetch faculty')
    } finally {
      setLoading(false)
    }
  }

  // Fetch faculty based on current filter when component mounts or filter changes
  useEffect(() => {
    fetchFaculty(1, searchTerm, showCapturedList)
  }, [searchTerm, showCapturedList])

  // Check for success message from URL params
  useEffect(() => {
    const urlParams = new URLSearchParams(window.location.search)
    if (urlParams.get('success') === 'true') {
      setSuccessMessage('Photo uploaded successfully!')
      // Clear the URL parameter
      window.history.replaceState({}, '', window.location.pathname)
      // Auto-clear success message after 5 seconds
      setTimeout(() => setSuccessMessage(null), 5000)
    }
  }, [])

  // Handle search
  const handleSearch = (value: string) => {
    setSearchTerm(value)
    setCurrentPage(1)
  }

  // Handle pagination
  const handlePageChange = (page: number) => {
    fetchFaculty(page, searchTerm, showCapturedList)
  }

  // Handle toggle between captured/pending
  const handleToggle = () => {
    setShowCapturedList(!showCapturedList)
    setCurrentPage(1) // Reset to page 1 when toggling
  }

  // Navigate to camera page
  const startCamera = (facultyMember: Faculty) => {
    window.location.href = `/dashboard/hr-teaching/image-capture/${facultyMember.id}`
  }

  // Resolver functions for ID and name
  const getFacultyEmployeeId = (faculty: Faculty) =>
    faculty.employee?.empId || faculty.employeeId || 'N/A'

  const getFacultyName = (faculty: Faculty) => {
    const firstName = faculty.employee?.firstName || faculty.employee?.userLogin?.firstName || ''
    const lastName = faculty.employee?.lastName || faculty.employee?.userLogin?.lastName || ''
    const fullName = `${firstName} ${lastName}`.trim()
    return fullName || 'N/A'
  }

  if (loading && faculty.length === 0) {
    return (
      <div className="flex justify-center items-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-[#005b96]"></div>
      </div>
    )
  }

  return (
    <div className="bg-gradient-to-br from-white to-gray-50 rounded-2xl shadow-xl border border-gray-100">
      {error && (
        <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-xl shadow-sm">
          <div className="flex items-center">
            <svg className="w-6 h-6 text-red-500 mr-3" fill="currentColor" viewBox="0 0 20 20">
              <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clipRule="evenodd"/>
            </svg>
            <p className="text-red-700 font-medium flex-1">{error}</p>
            <button
              onClick={() => setError(null)}
              className="ml-2 text-red-500 hover:text-red-700 text-xl font-bold transition-colors"
            >
              ×
            </button>
          </div>
        </div>
      )}

      {successMessage && (
        <div className="mb-6 p-4 bg-green-50 border border-green-200 rounded-xl shadow-sm">
          <div className="flex items-center">
            <svg className="w-6 h-6 text-green-500 mr-3" fill="currentColor" viewBox="0 0 20 20">
              <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd"/>
            </svg>
            <p className="text-green-700 font-medium flex-1">{successMessage}</p>
            <button
              onClick={() => setSuccessMessage(null)}
              className="ml-2 text-green-500 hover:text-green-700 text-xl font-bold transition-colors"
            >
              ×
            </button>
          </div>
        </div>
      )}

      {/* Search */}
      <div className="p-8 bg-gradient-to-r from-[#b3cde0]/30 to-[#6497b1]/20 border-b border-[#b3cde0]/30">
        <div className="max-w-4xl mx-auto">
          <div className="flex flex-col sm:flex-row gap-4">
            <div className="flex-1 relative flex items-center">
              <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                <svg className="w-5 h-5 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"/>
                </svg>
              </div>
              <input
                type="text"
                placeholder="Search by name, employee ID, or email..."
                value={searchTerm}
                onChange={(e) => handleSearch(e.target.value)}
                className="w-full pl-12 pr-4 py-3 border border-[#b3cde0]/50 rounded-xl focus:ring-2 focus:ring-[#005b96] focus:border-[#005b96] bg-white shadow-sm text-[#011f4b] placeholder-[#6497b1]"
              />
              <button
                type="button"
                className="ml-4 px-5 py-3 bg-gradient-to-r from-[#005b96] to-[#6497b1] hover:from-[#011f4b] hover:to-[#03396c] text-white rounded-xl font-semibold shadow-sm transition-all flex items-center gap-2"
                onClick={handleToggle}
              >
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z"/>
                </svg>
                {showCapturedList ? 'Show Pending' : 'Show Captured'} ({totalCount})
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Faculty List */}
      <div className="p-6">
        {faculty.length === 0 ? (
          <div className="text-center py-16">
            <div className="w-24 h-24 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4">
              <svg className="w-12 h-12 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 20h5v-2a3 3 0 00-5.856-1.487M15 10a3 3 0 11-6 0 3 3 0 016 0z"/>
              </svg>
            </div>
            <h3 className="text-xl font-semibold text-gray-900 mb-2">No Faculty Found</h3>
            <p className="text-gray-500">{showCapturedList ? 'No faculty have captured photos yet.' : 'No faculty pending photo capture.'}</p>
          </div>
        ) : (
          <>
            <div className="grid gap-6">
              {faculty.map((f) => (
                <div
                  key={f.id}
                  className="bg-white border border-gray-200 rounded-2xl p-6 hover:border-blue-300 hover:shadow-lg transition-all duration-300 transform hover:-translate-y-1"
                >
                  <div className="flex items-center justify-between">
                    <div className="flex-1">
                      <div className="flex items-center gap-6">
                        {/* Faculty Info */}
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-3 mb-2">
                            <h3 className="font-bold text-xl text-gray-900 truncate">
                              {getFacultyName(f)}
                            </h3>
                            {f.metadata?.photoPath && (
                              <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-semibold bg-green-100 text-green-800 border border-green-200 gap-1">
                                <svg className="w-3 h-3" fill="currentColor" viewBox="0 0 20 20">
                                  <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd"/>
                                </svg>
                                Photo Captured
                              </span>
                            )}
                          </div>
                          <div className="space-y-1">
                            <p className="text-sm font-medium text-blue-600 flex items-center gap-2">
                              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"/>
                              </svg>
                              Employee ID: {getFacultyEmployeeId(f)}
                            </p>
                            <p className="text-sm text-gray-600 flex items-center gap-2">
                              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z"/>
                              </svg>
                              {f.employee?.userLogin?.email}
                            </p>
                            <p className="text-sm text-gray-600 flex items-center gap-2">
                              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z"/>
                              </svg>
                              {f.employee?.userLogin?.phone}
                            </p>
                            {f.employee?.department && (
                              <p className="text-sm text-purple-600 font-medium flex items-center gap-2">
                                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4"/>
                                </svg>
                                {f.employee.department.departmentName}
                              </p>
                            )}
                            {f.designation && (
                              <p className="text-sm text-gray-600 flex items-center gap-2">
                                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 13.255A23.931 23.931 0 0112 15c-3.183 0-6.22-.62-9-1.745M16 6V4a2 2 0 00-2-2h-4a2 2 0 00-2 2v2m4 6h.01M5 20h14a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z"/>
                                </svg>
                                {f.designation}
                              </p>
                            )}
                            {f.qualification && (
                              <p className="text-sm text-gray-600 flex items-center gap-2">
                                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 14l9-5-9-5-9 5 9 5z"/>
                                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 14l6.16-3.422a12.083 12.083 0 01.665 6.479A11.952 11.952 0 0012 20.055a11.952 11.952 0 00-6.824-2.998 12.078 12.078 0 01.665-6.479L12 14z"/>
                                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 14l9-5-9-5-9 5 9 5zm0 0l6.16-3.422a12.083 12.083 0 01.665 6.479A11.952 11.952 0 0012 20.055a11.952 11.952 0 00-6.824-2.998 12.078 12.078 0 01.665-6.479L12 14zm-4 6v-7.5l4-2.222"/>
                                </svg>
                                {f.qualification}
                              </p>
                            )}
                          </div>
                        </div>
                      </div>
                    </div>
                    {/* Show Capture Photo button if photo is not captured */}
                    {!f.metadata?.photoPath && (
                      <div className="ml-6 flex gap-3">
                        <button
                          onClick={() => startCamera(f)}
                          className="px-6 py-3 rounded-xl text-sm font-semibold bg-gradient-to-r from-[#005b96] to-[#6497b1] hover:from-[#011f4b] hover:to-[#03396c] text-white shadow-lg transition-all duration-300 transform hover:scale-105 flex items-center gap-2"
                        >
                          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 9a2 2 0 012-2h.93a2 2 0 001.664-.89l.812-1.22A2 2 0 0110.07 4h3.86a2 2 0 011.664.89l.812 1.22A2 2 0 0018.07 7H19a2 2 0 012 2v9a2 2 0 01-2 2H5a2 2 0 01-2-2V9z"/>
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 13a3 3 0 11-6 0 3 3 0 016 0z"/>
                          </svg>
                          Capture Photo
                        </button>
                        <button
                          onClick={() => router.push(`/dashboard/hr-teaching/image-capture/${f.id}?mode=upload`)}
                          className="px-6 py-3 rounded-xl text-sm font-semibold bg-gradient-to-r from-purple-600 to-purple-700 hover:from-purple-700 hover:to-purple-800 text-white shadow-lg transition-all duration-300 transform hover:scale-105 flex items-center gap-2"
                        >
                          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12"/>
                          </svg>
                          Upload Photo
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>

            {/* Pagination */}
            {totalPages > 1 && (
              <div className="mt-8 flex justify-center">
                <div className="flex gap-3">
                  <button
                    onClick={() => handlePageChange(currentPage - 1)}
                    disabled={currentPage === 1}
                    className="px-4 py-2 border border-[#b3cde0]/50 rounded-xl disabled:opacity-50 disabled:cursor-not-allowed hover:bg-[#b3cde0]/20 hover:border-[#6497b1] transition-colors font-medium flex items-center gap-2"
                  >
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7"/>
                    </svg>
                    Previous
                  </button>
                  
                  {Array.from({ length: totalPages }, (_, i) => i + 1).map((page) => (
                    <button
                      key={page}
                      onClick={() => handlePageChange(page)}
                      className={`px-4 py-2 border rounded-xl font-medium transition-all duration-200 ${
                        currentPage === page
                          ? 'bg-gradient-to-r from-[#005b96] to-[#6497b1] text-white border-[#005b96] shadow-lg'
                          : 'border-[#b3cde0]/50 hover:bg-[#b3cde0]/20 hover:border-[#6497b1]'
                      }`}
                    >
                      {page}
                    </button>
                  ))}
                  
                  <button
                    onClick={() => handlePageChange(currentPage + 1)}
                    disabled={currentPage === totalPages}
                    className="px-4 py-2 border border-[#b3cde0]/50 rounded-xl disabled:opacity-50 disabled:cursor-not-allowed hover:bg-[#b3cde0]/20 hover:border-[#6497b1] transition-colors font-medium flex items-center gap-2"
                  >
                    Next
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7"/>
                    </svg>
                  </button>
                </div>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  )
}
