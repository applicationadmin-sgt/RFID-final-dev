'use client'

import React, { useEffect, useState } from 'react'
import { apiClient } from '@/lib/api'

interface RejectedFaculty {
  id: string
  metadata: {
    dataEntryStatus: string
    dataApprovedAt?: string
    dataApprovedById?: string
    approvalComments?: string
  }
  createdAt: string
  updatedAt: string
  employee: {
    id: string
    empId: string
    firstName: string
    middleName?: string
    lastName?: string
    email: string
    phone: string
    displayName?: string
    designation?: string
    department?: {
      name: string
    }
    userLogin?: {
      uid: string
    }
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

export default function RejectedFaculty() {
  const [activeTab, setActiveTab] = useState<'faculty' | 'reissue' | 'updates'>('faculty')
  const [faculty, setFaculty] = useState<RejectedFaculty[]>([])
  const [requests, setRequests] = useState<RejectedRequest[]>([])
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState('')
  const [page, setPage] = useState(1)
  const [limit] = useState(10)
  const [totalPages, setTotalPages] = useState(1)

  // Modal states
  const [viewingFaculty, setViewingFaculty] = useState<RejectedFaculty | null>(null)
  const [viewingRequest, setViewingRequest] = useState<RejectedRequest | null>(null)

  // Permissions
  const [canView, setCanView] = useState(false)

  useEffect(() => {
    if (activeTab === 'faculty') {
      loadRejectedFaculty()
    } else {
      loadRejectedRequests()
    }
    checkPermission()
  }, [page, activeTab])

  const checkPermission = async () => {
    try {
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

      // Look for any department that has approve_staff_data permission (which also allows viewing rejected)
      const has = (deptPerms || []).some((d: any) => {
        if (!d) return false
        const perms = d.permissions || []
        if (Array.isArray(perms)) return perms.includes('approve_staff_data')
        if (typeof perms === 'object') return !!perms['approve_staff_data']
        return false
      })

      setCanView(Boolean(has))
    } catch (err) {
      console.error('Error checking permission', err)
      setCanView(false)
    }
  }

  const loadRejectedFaculty = async () => {
    setIsLoading(true)
    setError('')

    try {
      const res = await apiClient.request({ 
        url: '/faculty-approvals/hr-teaching/rejected-by-me', 
        method: 'get', 
        params: { page, limit } 
      })
      
      if (res && res.success) {
        setFaculty(res.data.faculty || [])
        const pagination = res.data.pagination
        if (pagination) {
          setTotalPages(pagination.totalPages || 1)
        } else {
          setTotalPages(Math.ceil((res.data.total || 0) / limit))
        }
      } else {
        setError(res.error || 'Failed to load rejected faculty')
      }
    } catch (err: any) {
      console.error('Error loading rejected faculty', err)
      setError(err.message || 'Failed to load rejected faculty')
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
        params: { page, limit, type: requestType, entity: 'employee', departmentType: 'HR_TEACHING' } 
      })
      
      if (res && res.success) {
        setRequests(res.data.requests || [])
        const pagination = res.data.pagination
        if (pagination) {
          setTotalPages(pagination.pages || 1)
        } else {
          setTotalPages(Math.ceil((res.data.total || 0) / limit))
        }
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

  const handleView = async (facultyMember: RejectedFaculty) => {
    setViewingFaculty(facultyMember)
  }

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleString()
  }

  const getFacultyFullName = (facultyMember: RejectedFaculty) => {
    const emp = facultyMember.employee
    if (emp.displayName) return emp.displayName
    return `${emp.firstName} ${emp.middleName || ''} ${emp.lastName || ''}`.trim()
  }

  if (!canView) {
    return (
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Rejected Faculty</h1>
          <p className="text-gray-600">You do not have permission to view rejected faculty</p>
        </div>
      </div>
    )
  }

  return (
    <div className="pt-0 pl-0 pr-2 pb-2 min-h-screen bg-gradient-to-br from-[#f8fafc] via-white to-[#f1f5f9]">
      <div className="max-w-7xl mx-auto space-y-8">
        {/* Header Section */}
        <div className="mt-6 bg-gradient-to-r from-[#011f4b] to-[#005b96] rounded-2xl p-6 shadow-2xl">
          <div className="flex items-center space-x-3">
            <div className="w-12 h-12 bg-white/20 rounded-xl flex items-center justify-center backdrop-blur-sm">
  <svg
    className="w-7 h-7 text-white"
    fill="none"
    stroke="currentColor"
    viewBox="0 0 24 24"
    strokeWidth="2.5"
  >
    <path
      strokeLinecap="round"
      strokeLinejoin="round"
      d="M6 18L18 6M6 6l12 12"
    />
  </svg>
</div>

            <div>
              <h1 className="text-3xl font-bold text-white">Rejected Faculty & Requests</h1>
              <p className="text-[#b3cde0] text-sm mt-1">View and manage rejected faculty entries and card management requests</p>
            </div>
          </div>
        </div>

        {/* Tab Navigation */}
        <div className="bg-white/80 backdrop-blur-sm rounded-2xl shadow-xl border border-[#b3cde0]/30 p-2">
          <nav className="flex space-x-2">
            {[
              { id: 'faculty', label: 'Faculty Entries', icon: (<svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197M13 7a4 4 0 11-8 0 4 4 0 018 0z" /></svg>) },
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
            <div className="inline-block animate-spin rounded-full h-12 w-12 border-4 border-[#6497b1] border-t-[#005b96]"></div>
            <p className="mt-4 text-[#03396c] font-medium">Loading rejected entries...</p>
          </div>
        ) : activeTab === 'faculty' ? (
          <div className="bg-white/90 backdrop-blur-sm rounded-2xl shadow-xl border border-[#b3cde0]/30 overflow-hidden">
            <div className="overflow-x-auto">
              <table className="min-w-full">
                <thead>
                  <tr className="bg-gradient-to-r from-[#011f4b] to-[#03396c]">
                    <th className="px-6 py-4 text-left text-sm font-bold text-white uppercase tracking-wider">Employee ID</th>
                    <th className="px-6 py-4 text-left text-sm font-bold text-white uppercase tracking-wider">Name</th>
                    <th className="px-6 py-4 text-left text-sm font-bold text-white uppercase tracking-wider">Designation</th>
                    <th className="px-6 py-4 text-left text-sm font-bold text-white uppercase tracking-wider">Department</th>
                    <th className="px-6 py-4 text-left text-sm font-bold text-white uppercase tracking-wider">Rejected At</th>
                    <th className="px-6 py-4 text-left text-sm font-bold text-white uppercase tracking-wider">Reason</th>
                    <th className="px-6 py-4 text-left text-sm font-bold text-white uppercase tracking-wider">Actions</th>
                  </tr>
                </thead>
            <tbody className="bg-white divide-y divide-gray-100">
              {faculty.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-4 py-8 text-center text-gray-500">
                    No rejected faculty found
                  </td>
                </tr>
              ) : (
                faculty.map(facultyMember => (
                  <tr key={facultyMember.id} className="hover:bg-gray-50">
                    <td className="px-4 py-3 text-sm text-gray-900 font-medium">
                      {facultyMember.employee.empId}
                    </td>
                    <td className="px-4 py-3 text-sm text-gray-900">
                      {getFacultyFullName(facultyMember)}
                    </td>
                    <td className="px-4 py-3 text-sm text-gray-700">
                      {facultyMember.employee.designation || 'N/A'}
                    </td>
                    <td className="px-4 py-3 text-sm text-gray-700">
                      {facultyMember.employee.department?.name || 'N/A'}
                    </td>
                    <td className="px-4 py-3 text-sm text-gray-700">
                      {facultyMember.metadata.dataApprovedAt 
                        ? formatDate(facultyMember.metadata.dataApprovedAt) 
                        : formatDate(facultyMember.updatedAt)}
                    </td>
                    <td className="px-4 py-3 text-sm text-gray-700 max-w-xs truncate" title={facultyMember.metadata.approvalComments}>
                      {facultyMember.metadata.approvalComments || 'No reason provided'}
                    </td>
                    <td className="px-4 py-3 text-sm text-gray-700">
                      <button 
                        className="px-3 py-1 bg-blue-600 text-white rounded hover:bg-blue-700 transition-colors" 
                        onClick={() => handleView(facultyMember)}
                      >
                        View Details
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
<br></br>
<br></br>
<br></br>
          {/* Pagination controls */}
          <div className="px-4 py-3 flex items-center justify-between border-t border-gray-200 bg-gray-50">
            <div className="flex items-center">
              <button 
                className="px-3 py-1 bg-white border border-gray-300 rounded-md text-sm text-gray-700 hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed mr-2" 
                onClick={() => setPage(p => Math.max(1, p - 1))}
                disabled={page <= 1}
              >
                Previous
              </button>
              <button 
                className="px-3 py-1 bg-white border border-gray-300 rounded-md text-sm text-gray-700 hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed" 
                onClick={() => setPage(p => p + 1)}
                disabled={page >= totalPages}
              >
                Next
              </button>
            </div>
            <div className="text-sm text-gray-500">
              Page {page} of {totalPages}
            </div>
          </div>
        </div>
      </div>
    ) : (
        <div className="overflow-x-auto bg-white rounded-md shadow-sm">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Person
                </th>
                <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Request Type
                </th>
                <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Reason
                </th>
                <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Rejected At
                </th>
                <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Rejection Reason
                </th>
                <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-100">
              {requests.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-4 py-8 text-center text-gray-500">
                    No rejected {activeTab === 'reissue' ? 'reissue' : 'update'} requests found
                  </td>
                </tr>
              ) : (
                requests.map(request => (
                  <tr key={request.id} className="hover:bg-gray-50">
                    <td className="px-4 py-3 text-sm text-gray-900">
                      {request.student ? (
                        <div>
                          <div className="font-medium">{request.student.firstName} {request.student.lastName}</div>
                          <div className="text-gray-500 text-xs">{request.student.registrationNo}</div>
                        </div>
                      ) : request.employee ? (
                        <div>
                          <div className="font-medium">{request.employee.firstName} {request.employee.lastName}</div>
                          <div className="text-gray-500 text-xs">{request.employee.empId}</div>
                        </div>
                      ) : (
                        'N/A'
                      )}
                    </td>
                    <td className="px-4 py-3 text-sm">
                      <span className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${
                        request.requestType === 'reissue' 
                          ? 'bg-orange-100 text-orange-800' 
                          : 'bg-purple-100 text-purple-800'
                      }`}>
                        {request.requestType === 'reissue' ? 'Card Reissue' : 'Detail Update'}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-sm text-gray-700 max-w-xs truncate" title={request.reason}>
                      {request.reason}
                    </td>
                    <td className="px-4 py-3 text-sm text-gray-700">
                      {formatDate(request.rejectedAt)}
                    </td>
                    <td className="px-4 py-3 text-sm text-gray-700 max-w-xs truncate" title={request.rejectionReason}>
                      {request.rejectionReason || 'No reason provided'}
                    </td>
                    <td className="px-4 py-3 text-sm">
                      <button 
                        className="px-3 py-1 bg-blue-600 text-white rounded hover:bg-blue-700 transition-colors" 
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
<br></br>
<br></br>
<br></br>
          {/* Pagination controls */}
          <div className="px-4 py-3 flex items-center justify-between border-t border-gray-200 bg-gray-50">
            <div className="flex items-center">
              <button 
                className="px-3 py-1 bg-white border border-gray-300 rounded-md text-sm text-gray-700 hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed mr-2" 
                onClick={() => setPage(p => Math.max(1, p - 1))}
                disabled={page <= 1}
              >
                Previous
              </button>
              <button 
                className="px-3 py-1 bg-white border border-gray-300 rounded-md text-sm text-gray-700 hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed" 
                onClick={() => setPage(p => p + 1)}
                disabled={page >= totalPages}
              >
                Next
              </button>
            </div>
            <div className="text-sm text-gray-500">
              Page {page} of {totalPages}
            </div>
          </div>
        </div>
      )}

      {/* Faculty Details Modal */}
      {viewingFaculty && (
        <div className="fixed inset-0 flex items-center justify-center bg-black bg-opacity-40 z-50">
          <div className="bg-white p-6 rounded-lg shadow-xl w-full max-w-2xl mx-4 max-h-[90vh] overflow-y-auto">
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-lg font-semibold text-gray-900">Rejected Faculty Details</h3>
              <button 
                className="text-gray-400 hover:text-gray-600"
                onClick={() => setViewingFaculty(null)}
              >
                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>
            
            <div className="space-y-4">
              {/* Faculty Information */}
              <div className="bg-gray-50 p-4 rounded-lg">
                <h4 className="font-medium text-gray-900 mb-3">Faculty Information</h4>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-sm">
                  <div>
                    <span className="font-medium text-gray-700">Employee ID:</span>
                    <span className="ml-2 text-gray-900">{viewingFaculty.employee.empId}</span>
                  </div>
                  <div>
                    <span className="font-medium text-gray-700">Name:</span>
                    <span className="ml-2 text-gray-900">{getFacultyFullName(viewingFaculty)}</span>
                  </div>
                  <div>
                    <span className="font-medium text-gray-700">Email:</span>
                    <span className="ml-2 text-gray-900">{viewingFaculty.employee.email}</span>
                  </div>
                  <div>
                    <span className="font-medium text-gray-700">Phone:</span>
                    <span className="ml-2 text-gray-900">{viewingFaculty.employee.phone}</span>
                  </div>
                  <div>
                    <span className="font-medium text-gray-700">Designation:</span>
                    <span className="ml-2 text-gray-900">{viewingFaculty.employee.designation || 'N/A'}</span>
                  </div>
                  <div>
                    <span className="font-medium text-gray-700">Department:</span>
                    <span className="ml-2 text-gray-900">{viewingFaculty.employee.department?.name || 'N/A'}</span>
                  </div>
                  {viewingFaculty.employee.userLogin && (
                    <div>
                      <span className="font-medium text-gray-700">User ID:</span>
                      <span className="ml-2 text-gray-900">{viewingFaculty.employee.userLogin.uid}</span>
                    </div>
                  )}
                </div>
              </div>

              {/* Rejection Information */}
              <div className="bg-red-50 p-4 rounded-lg border border-red-200">
                <h4 className="font-medium text-red-900 mb-3">Rejection Information</h4>
                <div className="space-y-3 text-sm">
                  <div>
                    <span className="font-medium text-red-700">Rejected At:</span>
                    <span className="ml-2 text-red-900">
                      {viewingFaculty.metadata.dataApprovedAt 
                        ? formatDate(viewingFaculty.metadata.dataApprovedAt) 
                        : formatDate(viewingFaculty.updatedAt)}
                    </span>
                  </div>
                  <div>
                    <span className="font-medium text-red-700">Reason:</span>
                    <div className="mt-2 p-3 bg-white rounded border">
                      {viewingFaculty.metadata.approvalComments || 'No reason provided'}
                    </div>
                  </div>
                </div>
              </div>

              {/* Timestamps */}
              <div className="bg-gray-50 p-4 rounded-lg">
                <h4 className="font-medium text-gray-900 mb-3">Timeline</h4>
                <div className="space-y-2 text-sm">
                  <div>
                    <span className="font-medium text-gray-700">Created At:</span>
                    <span className="ml-2 text-gray-900">{formatDate(viewingFaculty.createdAt)}</span>
                  </div>
                  <div>
                    <span className="font-medium text-gray-700">Last Updated:</span>
                    <span className="ml-2 text-gray-900">{formatDate(viewingFaculty.updatedAt)}</span>
                  </div>
                  <div>
                    <span className="font-medium text-gray-700">Status:</span>
                    <span className="ml-2 inline-flex px-2 py-1 text-xs font-semibold rounded-full bg-red-100 text-red-800">
                      {viewingFaculty.metadata.dataEntryStatus}
                    </span>
                  </div>
                </div>
              </div>
            </div>

            <div className="flex justify-end mt-6">
              <button 
                className="px-4 py-2 bg-gray-300 hover:bg-gray-400 text-gray-700 rounded-md transition-colors" 
                onClick={() => setViewingFaculty(null)}
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Request Details Modal */}
      {viewingRequest && (
        <div className="fixed inset-0 flex items-center justify-center bg-black bg-opacity-40 z-50">
          <div className="bg-white p-6 rounded-lg shadow-xl w-full max-w-2xl mx-4 max-h-[90vh] overflow-y-auto">
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-lg font-semibold text-gray-900">Rejected Request Details</h3>
              <button 
                className="text-gray-400 hover:text-gray-600"
                onClick={() => setViewingRequest(null)}
              >
                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>
            
            <div className="space-y-4">
              {/* Request Information */}
              <div className="bg-gray-50 p-4 rounded-lg">
                <h4 className="font-medium text-gray-900 mb-3">Request Information</h4>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-sm">
                  <div>
                    <span className="font-medium text-gray-700">Request Type:</span>
                    <span className={`ml-2 inline-flex px-2 py-1 text-xs font-semibold rounded-full ${
                      viewingRequest.requestType === 'reissue' 
                        ? 'bg-orange-100 text-orange-800' 
                        : 'bg-purple-100 text-purple-800'
                    }`}>
                      {viewingRequest.requestType === 'reissue' ? 'Card Reissue' : 'Detail Update'}
                    </span>
                  </div>
                  <div>
                    <span className="font-medium text-gray-700">Requested By:</span>
                    <span className="ml-2 text-gray-900">{viewingRequest.requestedBy.email}</span>
                  </div>
                  <div className="md:col-span-2">
                    <span className="font-medium text-gray-700">Reason for Request:</span>
                    <div className="mt-2 p-3 bg-white rounded border">
                      {viewingRequest.reason}
                    </div>
                  </div>
                </div>
              </div>

              {/* Person Information */}
              {(viewingRequest.student || viewingRequest.employee) && (
                <div className="bg-gray-50 p-4 rounded-lg">
                  <h4 className="font-medium text-gray-900 mb-3">
                    {viewingRequest.student ? 'Student' : 'Employee'} Information
                  </h4>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-sm">
                    {viewingRequest.student ? (
                      <>
                        <div>
                          <span className="font-medium text-gray-700">Name:</span>
                          <span className="ml-2 text-gray-900">
                            {viewingRequest.student.firstName} {viewingRequest.student.lastName}
                          </span>
                        </div>
                        <div>
                          <span className="font-medium text-gray-700">Registration No:</span>
                          <span className="ml-2 text-gray-900">{viewingRequest.student.registrationNo}</span>
                        </div>
                      </>
                    ) : viewingRequest.employee ? (
                      <>
                        <div>
                          <span className="font-medium text-gray-700">Name:</span>
                          <span className="ml-2 text-gray-900">
                            {viewingRequest.employee.firstName} {viewingRequest.employee.lastName}
                          </span>
                        </div>
                        <div>
                          <span className="font-medium text-gray-700">Employee ID:</span>
                          <span className="ml-2 text-gray-900">{viewingRequest.employee.empId}</span>
                        </div>
                      </>
                    ) : null}
                  </div>
                </div>
              )}

              {/* Rejection Information */}
              <div className="bg-red-50 p-4 rounded-lg border border-red-200">
                <h4 className="font-medium text-red-900 mb-3">Rejection Information</h4>
                <div className="space-y-3 text-sm">
                  <div>
                    <span className="font-medium text-red-700">Rejected At:</span>
                    <span className="ml-2 text-red-900">{formatDate(viewingRequest.rejectedAt)}</span>
                  </div>
                  {viewingRequest.rejectedBy && (
                    <div>
                      <span className="font-medium text-red-700">Rejected By:</span>
                      <span className="ml-2 text-red-900">
                        {viewingRequest.rejectedBy.employeeDetails?.displayName || 
                         `${viewingRequest.rejectedBy.employeeDetails?.firstName} ${viewingRequest.rejectedBy.employeeDetails?.lastName}`.trim() ||
                         viewingRequest.rejectedBy.email}
                      </span>
                    </div>
                  )}
                  <div>
                    <span className="font-medium text-red-700">Rejection Reason:</span>
                    <div className="mt-2 p-3 bg-white rounded border">
                      {viewingRequest.rejectionReason || 'No reason provided'}
                    </div>
                  </div>
                </div>
              </div>

              {/* Timestamps */}
              <div className="bg-gray-50 p-4 rounded-lg">
                <h4 className="font-medium text-gray-900 mb-3">Timeline</h4>
                <div className="space-y-2 text-sm">
                  <div>
                    <span className="font-medium text-gray-700">Requested At:</span>
                    <span className="ml-2 text-gray-900">{formatDate(viewingRequest.createdAt)}</span>
                  </div>
                  <div>
                    <span className="font-medium text-gray-700">Rejected At:</span>
                    <span className="ml-2 text-gray-900">{formatDate(viewingRequest.rejectedAt)}</span>
                  </div>
                </div>
              </div>
            </div>

            <div className="flex justify-end mt-6">
              <button 
                className="px-4 py-2 bg-gray-300 hover:bg-gray-400 text-gray-700 rounded-md transition-colors" 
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
