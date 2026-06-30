'use client'

import React, { useEffect, useState } from 'react'
import { apiClient } from '@/lib/api'

interface RejectedStudent {
  id: string
  firstName: string
  middleName?: string
  lastName?: string
  registrationNo: string
  email: string
  phone: string
  dataEntryStatus: string
  createdAt: string
  dataApprovedAt: string
  approvalComments?: string
  program?: {
    name: string
    department: { name: string, faculty: { name: string } }
  } | null
  section?: {
    name: string
    program: {
      name: string
      department: { name: string, faculty: { name: string } }
    }
  } | null
  dataApprovedBy?: {
    uid: string
    employeeDetails: {
      firstName: string
      lastName?: string
      displayName?: string
    } | null
  }
}

interface RejectedRequest {
  id: string
  requestType: 'reissue' | 'detail_update'
  reason: string
  rejectionReason: string
  createdAt: string
  rejectedAt: string
  requestedBy: {
    uid: string
    email: string
  }
  student?: {
    firstName: string
    lastName: string
    registrationNo: string
  }
  employee?: {
    firstName: string
    lastName: string
    empId: string
  }
  rejectedBy?: {
    uid: string
    email: string
    employeeDetails: {
      firstName: string
      lastName?: string
      displayName?: string
    } | null
  }
}

