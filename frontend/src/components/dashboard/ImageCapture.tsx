'use client'


import { useState, useEffect } from 'react'
import { apiClient } from '@/lib/api'

interface Student {
  id: string
  firstName: string
  middleName?: string
  lastName?: string
  registrationNo: string
  email: string
  phone: string
  photoPath?: string
  program?: {
    id: string
    name: string
    department: {
      id: string
      name: string
      faculty: {
        id: string
        name: string
      }
    }
  }
  createdAt: string
}

interface StudentsResponse {
  students: Student[]
  pagination: {
    total: number
    page: number
    limit: number
    totalPages: number
  }
}

export default function ImageCapture() {
  const [showCapturedList, setShowCapturedList] = useState(false)
  const [students, setStudents] = useState<Student[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [searchTerm, setSearchTerm] = useState('')
  const [currentPage, setCurrentPage] = useState(1)
  const [totalPages, setTotalPages] = useState(1)
  const [totalCount, setTotalCount] = useState(0)
  const [successMessage, setSuccessMessage] = useState<string | null>(null)

  // Fetch approved students with filtered pagination
  const fetchStudents = async (page = 1, search = '', captured = false) => {
    try {
      setLoading(true)
      const response = await apiClient.get<{ success: boolean; data: StudentsResponse }>(
        `/students/approved?page=${page}&limit=10&search=${encodeURIComponent(search)}&captured=${captured}`
      )
      
      if (response.success) {
        setStudents(response.data.students)
        setTotalPages(response.data.pagination.totalPages)
        setCurrentPage(response.data.pagination.page)
        setTotalCount(response.data.pagination.total)
      } else {
        setError('Failed to fetch students')
      }
    } catch (err: any) {
      console.error('Error fetching students:', err)
      setError(err.response?.data?.error || 'Failed to fetch students')
    } finally {
      setLoading(false)
    }
  }

  // Fetch students based on current filter when component mounts or filter changes
  useEffect(() => {
    fetchStudents(1, searchTerm, showCapturedList)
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
    fetchStudents(page, searchTerm, showCapturedList)
  }

  // Handle toggle between captured/pending
  const handleToggle = () => {
    setShowCapturedList(!showCapturedList)
    setCurrentPage(1) // Reset to page 1 when toggling
  }

  // Navigate to camera page (same tab)
  const startCamera = (student: Student) => {
    window.location.href = `/dashboard/admission/image-capture/${student.id}`
  }

  if (loading && students.length === 0) {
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
                placeholder="Search by name, registration no, or email..."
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

      {/* Students List */}
      <div className="p-6">
        {students.length === 0 ? (
          <div className="text-center py-16">
            <div className="w-24 h-24 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4">
              <svg className="w-12 h-12 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 20h5v-2a3 3 0 00-5.856-1.487M15 10a3 3 0 11-6 0 3 3 0 016 0z"/>
              </svg>
            </div>
            <h3 className="text-xl font-semibold text-gray-900 mb-2">No Students Found</h3>
            <p className="text-gray-500">{showCapturedList ? 'No students have captured photos yet.' : 'No students pending photo capture.'}</p>
          </div>
        ) : (
          <>
            <div className="grid gap-6">
              {students.map((student) => (
                <div
                  key={student.id}
                  className="bg-white border border-gray-200 rounded-2xl p-6 hover:border-blue-300 hover:shadow-lg transition-all duration-300 transform hover:-translate-y-1"
                >
                  <div className="flex items-center justify-between">
                    <div className="flex-1">
                      <div className="flex items-center gap-6">
                        {/* Removed photo preview: No photo is fetched or displayed */}
                        
                        {/* Student Info */}
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-3 mb-2">
                            <h3 className="font-bold text-xl text-gray-900 truncate">
                              {student.firstName} {student.middleName} {student.lastName}
                            </h3>
                            {student.photoPath && (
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
                              Reg No: {student.registrationNo}
                            </p>
                            <p className="text-sm text-gray-600 flex items-center gap-2">
                              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z"/>
                              </svg>
                              {student.email}
                            </p>
                            <p className="text-sm text-gray-600 flex items-center gap-2">
                              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z"/>
                              </svg>
                              {student.phone}
                            </p>
                            {student.program && (
                              <p className="text-sm text-purple-600 font-medium flex items-center gap-2">
                                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6.253v13m0-13C6.5 6.253 2 10.998 2 17.25m20-11.002c0 5.247-4.5 9.999-10 9.999"/>
                                </svg>
                                {student.program.name} - {student.program.department.name}
                              </p>
                            )}
                          </div>
                        </div>
                      </div>
                    </div>
                      {/* Show Capture Photo and Upload Photo buttons if photo is not captured */}
                      {!student.photoPath && (
                        <div className="ml-6 flex gap-3">
                          <button
                            onClick={() => startCamera(student)}
                            className="px-6 py-3 rounded-xl text-sm font-semibold bg-gradient-to-r from-[#005b96] to-[#6497b1] hover:from-[#011f4b] hover:to-[#03396c] text-white shadow-lg transition-all duration-300 transform hover:scale-105 flex items-center gap-2"
                          >
                            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 9a2 2 0 012-2h.93a2 2 0 001.664-.89l.812-1.22A2 2 0 0110.07 4h3.86a2 2 0 011.664.89l.812 1.22A2 2 0 0018.07 7H19a2 2 0 012 2v9a2 2 0 01-2 2H5a2 2 0 01-2-2V9z"/>
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 13a3 3 0 11-6 0 3 3 0 016 0z"/>
                            </svg>
                            Capture Photo
                          </button>
                          <button
                            onClick={() => window.location.href = `/dashboard/admission/image-capture/${student.id}?mode=upload`}
                            className="px-6 py-3 rounded-xl text-sm font-semibold bg-gradient-to-r from-purple-600 to-purple-700 hover:from-purple-700 hover:to-purple-800 text-white shadow-lg transition-all duration-300 transform hover:scale-105 flex items-center gap-2"
                          >
                            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12"/>
                            </svg>
                            Upload Photo
                          </button>
                        </div>
                      )}
                    {/* Removed Action Button: Only show student data and photo */}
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