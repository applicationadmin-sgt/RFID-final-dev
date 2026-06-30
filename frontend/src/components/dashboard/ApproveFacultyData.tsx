'use client'

import React, { useEffect, useState } from 'react'
import { getBackendUrl } from '@/lib/config'
import { apiClient } from '@/lib/api'

interface PendingFaculty {
  id: string
  employeeId: string
  employee: {
    empId?: string
    firstName?: string
    middleName?: string
    lastName?: string
    email?: string
    phone?: string
    address?: string
    bloodGroup?: string
    joinDate?: string
    designation?: string
    userLogin?: {
      firstName: string
      lastName: string
      email: string
      phone: string
    }
    department?: {
      name: string
    }
  }
  designation?: string
  metadata?: any
  createdAt: string
}

export default function ApproveFacultyData() {
  const [activeTab, setActiveTab] = useState<'faculty' | 'reissue' | 'updates'>('faculty')
  const [faculty, setFaculty] = useState<PendingFaculty[]>([])
  const [cardRequests, setCardRequests] = useState<any[]>([])
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [page, setPage] = useState(1)
  const [limit] = useState(10)
  
  const [approving, setApproving] = useState<string | null>(null)
  const [rejecting, setRejecting] = useState<string | null>(null)
  const [rejectReason, setRejectReason] = useState('')
  const [viewingFaculty, setViewingFaculty] = useState<PendingFaculty | null>(null)
  const [viewingRequest, setViewingRequest] = useState<any | null>(null)
  const [openActionMenu, setOpenActionMenu] = useState<string | null>(null)

  // Permissions
  const [canApprove, setCanApprove] = useState(false)

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = () => {
      setOpenActionMenu(null)
    }

    if (openActionMenu) {
      document.addEventListener('click', handleClickOutside)
      return () => document.removeEventListener('click', handleClickOutside)
    }
  }, [openActionMenu])

  useEffect(() => {
    if (activeTab === 'faculty') {
      loadPendingFaculty()
    } else {
      loadPendingCardRequests()
    }
    checkPermission()
  }, [page, activeTab])

  const checkPermission = async () => {
    try {
      const profileResp = await apiClient.getProfile()
      if (!profileResp || !profileResp.success) {
        setCanApprove(false)
        return
      }

      const user = profileResp.user
      if (!user) {
        setCanApprove(false)
        return
      }

      console.log('User role:', user.role, 'Department permissions:', user.departmentPermissions)

      if (user.role === 'superadmin') {
        setCanApprove(true)
        return
      }

      const deptPerms = user.departmentPermissions || []
      const has = (deptPerms || []).some((d: any) => {
        if (!d) return false
        const perms = d.permissions || {}
        console.log('Checking department:', d.department, 'Permissions:', JSON.stringify(perms))
        
        // Check for relevant permissions - multiple formats and permission names
        if (Array.isArray(perms)) {
          const hasPermission = perms.includes('approve_student_data') || 
                 perms.includes('approve_faculty_data') ||
                 perms.includes('approve_staff_data') ||
                 perms.includes('approve_data')
          console.log('Array format check:', hasPermission)
          return hasPermission
        }
        if (typeof perms === 'object') {
          const hasPermission = !!perms['approve_student_data'] || 
                 !!perms['approve_faculty_data'] ||
                 !!perms['approve_staff_data'] ||
                 !!perms['approve_data']
          console.log('Object format check:', hasPermission, 'Keys:', Object.keys(perms))
          return hasPermission
        }
        return false
      })

      console.log('Faculty approval permission result:', has)
      setCanApprove(Boolean(has))
    } catch (err) {
      console.error('Error checking permission', err)
      setCanApprove(false)
    }
  }

  const loadPendingFaculty = async () => {
    setIsLoading(true)
    setError('')

    try {
      const res = await apiClient.request({ 
        url: '/faculty/pending-approval', 
        method: 'get',
        params: { page, limit }
      })
      
      if (res && res.success) {
        setFaculty(res.data || [])
      } else {
        setError(res.error || 'Failed to load pending faculty')
      }
    } catch (err: any) {
      console.error('Error loading pending faculty', err)
      setError(err.message || 'Failed to load pending faculty')
    } finally {
      setIsLoading(false)
    }
  }

  const loadPendingCardRequests = async () => {
    setIsLoading(true)
    setError('')

    try {
      const requestType = activeTab === 'reissue' ? 'reissue' : 'detail_update'
      const res = await apiClient.request({ 
        url: '/card-management/pending-requests', 
        method: 'get', 
        params: { type: requestType, page, limit, employeeType: 'faculty', departmentType: 'HR_TEACHING' } 
      })
      if (res && res.success) {
        setCardRequests(res.data.requests || [])
      } else {
        setError(res.error || 'Failed to load pending requests')
      }
    } catch (err:any) {
      console.error('Error loading pending requests', err)
      setError(err.message || 'Failed to load pending requests')
    } finally {
      setIsLoading(false)
    }
  }

  const handleApprove = async (employeeId: string) => {
    setApproving(employeeId)
    setError('')
    setSuccess('')
    
    try {
      const res = await apiClient.request({ 
        url: `/faculty-approvals/hr-teaching/approve-data/${employeeId}`, 
        method: 'post',
        data: { comments: 'Approved' }
      })
      
      if (res && res.success) {
        setSuccess('Faculty approved successfully. Photo capture is now enabled.')
        loadPendingFaculty()
      } else {
        setError(res.error || 'Failed to approve faculty')
      }
    } catch (err: any) {
      console.error('Approve error', err)
      setError(err.message || 'Failed to approve faculty')
    } finally {
      setApproving(null)
    }
  }

  const handleReject = async () => {
    if (!rejecting || !rejectReason.trim()) {
      setError('Rejection reason is required')
      return
    }

    try {
      const res = await apiClient.request({ 
        url: `/faculty-approvals/hr-teaching/reject-data/${rejecting}`, 
        method: 'post',
        data: { comments: rejectReason }
      })
      
      if (res && res.success) {
        setSuccess('Faculty rejected. Data entry team can make corrections.')
        setRejecting(null)
        setRejectReason('')
        loadPendingFaculty()
      } else {
        setError(res.error || 'Failed to reject faculty')
      }
    } catch (err: any) {
      console.error('Reject error', err)
      setError(err.message || 'Failed to reject faculty')
    }
  }

  const handleCardRequestApprove = async (requestId: string, requestType: string) => {
    if (!canApprove) {
      setError('You do not have permission to approve requests')
      return
    }

    setApproving(requestId)
    try {
      const endpoint = requestType === 'reissue' 
        ? `/card-management/reissue-request/${requestId}/approve`
        : `/card-management/detail-update-request/${requestId}/approve`
      
      const res = await apiClient.request({ url: endpoint, method: 'post', data: { comments: '' } })
      if (res && res.success) {
        loadPendingCardRequests()
        setError('')
        setSuccess('Request approved successfully')
      } else {
        setError(res.error || 'Failed to approve request')
      }
    } catch (err:any) {
      console.error('Approve error', err)
      setError(err.message || 'Failed to approve request')
    } finally {
      setApproving(null)
    }
  }

  const handleCardRequestReject = async () => {
    if (!rejecting || !viewingRequest) return
    if (!canApprove) {
      setError('You do not have permission to reject requests')
      return
    }
    if (!rejectReason.trim()) {
      setError('Please provide a reason for rejection')
      return
    }
    
    try {
      const endpoint = viewingRequest.requestType === 'reissue' 
        ? `/card-management/reissue-request/${rejecting}/reject`
        : `/card-management/detail-update-request/${rejecting}/reject`
      
      const res = await apiClient.request({ url: endpoint, method: 'post', data: { reason: rejectReason } })
      if (res && res.success) {
        setRejecting(null)
        setRejectReason('')
        setViewingRequest(null)
        loadPendingCardRequests()
        setError('')
        setSuccess('Request rejected successfully')
      } else {
        setError(res.error || 'Failed to reject request')
      }
    } catch (err:any) {
      console.error('Reject error', err)
      setError(err.message || 'Failed to reject request')
    }
  }

  const handleViewCardRequest = (request: any) => {
    setViewingRequest(request)
  }

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleString()
  }

  const getRequestTypeName = (request: any) => {
    if (request.requestType === 'reissue') {
      const reasonMap = {
        'broken': 'Broken Card',
        'lost': 'Lost Card', 
        'faded': 'Faded Card',
        'info_update': 'Info Update',
        'designation_change': 'Designation Change',
        'validity_expired': 'Expired Card'
      }
      return reasonMap[request.reasonCode as keyof typeof reasonMap] || request.reason || 'Reissue Request'
    } else {
      return request.updateType?.replace('_', ' ').replace(/\b\w/g, (l: string) => l.toUpperCase()) || 'Detail Update'
    }
  }

  const getFacultyEmployeeId = (entry: PendingFaculty) =>
    entry.employee?.empId || entry.employeeId || 'N/A'

  const getFacultyName = (entry: PendingFaculty) => {
    const firstName = entry.employee?.firstName || entry.employee?.userLogin?.firstName || ''
    const middleName = entry.employee?.middleName || entry.metadata?.middleName || ''
    const lastName = entry.employee?.lastName || entry.employee?.userLogin?.lastName || ''
    return `${firstName} ${middleName} ${lastName}`.replace(/\s+/g, ' ').trim() || 'N/A'
  }

  const getFacultyFirstName = (entry: PendingFaculty) =>
    entry.employee?.firstName || entry.employee?.userLogin?.firstName || entry.metadata?.firstName || 'N/A'

  const getFacultyMiddleName = (entry: PendingFaculty) =>
    entry.employee?.middleName || entry.metadata?.middleName || '-'

  const getFacultyLastName = (entry: PendingFaculty) =>
    entry.employee?.lastName || entry.employee?.userLogin?.lastName || entry.metadata?.lastName || '-'

  const getFacultyDesignation = (entry: PendingFaculty) =>
    entry.designation || entry.employee?.designation || entry.metadata?.designation || 'N/A'

  const getFacultyEmail = (entry: PendingFaculty) =>
    entry.employee?.email || entry.employee?.userLogin?.email || 'N/A'

  const getFacultyPhone = (entry: PendingFaculty) =>
    entry.employee?.phone || entry.employee?.userLogin?.phone || 'N/A'

  const getFacultyDepartment = (entry: PendingFaculty) =>
    entry.employee?.department?.name || entry.metadata?.departmentName || entry.metadata?.department || 'N/A'

  const getFacultyJoiningDate = (entry: PendingFaculty) => {
    const raw = entry.employee?.joinDate || entry.metadata?.joiningDate
    if (!raw) return '-'
    return raw.toString().split('T')[0]
  }

  const getFacultyBloodGroup = (entry: PendingFaculty) =>
    entry.employee?.bloodGroup || entry.metadata?.bloodGroup || '-'

  const getFacultyAddress = (entry: PendingFaculty) =>
    entry.employee?.address || entry.metadata?.address || '-'

  if (!canApprove) {
    return (
      <div className="pt-0 pl-0 pr-2 pb-2 min-h-screen bg-gradient-to-br from-[#f8fafc] via-white to-[#f1f5f9]">
        <div className="max-w-7xl mx-auto space-y-8 py-12">
          <div className="bg-gradient-to-r from-red-50 to-red-100 border border-red-200/50 text-red-700 px-6 py-8 rounded-xl shadow-lg backdrop-blur-sm text-center">
            <div className="flex flex-col items-center gap-4">
              <svg className="w-16 h-16 text-red-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
              </svg>
              <div>
                <h3 className="text-xl font-bold mb-2">Permission Denied</h3>
                <p className="font-medium">You do not have permission to approve faculty data.</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="pt-0 pl-0 pr-2 pb-2 min-h-screen bg-gradient-to-br from-[#f8fafc] via-white to-[#f1f5f9]">
      <div className="max-w-7xl mx-auto space-y-8">
        {/* Header Section */}
        <div className="bg-gradient-to-r from-[#011f4b] to-[#005b96] rounded-2xl p-6 shadow-2xl">
          <div className="flex items-center space-x-3">
            <div className="w-12 h-12 bg-white/20 rounded-xl flex items-center justify-center backdrop-blur-sm">
              <svg className="w-7 h-7 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth="2.5">
  <path strokeLinecap="round" strokeLinejoin="round" d="M12 14l9-5-9-5-9 5 9 5z" />
  <path strokeLinecap="round" strokeLinejoin="round" d="M12 14l6.16-3.422a12.083 12.083 0 01.665 6.479A12.757 12.757 0 0112 21a12.757 12.757 0 01-6.824-3.943 12.083 12.083 0 01.665-6.479L12 14z" />
</svg>

            </div>
            <div>
              <h1 className="text-3xl font-bold text-white">Faculty Approvals Dashboard</h1>
              <p className="text-[#b3cde0] text-sm mt-1">Approve or reject pending faculty registrations and requests</p>
            </div>
          </div>
        </div>

        {error && (
          <div className="bg-gradient-to-r from-red-50 to-red-100 border border-red-200/50 text-red-700 px-6 py-4 rounded-xl shadow-lg backdrop-blur-sm">
            <div className="flex items-center gap-3">
              <div className="w-2 h-8 bg-red-500 rounded-full"></div>
              <span className="font-medium">{error}</span>
            </div>
          </div>
        )}

        {success && (
          <div className="bg-gradient-to-r from-green-50 to-green-100 border border-green-200/50 text-green-700 px-6 py-4 rounded-xl shadow-lg backdrop-blur-sm">
            <div className="flex items-center gap-3">
              <div className="w-2 h-8 bg-green-500 rounded-full"></div>
              <span className="font-medium">{success}</span>
            </div>
          </div>
        )}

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
                onClick={() => setActiveTab(tab.id as any)}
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
      </div>
        {/* Tab Content */}
        {activeTab === 'faculty' && (
          <div className="space-y-6">
            {isLoading ? (
              <div className="text-center py-12">
                <div className="inline-block animate-spin rounded-full h-12 w-12 border-4 border-[#6497b1] border-t-[#005b96]"></div>
                <p className="mt-4 text-[#03396c] font-medium">Loading faculty entries...</p>
              </div>
            ) : (
              <div className="bg-white/90 backdrop-blur-sm rounded-2xl shadow-xl border border-[#b3cde0]/30 overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="min-w-full">
                    <thead>
                      <tr className="bg-gradient-to-r from-[#011f4b] to-[#03396c]">
                        <th className="px-6 py-4 text-left text-sm font-bold text-white uppercase tracking-wider">Employee ID</th>
                        <th className="px-6 py-4 text-left text-sm font-bold text-white uppercase tracking-wider">Name</th>
                        <th className="px-6 py-4 text-left text-sm font-bold text-white uppercase tracking-wider">Designation</th>
                        <th className="px-6 py-4 text-left text-sm font-bold text-white uppercase tracking-wider">Created At</th>
                        <th className="px-6 py-4 text-left text-sm font-bold text-white uppercase tracking-wider">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="bg-white divide-y divide-[#b3cde0]/20">
                      {faculty.length === 0 ? (
                        <tr>
                          <td colSpan={5} className="px-6 py-16 text-center">
                            <div className="flex flex-col items-center">
                              <div className="w-16 h-16 bg-gradient-to-r from-[#b3cde0] to-[#6497b1] rounded-full flex items-center justify-center mb-4">
                                <svg className="w-8 h-8 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197M13 7a4 4 0 11-8 0 4 4 0 018 0z" />
                                </svg>
                              </div>
                              <p className="text-lg font-bold text-[#011f4b]">No pending faculty entries</p>
                              <p className="text-sm text-[#6497b1] mt-1">All faculty registrations have been processed</p>
                            </div>
                          </td>
                        </tr>
                      ) : (
                        faculty.map(f => (
                      <tr key={f.id}>
                        <td className="px-4 py-2 text-sm text-gray-700">{getFacultyEmployeeId(f)}</td>
                        <td className="px-4 py-2 text-sm text-gray-700">
                          {getFacultyName(f)}
                        </td>
                        <td className="px-4 py-2 text-sm text-gray-700">{getFacultyDesignation(f)}</td>
                        <td className="px-4 py-2 text-sm text-gray-700">{new Date(f.createdAt).toLocaleString()}</td>
                        <td className="px-6 py-4 text-sm relative">
                          <div className="relative inline-block">
                            <button 
                              className="px-4 py-2 bg-gradient-to-r from-[#005b96] to-[#6497b1] hover:from-[#6497b1] hover:to-[#b3cde0] text-white rounded-lg font-medium transition-all duration-200 transform hover:scale-105 flex items-center gap-2" 
                              onClick={(e) => {
                                e.stopPropagation()
                                setOpenActionMenu(openActionMenu === f.employeeId ? null : f.employeeId)
                              }}
                            >
                              Take Action
                              <svg className={`w-4 h-4 transition-transform ${openActionMenu === f.employeeId ? 'rotate-180' : ''}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                              </svg>
                            </button>
                            
                            {openActionMenu === f.employeeId && (
                              <div className="absolute right-0 mt-2 w-48 bg-white rounded-xl shadow-2xl border border-[#b3cde0]/30 z-50 overflow-hidden" onClick={(e) => e.stopPropagation()}>
                                <button
                                  className="w-full px-4 py-3 text-left text-sm text-[#03396c] hover:bg-[#f8fafc] transition-colors flex items-center gap-2 border-b border-[#b3cde0]/20"
                                  onClick={() => {
                                    setViewingFaculty(f)
                                    setOpenActionMenu(null)
                                  }}
                                >
                                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                                  </svg>
                                  View Details
                                </button>
                                {canApprove && (
                                  <>
                                    <button
                                      className={`w-full px-4 py-3 text-left text-sm text-green-700 hover:bg-green-50 transition-colors flex items-center gap-2 border-b border-[#b3cde0]/20 ${approving === f.employeeId ? 'opacity-60 cursor-not-allowed' : ''}`}
                                      onClick={() => {
                                        handleApprove(f.employeeId)
                                        setOpenActionMenu(null)
                                      }}
                                      disabled={approving === f.employeeId}
                                    >
                                      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                                      </svg>
                                      {approving === f.employeeId ? 'Approving...' : 'Approve'}
                                    </button>
                                    <button
                                      className="w-full px-4 py-3 text-left text-sm text-red-700 hover:bg-red-50 transition-colors flex items-center gap-2"
                                      onClick={() => {
                                        setRejecting(f.employeeId)
                                        setRejectReason('')
                                        setOpenActionMenu(null)
                                      }}
                                    >
                                      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 14l2-2m0 0l2-2m-2 2l-2-2m2 2l2 2m7-2a9 9 0 11-18 0 9 9 0 0118 0z" />
                                      </svg>
                                      Reject
                                    </button>
                                  </>
                                )}
                              </div>
                            )}
                          </div>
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
              <div className="p-4 flex items-center justify-between">
                <div>
                  <button className="px-3 py-1 bg-gray-200 rounded mr-2" onClick={() => setPage(p => Math.max(1, p-1))}>Previous</button>
                  <button className="px-3 py-1 bg-gray-200 rounded" onClick={() => setPage(p => p+1)}>Next</button>
                </div>
                <div className="text-sm text-gray-500">Page {page}</div>
              </div>
            </div>
          </div>
          )}
        </div>
      )}

      {/* Card Requests Tab */}
      {(activeTab === 'reissue' || activeTab === 'updates') && (
        <div className="space-y-6">
          {isLoading ? (
            <div className="text-center py-8">Loading...</div>
          ) : (
            <div className="overflow-x-auto bg-white rounded-md shadow-sm">
              <table className="min-w-full divide-y divide-gray-200">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Request ID</th>
                    <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Applicant</th>
                    <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Type</th>
                    <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Created At</th>
                    <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Actions</th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-100">
                  {cardRequests.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="px-4 py-8 text-center text-gray-500">
                        No pending {activeTab === 'reissue' ? 'reissue' : 'update'} requests found
                      </td>
                    </tr>
                  ) : (
                    cardRequests.map(request => (
                      <tr key={request.id} className="hover:bg-gray-50">
                        <td className="px-4 py-3 text-sm text-gray-900 font-medium">#{request.id.slice(-8)}</td>
                        <td className="px-4 py-3 text-sm text-gray-900">
                          {request.employee
                            ? `${request.employee.firstName} ${request.employee.lastName || ''} (${request.employee.empId})`
                            : 'Unknown User'
                          }
                        </td>
                        <td className="px-4 py-3 text-sm text-gray-700">{getRequestTypeName(request)}</td>
                        <td className="px-4 py-3 text-sm text-gray-700">{formatDate(request.createdAt)}</td>
                        <td className="px-6 py-4 text-sm relative">
                          <div className="relative inline-block">
                            <button 
                              className="px-4 py-2 bg-gradient-to-r from-[#005b96] to-[#6497b1] hover:from-[#6497b1] hover:to-[#b3cde0] text-white rounded-lg font-medium transition-all duration-200 transform hover:scale-105 flex items-center gap-2" 
                              onClick={(e) => {
                                e.stopPropagation()
                                setOpenActionMenu(openActionMenu === request.id ? null : request.id)
                              }}
                            >
                              Take Action
                              <svg className={`w-4 h-4 transition-transform ${openActionMenu === request.id ? 'rotate-180' : ''}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                              </svg>
                            </button>
                            
                            {openActionMenu === request.id && (
                              <div className="absolute right-0 mt-2 w-48 bg-white rounded-xl shadow-2xl border border-[#b3cde0]/30 z-50 overflow-hidden" onClick={(e) => e.stopPropagation()}>
                                <button
                                  className="w-full px-4 py-3 text-left text-sm text-[#03396c] hover:bg-[#f8fafc] transition-colors flex items-center gap-2 border-b border-[#b3cde0]/20"
                                  onClick={() => {
                                    handleViewCardRequest(request)
                                    setOpenActionMenu(null)
                                  }}
                                >
                                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                                  </svg>
                                  View Details
                                </button>
                                {canApprove && (
                                  <>
                                    <button
                                      className={`w-full px-4 py-3 text-left text-sm text-green-700 hover:bg-green-50 transition-colors flex items-center gap-2 border-b border-[#b3cde0]/20 ${approving === request.id ? 'opacity-60 cursor-not-allowed' : ''}`}
                                      onClick={() => {
                                        handleCardRequestApprove(request.id, request.requestType)
                                        setOpenActionMenu(null)
                                      }}
                                      disabled={approving === request.id}
                                    >
                                      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                                      </svg>
                                      {approving === request.id ? 'Approving...' : 'Approve'}
                                    </button>
                                    <button
                                      className="w-full px-4 py-3 text-left text-sm text-red-700 hover:bg-red-50 transition-colors flex items-center gap-2"
                                      onClick={() => {
                                        setRejecting(request.id)
                                        setViewingRequest(request)
                                        setRejectReason('')
                                        setOpenActionMenu(null)
                                      }}
                                    >
                                      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 14l2-2m0 0l2-2m-2 2l-2-2m2 2l2 2m7-2a9 9 0 11-18 0 9 9 0 0118 0z" />
                                      </svg>
                                      Reject
                                    </button>
                                  </>
                                )}
                              </div>
                            )}
                          </div>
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
                  >Previous</button>
                  <button 
                    className="px-3 py-1 bg-white border border-gray-300 rounded-md text-sm text-gray-700 hover:bg-gray-50" 
                    onClick={() => setPage(p => p + 1)}
                  >Next</button>
                </div>
                <div className="text-sm text-gray-500">Page {page}</div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Viewing Faculty Modal */}
      {viewingFaculty && (
        <div className="fixed inset-0 flex items-center justify-center bg-black bg-opacity-40 z-50">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-lg mx-4 p-0 overflow-hidden">
            <div className="bg-gradient-to-r from-[#005b96] to-[#6497b1] px-6 py-4 flex items-center justify-between">
              <h3 className="text-xl font-bold text-white">Faculty Details</h3>
              <button
                className="text-white text-2xl hover:text-gray-200 focus:outline-none"
                onClick={() => setViewingFaculty(null)}
                title="Close"
              >✕</button>
            </div>
            <div className="p-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-x-8 gap-y-3 text-sm text-gray-800 mb-6">
                <div><span className="font-semibold text-[#005b96]">Employee ID:</span> <span className="ml-1">{getFacultyEmployeeId(viewingFaculty)}</span></div>
                <div><span className="font-semibold text-[#005b96]">First Name:</span> <span className="ml-1">{getFacultyFirstName(viewingFaculty)}</span></div>
                <div><span className="font-semibold text-[#005b96]">Middle Name:</span> <span className="ml-1">{getFacultyMiddleName(viewingFaculty)}</span></div>
                <div><span className="font-semibold text-[#005b96]">Last Name:</span> <span className="ml-1">{getFacultyLastName(viewingFaculty)}</span></div>
                <div><span className="font-semibold text-[#005b96]">Full Name:</span> <span className="ml-1">{getFacultyName(viewingFaculty)}</span></div>
                <div><span className="font-semibold text-[#005b96]">Email:</span> <span className="ml-1">{getFacultyEmail(viewingFaculty)}</span></div>
                <div><span className="font-semibold text-[#005b96]">Phone:</span> <span className="ml-1">{getFacultyPhone(viewingFaculty)}</span></div>
                <div><span className="font-semibold text-[#005b96]">Designation:</span> <span className="ml-1">{getFacultyDesignation(viewingFaculty)}</span></div>
                <div><span className="font-semibold text-[#005b96]">Department:</span> <span className="ml-1">{getFacultyDepartment(viewingFaculty)}</span></div>
                <div><span className="font-semibold text-[#005b96]">Joining Date:</span> <span className="ml-1">{getFacultyJoiningDate(viewingFaculty)}</span></div>
                <div><span className="font-semibold text-[#005b96]">Blood Group:</span> <span className="ml-1">{getFacultyBloodGroup(viewingFaculty)}</span></div>
                <div className="md:col-span-2"><span className="font-semibold text-[#005b96]">Address:</span> <span className="ml-1">{getFacultyAddress(viewingFaculty)}</span></div>
                <div className="md:col-span-2"><span className="font-semibold text-[#005b96]">Created At:</span> <span className="ml-1">{new Date(viewingFaculty.createdAt).toLocaleString()}</span></div>
              </div>
              <div className="flex justify-end gap-3 mt-4">
                <button
                  className="px-5 py-2 bg-gray-200 hover:bg-gray-300 text-gray-800 rounded-lg font-semibold transition-colors"
                  onClick={() => setViewingFaculty(null)}
                >Close</button>
                {canApprove && (
                  <>
                    <button
                      className={`px-5 py-2 bg-green-600 hover:bg-green-700 text-white rounded-lg font-semibold transition-colors ${approving === viewingFaculty.employeeId ? 'opacity-60' : ''}`}
                      onClick={() => { handleApprove(viewingFaculty.employeeId); setViewingFaculty(null); }}
                      disabled={approving === viewingFaculty.employeeId}
                    >{approving === viewingFaculty.employeeId ? 'Approving...' : 'Approve'}</button>
                    <button
                      className="px-5 py-2 bg-red-600 hover:bg-red-700 text-white rounded-lg font-semibold transition-colors"
                      onClick={() => { setRejecting(viewingFaculty.employeeId); setViewingFaculty(null); }}
                    >Reject</button>
                  </>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Card Request Details Modal */}
      {viewingRequest && (
        <div className="fixed inset-0 flex items-center justify-center bg-black bg-opacity-40 z-50">
          <div className="bg-white p-6 rounded-lg shadow-xl w-full max-w-2xl mx-4 max-h-[90vh] overflow-y-auto">
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-lg font-semibold text-gray-900">
                {viewingRequest.requestType === 'reissue' ? 'Card Reissue' : 'Detail Update'} Request Details
              </h3>
              <button 
                className="text-gray-400 hover:text-gray-600"
                onClick={() => {
                  setViewingRequest(null)
                  setRejecting(null)
                }}
              >
                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>
            
            <div className="space-y-4">
              <div className="bg-gray-50 p-4 rounded-lg">
                <h4 className="font-medium text-gray-900 mb-3">Request Information</h4>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-sm">
                  <div><span className="font-medium text-gray-700">Request ID:</span> <span className="ml-2 text-gray-900">#{viewingRequest.id.slice(-8)}</span></div>
                  <div><span className="font-medium text-gray-700">Type:</span> <span className="ml-2 text-gray-900">{getRequestTypeName(viewingRequest)}</span></div>
                  <div><span className="font-medium text-gray-700">Submitted At:</span> <span className="ml-2 text-gray-900">{formatDate(viewingRequest.createdAt)}</span></div>
                  <div><span className="font-medium text-gray-700">Status:</span> <span className="ml-2 text-gray-900 capitalize">{viewingRequest.status}</span></div>
                </div>
              </div>

              <div className="bg-gray-50 p-4 rounded-lg">
                <h4 className="font-medium text-gray-900 mb-3">Applicant Information</h4>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-sm">
                  <div><span className="font-medium text-gray-700">Name:</span> <span className="ml-2 text-gray-900">
                    {viewingRequest.employee ? `${viewingRequest.employee.firstName} ${viewingRequest.employee.lastName || ''}` : 'Unknown User'}
                  </span></div>
                  <div><span className="font-medium text-gray-700">Employee ID:</span> <span className="ml-2 text-gray-900">{viewingRequest.employee?.empId || 'N/A'}</span></div>
                </div>
              </div>

              {viewingRequest.requestType === 'reissue' && (
                <div className="bg-blue-50 p-4 rounded-lg border border-blue-200">
                  <h4 className="font-medium text-blue-900 mb-3">Reissue Details</h4>
                  <div className="space-y-2 text-sm">
                    <div><span className="font-medium text-blue-700">Reason:</span> <span className="ml-2 text-blue-900">{viewingRequest.reason}</span></div>
                  </div>
                </div>
              )}

              {viewingRequest.requestType === 'detail_update' && (
                <div className="bg-green-50 p-4 rounded-lg border border-green-200">
                  <h4 className="font-medium text-green-900 mb-3">Update Details</h4>
                  <div className="space-y-2 text-sm">
                    <div><span className="font-medium text-green-700">Update Type:</span> <span className="ml-2 text-green-900 capitalize">{viewingRequest.updateType?.replace('_', ' ')}</span></div>
                  </div>
                </div>
              )}

              {/* Uploaded Proof Document (for reissue) */}
              {viewingRequest.requestType === 'reissue' && viewingRequest.proofS3Key && (
                <div className="bg-amber-50 p-4 rounded-lg border border-amber-200">
                  <h4 className="font-medium text-amber-900 mb-3">📎 Uploaded Proof Document</h4>
                  <div className="space-y-2">
                    {viewingRequest.proofS3Key.match(/\.(jpg|jpeg|png|gif|webp)$/i) ? (
                      <div className="space-y-2">
                        <a 
                          href={`${getBackendUrl()}/${viewingRequest.proofS3Key}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-blue-600 hover:text-blue-800 underline text-sm"
                        >
                          <img 
                            src={`${getBackendUrl()}/${viewingRequest.proofS3Key}`}
                            alt="Proof document"
                            className="max-w-full h-auto rounded-lg border border-gray-300"
                          />
                        </a>
                        <p className="text-xs text-gray-500 mt-2">📎 {viewingRequest.proofFileName}</p>
                      </div>
                    ) : (
                      <a 
                        href={`${getBackendUrl()}/${viewingRequest.proofS3Key}`}
                        download={viewingRequest.proofFileName}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
                      >
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                        </svg>
                        Download {viewingRequest.proofFileName}
                      </a>
                    )}
                  </div>
                </div>
              )}

              {/* Uploaded New Photo (for detail updates) */}
              {viewingRequest.requestType === 'detail_update' && viewingRequest.newPhotoS3Key && (
                <div className="bg-purple-50 p-4 rounded-lg border border-purple-200">
                  <h4 className="font-medium text-purple-900 mb-3">📷 New Photo Uploaded</h4>
                  <div className="space-y-2">
                    <a 
                      href={`${getBackendUrl()}/${viewingRequest.newPhotoS3Key}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="block"
                    >
                      <img 
                        src={`${getBackendUrl()}/${viewingRequest.newPhotoS3Key}`}
                        alt="New photo"
                        className="max-w-full h-auto rounded-lg border border-gray-300"
                      />
                    </a>
                    <p className="text-xs text-gray-500">📎 {viewingRequest.newPhotoFileName}</p>
                  </div>
                </div>
              )}
            </div>

            <div className="flex justify-end space-x-3 mt-6">
              <button 
                className="px-4 py-2 bg-gray-300 hover:bg-gray-400 text-gray-700 rounded-md transition-colors" 
                onClick={() => setViewingRequest(null)}
              >Close</button>
              {canApprove && viewingRequest.status === 'pending' && (
                <>
                  <button
                    className={`px-4 py-2 bg-green-600 hover:bg-green-700 text-white rounded-md transition-colors ${approving === viewingRequest.id ? 'opacity-60' : ''}`}
                    onClick={() => {
                      handleCardRequestApprove(viewingRequest.id, viewingRequest.requestType)
                      setViewingRequest(null)
                    }}
                    disabled={approving === viewingRequest.id}
                  >{approving === viewingRequest.id ? 'Approving...' : 'Approve'}</button>
                  <button
                    className="px-4 py-2 bg-red-600 hover:bg-red-700 text-white rounded-md transition-colors"
                    onClick={() => {
                      setRejecting(viewingRequest.id)
                      setRejectReason('')
                    }}
                  >Reject</button>
                </>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Reject modal */}
      {rejecting && (
        <div className="fixed inset-0 flex items-center justify-center bg-black bg-opacity-40 z-50">
          <div className="bg-white p-6 rounded shadow-md w-96">
            <h3 className="text-lg font-medium mb-2">
              {viewingRequest ? 'Reject Request' : 'Reject Faculty Entry'}
            </h3>
            <p className="text-sm text-gray-600 mb-4">Please provide the reason for rejection.</p>
            <p className="text-sm text-gray-700 mb-2">
              Rejecting: <strong>
                {viewingRequest 
                  ? `${getRequestTypeName(viewingRequest)} - #${rejecting.slice(-8)}`
                  : faculty.find(f => f.employeeId === rejecting)?.employeeId
                }
              </strong>
            </p>
            <textarea 
              className="w-full border rounded p-2 mb-4" 
              value={rejectReason} 
              onChange={(e) => setRejectReason(e.target.value)}
              placeholder="Enter reason for rejection..."
              rows={3}
              autoFocus
            />
            <div className="flex justify-end space-x-2">
              <button 
                className="px-3 py-1 bg-gray-200 rounded hover:bg-gray-300" 
                onClick={() => {
                  setRejecting(null)
                  setRejectReason('')
                }}
              >Cancel</button>
              <button 
                className="px-3 py-1 bg-red-600 text-white rounded hover:bg-red-700 disabled:opacity-50" 
                onClick={viewingRequest ? handleCardRequestReject : handleReject}
                disabled={!rejectReason.trim()}
              >Reject</button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