export default function RejectedStudents() {
  const [activeTab, setActiveTab] = useState<'students' | 'reissue' | 'updates'>('students')
  const [students, setStudents] = useState<RejectedStudent[]>([])
  const [requests, setRequests] = useState<RejectedRequest[]>([])
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState('')
  const [page, setPage] = useState(1)
  const [limit] = useState(10)
  const [totalPages, setTotalPages] = useState(1)

  // Modal states
  const [viewingStudent, setViewingStudent] = useState<RejectedStudent | null>(null)
  const [viewingRequest, setViewingRequest] = useState<RejectedRequest | null>(null)

  // Permissions
  const [canView, setCanView] = useState(false)

  useEffect(() => {
    if (activeTab === 'students') {
      loadRejectedStudents()
    } else {
      loadRejectedRequests()
    }
    checkPermission()
  }, [page, activeTab])

  const checkPermission = async () => {
    try {
      // Prefer calling the profile API so we always get the latest departmentPermissions
      const profileResp = await apiClient.getProfile()
      if (!profileResp || !profileResp.success) {
        setCanView(false)
        return
      }

      const user = profileResp.user
      if (!user) {
        setCanView(false)
        return
      }

      // Superadmin always has view permission
      if (user.role === 'superadmin') {
        setCanView(true)
        return
      }

      const deptPerms = user.departmentPermissions || []

      // Look for any department that has approve_student_data permission (which also allows viewing rejected)
      const has = (deptPerms || []).some((d: any) => {
        if (!d) return false
        const perms = d.permissions || []
        if (Array.isArray(perms)) return perms.includes('approve_student_data')
        if (typeof perms === 'object') return !!perms['approve_student_data']
        return false
      })

      setCanView(Boolean(has))
    } catch (err) {
      console.error('Error checking permission', err)
      setCanView(false)
    }
  }

  const loadRejectedStudents = async () => {
    setIsLoading(true)
    setError('')

    try {
      const res = await apiClient.request({ 
        url: '/student-approvals/rejected-by-me', 
        method: 'get', 
        params: { page, limit } 
      })
      
      if (res && res.success) {
        setStudents(res.data.students || [])
        setTotalPages(Math.ceil((res.data.total || 0) / limit))
      } else {
        setError(res.error || 'Failed to load rejected students')
      }
    } catch (err: any) {
      console.error('Error loading rejected students', err)
      setError(err.message || 'Failed to load rejected students')
    } finally {
      setIsLoading(false)
    }
  }

  const loadRejectedRequests = async () => {
    setIsLoading(true)
    setError('')

    try {
      const requestType = activeTab === 'reissue' ? 'reissue' : 'detail_update'
      const res = await apiClient.request({ 
        url: '/card-management/rejected-requests', 
        method: 'get', 
        params: { page, limit, type: requestType } 
      })
      
      if (res && res.success) {
        setRequests(res.data.requests || [])
        setTotalPages(Math.ceil((res.data.total || 0) / limit))
      } else {
        setError(res.error || 'Failed to load rejected requests')
      }
    } catch (err: any) {
      console.error('Error loading rejected requests', err)
      setError(err.message || 'Failed to load rejected requests')
    } finally {
      setIsLoading(false)
    }
  }

  const handleView = async (student: RejectedStudent) => {
    setViewingStudent(student)
  }

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleString()
  }

  const getStudentFullName = (student: RejectedStudent) => {
    return `${student.firstName} ${student.middleName || ''} ${student.lastName || ''}`.trim()
  }

  const getProgramInfo = (student: RejectedStudent) => {
    const program = student.section?.program || student.program
    if (!program) return 'N/A'

    const programName = program.programName || program.name || 'N/A'
    const departmentName = program.department?.departmentName || program.department?.name || ''
    const facultyName = program.department?.faculty?.facultyName || program.department?.faculty?.name || ''

    const parts = [programName]
    if (departmentName) parts.push(departmentName)
    if (facultyName) parts.push(facultyName)

    return parts.join(' - ')
  }

  if (!canView) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-[#f8fafc] via-white to-[#f1f5f9] p-6">
        <div className="max-w-4xl mx-auto">
          <div className="text-center py-20">
            <div className="w-20 h-20 bg-[#b3cde0]/30 rounded-full flex items-center justify-center mx-auto mb-6">
              <svg className="w-10 h-10 text-[#03396c]" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M18.364 18.364A9 9 0 005.636 5.636m12.728 12.728A9 9 0 015.636 5.636m12.728 12.728L5.636 5.636" /></svg>
            </div>
            <h1 className="text-3xl font-bold text-[#011f4b] mb-4">Access Restricted</h1>
            <p className="text-lg text-[#03396c]/80">You do not have permission to view rejected students</p>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-[#f8fafc] via-white to-[#f1f5f9] p-6">
      <div className="max-w-7xl mx-auto space-y-8">
        {/* Header Section */}
        <div className="bg-gradient-to-r from-[#011f4b] to-[#005b96] rounded-2xl p-6 shadow-2xl">
        <div className="flex items-center space-x-3">
          <div className="w-12 h-12 bg-white/20 rounded-xl flex items-center justify-center backdrop-blur-sm">
            <span className="text-2xl">🎓</span>
          </div>
          <div>
            <h1 className="text-3xl font-bold text-white">Rejected Records</h1>
            <p className="text-[#b3cde0] text-sm mt-1">Review rejected student entries and card management requests
                      
                      </p>
          </div>
        </div>
      </div>

        {/* Tab Navigation */}
        <div className="bg-white/80 backdrop-blur-sm rounded-2xl shadow-xl border border-[#b3cde0]/30 p-2">
          <nav className="flex space-x-2">
            {[
              { id: 'students', label: 'Student Entries', icon: (<svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197M13 7a4 4 0 11-8 0 4 4 0 018 0z" /></svg>) },
              { id: 'reissue', label: 'Card Reissue', icon: (<svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" /></svg>) },
              { id: 'updates', label: 'Detail Updates', icon: (<svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" /></svg>) }
            ].map(tab => (
              <button
                key={tab.id}
                onClick={() => {
                  setActiveTab(tab.id as any)
                  setPage(1)
                }}
                className={`flex items-center space-x-3 px-6 py-4 rounded-xl font-semibold text-sm transition-all duration-300 transform hover:scale-105 ${
                  activeTab === tab.id
                    ? 'bg-gradient-to-r from-[#005b96] to-[#6497b1] text-white shadow-lg'
                    : 'text-[#03396c] hover:bg-[#b3cde0]/20 hover:text-[#011f4b]'
                }`}
              >
                {tab.icon}
                <span>{tab.label}</span>
              </button>
            ))}
          </nav>
        </div>

        {error && (
          <div className="bg-gradient-to-r from-red-50 to-red-100 border border-red-200/50 text-red-700 px-6 py-4 rounded-xl shadow-lg backdrop-blur-sm">
            <div className="flex items-center gap-3">
              <div className="w-2 h-8 bg-red-500 rounded-full"></div>
              <span className="font-medium">{error}</span>
            </div>
          </div>
        )}

        {isLoading ? (
          <div className="text-center py-12">
            <div className="inline-block animate-spin rounded-full h-12 w-12 border-4 border-[#6497b1] border-t-red-500"></div>
            <p className="mt-4 text-[#03396c] font-medium">Loading rejected records...</p>
          </div>
        ) : activeTab === 'students' ? (
          <div className="bg-white/90 backdrop-blur-sm rounded-2xl shadow-xl border border-[#b3cde0]/30 overflow-hidden">
            <div className="overflow-x-auto">
              <table className="min-w-full">
                <thead>
                  <tr className="bg-gradient-to-r from-[#011f4b] to-[#03396c]">
                    <th className="px-6 py-4 text-left text-sm font-bold text-white uppercase tracking-wider">Registration No</th>
                    <th className="px-6 py-4 text-left text-sm font-bold text-white uppercase tracking-wider">Name</th>
                    <th className="px-6 py-4 text-left text-sm font-bold text-white uppercase tracking-wider">Program</th>
                    <th className="px-6 py-4 text-left text-sm font-bold text-white uppercase tracking-wider">Rejected At</th>
                    <th className="px-6 py-4 text-left text-sm font-bold text-white uppercase tracking-wider">Reason</th>
                    <th className="px-6 py-4 text-left text-sm font-bold text-white uppercase tracking-wider">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#b3cde0]/20">
                  {students.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="px-6 py-12 text-center text-[#03396c]">
                        <div className="flex flex-col items-center space-y-4">
                          <div className="w-16 h-16 bg-red-100/50 rounded-full flex items-center justify-center">
                            <svg className="w-8 h-8 text-red-500" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" /></svg>
                          </div>
                          <p className="text-lg font-medium">No rejected students found</p>
                        </div>
                      </td>
                    </tr>
                  ) : (
                    students.map(student => (
                      <tr key={student.id} className="hover:bg-[#f8fafc] transition-colors duration-200">
                        <td className="px-6 py-4 text-sm font-medium text-[#011f4b]">{student.registrationNo}</td>
                        <td className="px-6 py-4 text-sm text-[#03396c]">{getStudentFullName(student)}</td>
                        <td className="px-6 py-4 text-sm text-[#03396c]">
                          <div className="max-w-xs truncate" title={getProgramInfo(student)}>
                            {getProgramInfo(student)}
                          </div>
                        </td>
                        <td className="px-6 py-4 text-sm text-[#03396c]">{formatDate(student.dataApprovedAt)}</td>
                        <td className="px-6 py-4 text-sm text-[#03396c]">
                          <div className="max-w-xs truncate" title={student.approvalComments || 'No reason provided'}>
                            <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-medium bg-red-100 text-red-800">
                              {student.approvalComments || 'No reason provided'}
                            </span>
                          </div>
                        </td>
                        <td className="px-6 py-4 text-sm">
                          <button 
                            className="px-4 py-2 bg-[#6497b1] hover:bg-[#005b96] text-white rounded-lg font-medium transition-all duration-200 transform hover:scale-105" 
                            onClick={() => handleView(student)}
                          >
                            View Details
                          </button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>

              {/* Pagination controls */}
              <div className="px-6 py-4 bg-gradient-to-r from-[#f8fafc] to-[#f1f5f9] border-t border-[#b3cde0]/30 flex items-center justify-between">
                <div className="flex items-center space-x-3">
                  <button 
                    className="px-4 py-2 bg-white hover:bg-[#f8fafc] border border-[#b3cde0]/50 rounded-lg text-sm font-medium text-[#03396c] transition-all duration-200 transform hover:scale-105 disabled:opacity-50 disabled:cursor-not-allowed" 
                    onClick={() => setPage(p => Math.max(1, p - 1))}
                    disabled={page <= 1}
                  >
                    Previous
                  </button>
                  <button 
                    className="px-4 py-2 bg-white hover:bg-[#f8fafc] border border-[#b3cde0]/50 rounded-lg text-sm font-medium text-[#03396c] transition-all duration-200 transform hover:scale-105 disabled:opacity-50 disabled:cursor-not-allowed" 
                    onClick={() => setPage(p => p + 1)}
                    disabled={page >= totalPages}
                  >
                    Next
                  </button>
                </div>
                <div className="text-sm font-medium text-[#03396c] bg-white px-3 py-1 rounded-lg border border-[#b3cde0]/30">
                  Page {page} of {totalPages}
                </div>
              </div>
            </div>
          </div>
        ) : (
          <div className="bg-white/90 backdrop-blur-sm rounded-2xl shadow-xl border border-[#b3cde0]/30 overflow-hidden">
            <div className="overflow-x-auto">
              <table className="min-w-full">
                <thead>
                  <tr className="bg-gradient-to-r from-[#011f4b] to-[#03396c]">
                    <th className="px-6 py-4 text-left text-sm font-bold text-white uppercase tracking-wider">Person</th>
                    <th className="px-6 py-4 text-left text-sm font-bold text-white uppercase tracking-wider">Request Type</th>
                    <th className="px-6 py-4 text-left text-sm font-bold text-white uppercase tracking-wider">Reason</th>
                    <th className="px-6 py-4 text-left text-sm font-bold text-white uppercase tracking-wider">Rejected At</th>
                    <th className="px-6 py-4 text-left text-sm font-bold text-white uppercase tracking-wider">Rejection Reason</th>
                    <th className="px-6 py-4 text-left text-sm font-bold text-white uppercase tracking-wider">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#b3cde0]/20">
                  {requests.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="px-6 py-12 text-center text-[#03396c]">
                        <div className="flex flex-col items-center space-y-4">
                          <div className="w-16 h-16 bg-red-100/50 rounded-full flex items-center justify-center">
                            {activeTab === 'reissue' ? (
                              <svg className="w-8 h-8 text-red-500" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" /></svg>
                            ) : (
                              <svg className="w-8 h-8 text-red-500" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" /></svg>
                            )}
                          </div>
                          <p className="text-lg font-medium">No rejected {activeTab === 'reissue' ? 'reissue' : 'update'} requests found</p>
                        </div>
                      </td>
                    </tr>
                  ) : (
                    requests.map(request => (
                      <tr key={request.id} className="hover:bg-[#f8fafc] transition-colors duration-200">
                        <td className="px-6 py-4 text-sm text-[#03396c]">
                          {request.student ? (
                            <div className="space-y-1">
                              <div className="font-medium text-[#011f4b]">{request.student.firstName} {request.student.lastName}</div>
                              <div className="text-xs text-[#6497b1]">{request.student.registrationNo}</div>
                            </div>
                          ) : request.employee ? (
                            <div className="space-y-1">
                              <div className="font-medium text-[#011f4b]">{request.employee.firstName} {request.employee.lastName}</div>
                              <div className="text-xs text-[#6497b1]">{request.employee.empId}</div>
                            </div>
                          ) : (
                            <span className="text-[#6497b1]">N/A</span>
                          )}
                        </td>
                        <td className="px-6 py-4 text-sm">
                          <span className={`inline-flex px-3 py-1 text-xs font-semibold rounded-full ${
                            request.requestType === 'reissue' 
                              ? 'bg-orange-100 text-orange-800' 
                              : 'bg-purple-100 text-purple-800'
                          }`}>
                            {request.requestType === 'reissue' ? 'Card Reissue' : 'Detail Update'}
                          </span>
                        </td>
                        <td className="px-6 py-4 text-sm text-[#03396c]">
                          <div className="max-w-xs truncate" title={request.reason}>
                            {request.reason}
                          </div>
                        </td>
                        <td className="px-6 py-4 text-sm text-[#03396c]">{formatDate(request.rejectedAt)}</td>
                        <td className="px-6 py-4 text-sm text-[#03396c]">
                          <div className="max-w-xs truncate" title={request.rejectionReason || 'No reason provided'}>
                            <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-medium bg-red-100 text-red-800">
                              {request.rejectionReason || 'No reason provided'}
                            </span>
                          </div>
                        </td>
                        <td className="px-6 py-4 text-sm">
                          <button 
                            className="px-4 py-2 bg-[#6497b1] hover:bg-[#005b96] text-white rounded-lg font-medium transition-all duration-200 transform hover:scale-105" 
                            onClick={() => setViewingRequest(request)}
                          >
                            View Details
                          </button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>

              {/* Pagination controls */}
              <div className="px-6 py-4 bg-gradient-to-r from-[#f8fafc] to-[#f1f5f9] border-t border-[#b3cde0]/30 flex items-center justify-between">
                <div className="flex items-center space-x-3">
                  <button 
                    className="px-4 py-2 bg-white hover:bg-[#f8fafc] border border-[#b3cde0]/50 rounded-lg text-sm font-medium text-[#03396c] transition-all duration-200 transform hover:scale-105 disabled:opacity-50 disabled:cursor-not-allowed" 
                    onClick={() => setPage(p => Math.max(1, p - 1))}
                    disabled={page <= 1}
                  >
                    Previous
                  </button>
                  <button 
                    className="px-4 py-2 bg-white hover:bg-[#f8fafc] border border-[#b3cde0]/50 rounded-lg text-sm font-medium text-[#03396c] transition-all duration-200 transform hover:scale-105 disabled:opacity-50 disabled:cursor-not-allowed" 
                    onClick={() => setPage(p => p + 1)}
                    disabled={page >= totalPages}
                  >
                    Next
                  </button>
                </div>
                <div className="text-sm font-medium text-[#03396c] bg-white px-3 py-1 rounded-lg border border-[#b3cde0]/30">
                  Page {page} of {totalPages}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Student Details Modal */}
        {viewingStudent && (
          <div className="fixed inset-0 flex items-center justify-center bg-black/40 backdrop-blur-sm z-50">
            <div className="bg-white/95 backdrop-blur-lg p-8 rounded-2xl shadow-2xl w-full max-w-4xl mx-4 max-h-[90vh] overflow-y-auto border border-[#b3cde0]/50">
              <div className="flex justify-between items-center mb-8">
                <h3 className="text-2xl font-bold text-[#011f4b] flex items-center gap-3">
                  <div className="w-2 h-8 bg-gradient-to-b from-red-500 to-red-600 rounded-full"></div>
                  Rejected Student Details
                </h3>
                <button 
                  className="text-[#03396c] hover:text-[#011f4b] bg-[#b3cde0]/20 hover:bg-[#b3cde0]/40 p-2 rounded-xl transition-all duration-200"
                  onClick={() => setViewingStudent(null)}
                >
                  <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </button>
              </div>
            
              <div className="space-y-6">
                {/* Student Information */}
                <div className="bg-gradient-to-br from-[#f8fafc] to-[#f1f5f9] p-6 rounded-xl border border-[#b3cde0]/30">
                  <h4 className="font-bold text-[#011f4b] mb-4 flex items-center gap-2">
                    <span className="w-1.5 h-6 bg-[#005b96] rounded-full"></span>
                    Student Information
                  </h4>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
                    <div>
                      <span className="font-semibold text-[#03396c]">Registration No:</span>
                      <span className="ml-2 text-[#011f4b] font-medium">{viewingStudent.registrationNo}</span>
                    </div>
                    <div>
                      <span className="font-semibold text-[#03396c]">Name:</span>
                      <span className="ml-2 text-[#011f4b]">{getStudentFullName(viewingStudent)}</span>
                    </div>
                    <div>
                      <span className="font-semibold text-[#03396c]">Email:</span>
                      <span className="ml-2 text-[#011f4b]">{viewingStudent.email}</span>
                    </div>
                    <div>
                      <span className="font-semibold text-[#03396c]">Phone:</span>
                      <span className="ml-2 text-[#011f4b]">{viewingStudent.phone}</span>
                    </div>
                    <div className="md:col-span-2">
                      <span className="font-semibold text-[#03396c]">Program:</span>
                      <span className="ml-2 text-[#011f4b]">{getProgramInfo(viewingStudent)}</span>
                    </div>
                  </div>
                </div>

                {/* Rejection Information */}
                <div className="bg-gradient-to-br from-red-50 to-[#f8fafc] p-6 rounded-xl border border-red-200/50">
                  <h4 className="font-bold text-red-900 mb-4 flex items-center gap-2">
                    <span className="w-1.5 h-6 bg-red-600 rounded-full"></span>
                    Rejection Information
                  </h4>
                  <div className="space-y-4 text-sm">
                    <div>
                      <span className="font-semibold text-red-700">Rejected At:</span>
                      <span className="ml-2 text-red-900">{formatDate(viewingStudent.dataApprovedAt)}</span>
                    </div>
                    {viewingStudent.dataApprovedBy && (
                      <div>
                        <span className="font-semibold text-red-700">Rejected By:</span>
                        <span className="ml-2 text-red-900">
                          {viewingStudent.dataApprovedBy.employeeDetails?.displayName || 
                           `${viewingStudent.dataApprovedBy.employeeDetails?.firstName} ${viewingStudent.dataApprovedBy.employeeDetails?.lastName}`.trim() ||
                           viewingStudent.dataApprovedBy.uid}
                        </span>
                      </div>
                    )}
                    <div>
                      <span className="font-semibold text-red-700">Reason:</span>
                      <div className="mt-2 p-4 bg-white rounded-lg border border-red-200/30">
                        <p className="text-red-800">{viewingStudent.approvalComments || 'No reason provided'}</p>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Timeline */}
                <div className="bg-gradient-to-br from-[#f8fafc] to-[#f1f5f9] p-6 rounded-xl border border-[#b3cde0]/30">
                  <h4 className="font-bold text-[#011f4b] mb-4 flex items-center gap-2">
                    <span className="w-1.5 h-6 bg-[#6497b1] rounded-full"></span>
                    Timeline
                  </h4>
                  <div className="space-y-3 text-sm">
                    <div>
                      <span className="font-semibold text-[#03396c]">Created At:</span>
                      <span className="ml-2 text-[#011f4b]">{formatDate(viewingStudent.createdAt)}</span>
                    </div>
                    <div>
                      <span className="font-semibold text-[#03396c]">Status:</span>
                      <span className="ml-2 inline-flex px-3 py-1 text-xs font-semibold rounded-full bg-red-100 text-red-800">
                        {viewingStudent.dataEntryStatus}
                      </span>
                    </div>
                  </div>
                </div>
              </div>

              <div className="flex justify-end mt-8 pt-6 border-t border-[#b3cde0]/30">
                <button 
                  className="px-6 py-3 bg-[#b3cde0]/30 hover:bg-[#b3cde0]/50 text-[#03396c] rounded-xl font-semibold transition-all duration-200 transform hover:scale-105 border border-[#b3cde0]/50" 
                  onClick={() => setViewingStudent(null)}
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Request Details Modal */}
        {viewingRequest && (
          <div className="fixed inset-0 flex items-center justify-center bg-black/40 backdrop-blur-sm z-50">
            <div className="bg-white/95 backdrop-blur-lg p-8 rounded-2xl shadow-2xl w-full max-w-4xl mx-4 max-h-[90vh] overflow-y-auto border border-[#b3cde0]/50">
              <div className="flex justify-between items-center mb-8">
                <h3 className="text-2xl font-bold text-[#011f4b] flex items-center gap-3">
                  <div className="w-2 h-8 bg-gradient-to-b from-red-500 to-red-600 rounded-full"></div>
                  Rejected Request Details
                </h3>
                <button 
                  className="text-[#03396c] hover:text-[#011f4b] bg-[#b3cde0]/20 hover:bg-[#b3cde0]/40 p-2 rounded-xl transition-all duration-200"
                  onClick={() => setViewingRequest(null)}
                >
                  <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </button>
              </div>
            
              <div className="space-y-6">
                {/* Request Information */}
                <div className="bg-gradient-to-br from-[#f8fafc] to-[#f1f5f9] p-6 rounded-xl border border-[#b3cde0]/30">
                  <h4 className="font-bold text-[#011f4b] mb-4 flex items-center gap-2">
                    <span className="w-1.5 h-6 bg-[#005b96] rounded-full"></span>
                    Request Information
                  </h4>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
                    <div>
                      <span className="font-semibold text-[#03396c]">Request Type:</span>
                      <span className={`ml-2 inline-flex px-3 py-1 text-xs font-semibold rounded-full ${
                        viewingRequest.requestType === 'reissue' 
                          ? 'bg-orange-100 text-orange-800' 
                          : 'bg-purple-100 text-purple-800'
                      }`}>
                        {viewingRequest.requestType === 'reissue' ? 'Card Reissue' : 'Detail Update'}
                      </span>
                    </div>
                    <div>
                      <span className="font-semibold text-[#03396c]">Requested By:</span>
                      <span className="ml-2 text-[#011f4b]">{viewingRequest.requestedBy.email}</span>
                    </div>
                    <div className="md:col-span-2">
                      <span className="font-semibold text-[#03396c]">Reason for Request:</span>
                      <div className="mt-2 p-4 bg-white rounded-lg border border-[#b3cde0]/30">
                        <p className="text-[#011f4b]">{viewingRequest.reason}</p>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Person Information */}
                {(viewingRequest.student || viewingRequest.employee) && (
                  <div className="bg-gradient-to-br from-[#f8fafc] to-[#f1f5f9] p-6 rounded-xl border border-[#b3cde0]/30">
                    <h4 className="font-bold text-[#011f4b] mb-4 flex items-center gap-2">
                      <span className="w-1.5 h-6 bg-[#6497b1] rounded-full"></span>
                      {viewingRequest.student ? 'Student' : 'Employee'} Information
                    </h4>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
                      {viewingRequest.student ? (
                        <>
                          <div>
                            <span className="font-semibold text-[#03396c]">Name:</span>
                            <span className="ml-2 text-[#011f4b]">
                              {viewingRequest.student.firstName} {viewingRequest.student.lastName}
                            </span>
                          </div>
                          <div>
                            <span className="font-semibold text-[#03396c]">Registration No:</span>
                            <span className="ml-2 text-[#011f4b]">{viewingRequest.student.registrationNo}</span>
                          </div>
                        </>
                      ) : viewingRequest.employee ? (
                        <>
                          <div>
                            <span className="font-semibold text-[#03396c]">Name:</span>
                            <span className="ml-2 text-[#011f4b]">
                              {viewingRequest.employee.firstName} {viewingRequest.employee.lastName}
                            </span>
                          </div>
                          <div>
                            <span className="font-semibold text-[#03396c]">Employee ID:</span>
                            <span className="ml-2 text-[#011f4b]">{viewingRequest.employee.empId}</span>
                          </div>
                        </>
                      ) : null}
                    </div>
                  </div>
                )}

                {/* Rejection Information */}
                <div className="bg-gradient-to-br from-red-50 to-[#f8fafc] p-6 rounded-xl border border-red-200/50">
                  <h4 className="font-bold text-red-900 mb-4 flex items-center gap-2">
                    <span className="w-1.5 h-6 bg-red-600 rounded-full"></span>
                    Rejection Information
                  </h4>
                  <div className="space-y-4 text-sm">
                    <div>
                      <span className="font-semibold text-red-700">Rejected At:</span>
                      <span className="ml-2 text-red-900">{formatDate(viewingRequest.rejectedAt)}</span>
                    </div>
                    {viewingRequest.rejectedBy && (
                      <div>
                        <span className="font-semibold text-red-700">Rejected By:</span>
                        <span className="ml-2 text-red-900">
                          {viewingRequest.rejectedBy.employeeDetails?.displayName || 
                           `${viewingRequest.rejectedBy.employeeDetails?.firstName} ${viewingRequest.rejectedBy.employeeDetails?.lastName}`.trim() ||
                           viewingRequest.rejectedBy.email}
                        </span>
                      </div>
                    )}
                    <div>
                      <span className="font-semibold text-red-700">Rejection Reason:</span>
                      <div className="mt-2 p-4 bg-white rounded-lg border border-red-200/30">
                        <p className="text-red-800">{viewingRequest.rejectionReason || 'No reason provided'}</p>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Timeline */}
                <div className="bg-gradient-to-br from-[#f8fafc] to-[#f1f5f9] p-6 rounded-xl border border-[#b3cde0]/30">
                  <h4 className="font-bold text-[#011f4b] mb-4 flex items-center gap-2">
                    <span className="w-1.5 h-6 bg-[#6497b1] rounded-full"></span>
                    Timeline
                  </h4>
                  <div className="space-y-3 text-sm">
                    <div>
                      <span className="font-semibold text-[#03396c]">Requested At:</span>
                      <span className="ml-2 text-[#011f4b]">{formatDate(viewingRequest.createdAt)}</span>
                    </div>
                    <div>
                      <span className="font-semibold text-[#03396c]">Rejected At:</span>
                      <span className="ml-2 text-[#011f4b]">{formatDate(viewingRequest.rejectedAt)}</span>
                    </div>
                  </div>
                </div>
              </div>

              <div className="flex justify-end mt-8 pt-6 border-t border-[#b3cde0]/30">
                <button 
                  className="px-6 py-3 bg-[#b3cde0]/30 hover:bg-[#b3cde0]/50 text-[#03396c] rounded-xl font-semibold transition-all duration-200 transform hover:scale-105 border border-[#b3cde0]/50" 
                  onClick={() => setViewingRequest(null)}
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        )}

      </div>
    </div>
  )
}