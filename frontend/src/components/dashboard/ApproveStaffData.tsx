'use client'

import React, { useEffect, useState } from 'react'
import { getBackendUrl } from '@/lib/config'
import { apiClient } from '@/lib/api'

interface PendingStaff {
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
  joiningDate?: string
  metadata?: any
  createdAt: string
}

export default function ApproveStaffData() {
  const [activeTab, setActiveTab] = useState<'staff' | 'reissue' | 'updates'>('staff')
  const [staff, setStaff] = useState<PendingStaff[]>([])
  const [cardRequests, setCardRequests] = useState<any[]>([])
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [page, setPage] = useState(1)
  const [limit] = useState(10)
  
  const [approving, setApproving] = useState<string | null>(null)
  const [rejecting, setRejecting] = useState<string | null>(null)
  const [rejectReason, setRejectReason] = useState('')
  const [viewingStaff, setViewingStaff] = useState<PendingStaff | null>(null)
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
    if (activeTab === 'staff') {
      loadPendingStaff()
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

      console.log('Staff approval permission result:', has)
      setCanApprove(Boolean(has))
    } catch (err) {
      console.error('Error checking permission', err)
      setCanApprove(false)
    }
  }

  const loadPendingStaff = async () => {
    setIsLoading(true)
    setError('')

    try {
      const res = await apiClient.request({ 
        url: '/staff/pending-approval', 
        method: 'get',
        params: { page, limit }
      })
      
      if (res && res.success) {
        setStaff(res.data || [])
      } else {
        setError(res.error || 'Failed to load pending staff')
      }
    } catch (err: any) {
      console.error('Error loading pending staff', err)
      setError(err.message || 'Failed to load pending staff')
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
        params: { type: requestType, page, limit, employeeType: 'staff', departmentType: 'HR_NON_TEACHING' } 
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
        url: `/staff-approvals/hr-non-teaching/approve-data/${employeeId}`, 
        method: 'post',
        data: { comments: 'Approved' }
      })
      
      if (res && res.success) {
        setSuccess('Staff approved successfully. Photo capture is now enabled.')
        loadPendingStaff()
      } else {
        setError(res.error || 'Failed to approve staff')
      }
    } catch (err: any) {
      console.error('Approve error', err)
      setError(err.message || 'Failed to approve staff')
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
        url: `/staff-approvals/hr-non-teaching/reject-data/${rejecting}`, 
        method: 'post',
        data: { comments: rejectReason }
      })
      
      if (res && res.success) {
        setSuccess('Staff rejected. Data entry team can make corrections.')
        setRejecting(null)
        setRejectReason('')
        loadPendingStaff()
      } else {
        setError(res.error || 'Failed to reject staff')
      }
    } catch (err: any) {
      console.error('Reject error', err)
      setError(err.message || 'Failed to reject staff')
    }
  }

  const handleCardRequestApprove = async (requestId: string, requestType: string) => {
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

  const getStaffEmployeeId = (entry: PendingStaff) =>
    entry.employee?.empId || entry.employeeId || 'N/A'

  const getStaffName = (entry: PendingStaff) => {
    const firstName = entry.employee?.firstName || entry.employee?.userLogin?.firstName || ''
    const middleName = entry.employee?.middleName || entry.metadata?.middleName || ''
    const lastName = entry.employee?.lastName || entry.employee?.userLogin?.lastName || ''
    return `${firstName} ${middleName} ${lastName}`.replace(/\s+/g, ' ').trim() || 'N/A'
  }

  const getStaffFirstName = (entry: PendingStaff) =>
    entry.employee?.firstName || entry.employee?.userLogin?.firstName || entry.metadata?.firstName || 'N/A'

  const getStaffMiddleName = (entry: PendingStaff) =>
    entry.employee?.middleName || entry.metadata?.middleName || '-'

  const getStaffLastName = (entry: PendingStaff) =>
    entry.employee?.lastName || entry.employee?.userLogin?.lastName || entry.metadata?.lastName || '-'

  const getStaffDesignation = (entry: PendingStaff) =>
    entry.designation || entry.employee?.designation || entry.metadata?.designation || 'N/A'

  const getStaffEmail = (entry: PendingStaff) =>
    entry.employee?.email || entry.employee?.userLogin?.email || 'N/A'

  const getStaffPhone = (entry: PendingStaff) =>
    entry.employee?.phone || entry.employee?.userLogin?.phone || 'N/A'

  const getStaffDepartment = (entry: PendingStaff) =>
    entry.employee?.department?.name || entry.metadata?.departmentName || entry.metadata?.department || 'N/A'

  const getStaffJoiningDate = (entry: PendingStaff) => {
    const raw = entry.joiningDate || entry.employee?.joinDate || entry.metadata?.joiningDate
    if (!raw) return '-'
    return raw.toString().split('T')[0]
  }

  const getStaffBloodGroup = (entry: PendingStaff) =>
    entry.employee?.bloodGroup || entry.metadata?.bloodGroup || '-'

  const getStaffAddress = (entry: PendingStaff) =>
    entry.employee?.address || entry.metadata?.address || '-'

  return (
    <div className="pt-0 pl-0 pr-2 pb-2 min-h-screen bg-gradient-to-br from-[#f8fafc] via-white to-[#f1f5f9]">
      <div className="max-w-7xl mx-auto space-y-8">
        {/* Header Section */}
        <div className="bg-gradient-to-r from-[#011f4b] to-[#005b96] rounded-2xl p-6 shadow-2xl">
          <div className="flex items-center space-x-3">
            <div className="w-12 h-12 bg-white/20 rounded-xl flex items-center justify-center backdrop-blur-sm">
              <svg className="w-7 h-7 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth="2.5">
                <path strokeLinecap="round" strokeLinejoin="round" d="M21 13.255A23.931 23.931 0 0112 15c-3.183 0-6.22-.62-9-1.745M16 6V4a2 2 0 00-2-2h-4a2 2 0 00-2 2v2m4 6h.01M5 20h14a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
              </svg>
            </div>
            <div>
              <h1 className="text-3xl font-bold text-white">Approvals Dashboard</h1>
              <p className="text-[#b3cde0] text-sm mt-1">Approve or reject pending staff registrations</p>
            </div>
          </div>
        </div>

        {error && (
          <div className="bg-gradient-to-r from-red-50 to-red-100 border border-red-200/50 text-red-700 px-6 py-4 rounded-xl shadow-lg backdrop-blur-sm">
            <div className="flex items-center gap-3">
              <div className="w-2 h-8 bg-red-500 rounded-full"></div>
              <span className="font-semibold">{error}</span>
            </div>
          </div>
        )}

        {success && (
          <div className="bg-gradient-to-r from-green-50 to-green-100 border border-green-200/50 text-green-700 px-6 py-4 rounded-xl shadow-lg backdrop-blur-sm">
            <div className="flex items-center gap-3">
              <div className="w-2 h-8 bg-green-500 rounded-full"></div>
              <span className="font-semibold">{success}</span>
            </div>
          </div>
        )}

        {/* Tab Navigation */}
        <div className="bg-white/80 backdrop-blur-sm rounded-2xl shadow-xl border border-[#b3cde0]/30 p-2">
          <nav className="flex space-x-2">
            {[
              { id: 'staff', label: 'Staff Entries', icon: (<svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 13.255A23.931 23.931 0 0112 15c-3.183 0-6.22-.62-9-1.745M16 6V4a2 2 0 00-2-2h-4a2 2 0 00-2 2v2m4 6h.01M5 20h14a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z"/></svg>) },
              { id: 'reissue', label: 'Card Reissue', icon: (<svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15"/></svg>) },
              { id: 'updates', label: 'Detail Updates', icon: (<svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z"/></svg>) }
            ].map(tab => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id as any)}
                className={`flex-1 flex items-center justify-center space-x-3 px-6 py-4 rounded-xl font-semibold text-sm transition-all duration-300 transform hover:scale-105 ${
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

        {/* Tab Content */}
        {activeTab === 'staff' && (
          <div className="space-y-6">
            {isLoading ? (
              <div className="text-center py-12">
                <div className="inline-block animate-spin rounded-full h-12 w-12 border-4 border-[#6497b1] border-t-[#005b96]"></div>
                <p className="mt-4 text-[#03396c] font-medium">Loading staff entries...</p>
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
                      {staff.length === 0 ? (
                        <tr>
                          <td colSpan={5} className="px-6 py-16 text-center">
                            <div className="flex flex-col items-center">
                              <div className="w-16 h-16 bg-gradient-to-r from-[#b3cde0] to-[#6497b1] rounded-full flex items-center justify-center mb-4">
                                <svg className="w-8 h-8 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197M13 7a4 4 0 11-8 0 4 4 0 018 0z" />
                                </svg>
                              </div>
                              <p className="text-lg font-bold text-[#011f4b]">No pending staff entries</p>
                              <p className="text-sm text-[#6497b1] mt-1">All staff registrations have been processed</p>
                            </div>
                          </td>
                        </tr>
                      ) : (
                    staff.map(s => (
                      <tr key={s.id}>
                        <td className="px-4 py-2 text-sm text-gray-700">{getStaffEmployeeId(s)}</td>
                        <td className="px-4 py-2 text-sm text-gray-700">
                          {getStaffName(s)}
                        </td>
                        <td className="px-4 py-2 text-sm text-gray-700">{getStaffDesignation(s)}</td>
                        <td className="px-4 py-2 text-sm text-gray-700">{new Date(s.createdAt).toLocaleString()}</td>
                        <td className="px-6 py-4 text-sm relative">
                          <div className="relative inline-block">
                            <button 
                              className="px-4 py-2 bg-gradient-to-r from-[#005b96] to-[#6497b1] hover:from-[#6497b1] hover:to-[#b3cde0] text-white rounded-lg font-medium transition-all duration-200 transform hover:scale-105 flex items-center gap-2" 
                              onClick={(e) => {
                                e.stopPropagation()
                                setOpenActionMenu(openActionMenu === s.employeeId ? null : s.employeeId)
                              }}
                            >
                              Take Action
                              <svg className={`w-4 h-4 transition-transform ${openActionMenu === s.employeeId ? 'rotate-180' : ''}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                              </svg>
                            </button>
                            
                            {openActionMenu === s.employeeId && (
                              <div className="absolute right-0 mt-2 w-48 bg-white rounded-xl shadow-2xl border border-[#b3cde0]/30 z-50 overflow-hidden" onClick={(e) => e.stopPropagation()}>
                                <button
                                  className="w-full px-4 py-3 text-left text-sm text-[#03396c] hover:bg-[#f8fafc] transition-colors flex items-center gap-2 border-b border-[#b3cde0]/20"
                                  onClick={() => {
                                    setViewingStaff(s)
                                    setOpenActionMenu(null)
                                  }}
                                >
                                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                                  </svg>
                                  View Details
                                </button>
                                <button
                                  className={`w-full px-4 py-3 text-left text-sm text-green-700 hover:bg-green-50 transition-colors flex items-center gap-2 border-b border-[#b3cde0]/20 ${approving === s.employeeId ? 'opacity-60 cursor-not-allowed' : ''}`}
                                  onClick={() => {
                                    handleApprove(s.employeeId)
                                    setOpenActionMenu(null)
                                  }}
                                  disabled={approving === s.employeeId}
                                >
                                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                                  </svg>
                                  {approving === s.employeeId ? 'Approving...' : 'Approve'}
                                </button>
                                <button
                                  className="w-full px-4 py-3 text-left text-sm text-red-700 hover:bg-red-50 transition-colors flex items-center gap-2"
                                  onClick={() => {
                                    setRejecting(s.employeeId)
                                    setRejectReason('')
                                    setOpenActionMenu(null)
                                  }}
                                >
                                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 14l2-2m0 0l2-2m-2 2l-2-2m2 2l2 2m7-2a9 9 0 11-18 0 9 9 0 0118 0z" />
                                  </svg>
                                  Reject
                                </button>
                              </div>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
                  <br></br>
                  <br></br>
                  <br></br>
                  <br></br>
                  <br></br>
              </table>
            </div>
              {/* Pagination controls */}
              <div className="bg-[#f8fafc] px-6 py-4 flex items-center justify-between border-t border-[#b3cde0]/30 rounded-b-2xl">
                <div className="flex gap-2">
                  <button 
                    className="px-4 py-2 bg-white border border-[#b3cde0]/50 text-[#03396c] rounded-lg hover:bg-[#f8fafc] font-medium transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed"
                    onClick={() => setPage(p => Math.max(1, p-1))}
                    disabled={page === 1}
                  >
                    Previous
                  </button>
                  <button 
                    className="px-4 py-2 bg-white border border-[#b3cde0]/50 text-[#03396c] rounded-lg hover:bg-[#f8fafc] font-medium transition-all duration-200"
                    onClick={() => setPage(p => p+1)}
                  >
                    Next
                  </button>
                </div>
                <div className="text-sm text-[#6497b1] font-medium">Page {page}</div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Card Requests Tab */}
      {(activeTab === 'reissue' || activeTab === 'updates') && (
        <div className="space-y-6">
          {isLoading ? (
            <div className="text-center py-12">
              <div className="inline-block animate-spin rounded-full h-12 w-12 border-4 border-[#6497b1] border-t-[#005b96]"></div>
              <p className="mt-4 text-[#03396c] font-medium">Loading requests...</p>
            </div>
          ) : (
            <div className="bg-white/90 backdrop-blur-sm rounded-2xl shadow-xl border border-[#b3cde0]/30 overflow-hidden">
              <div className="overflow-x-auto">
              <table className="min-w-full">
                <thead>
                  <tr className="bg-gradient-to-r from-[#011f4b] to-[#03396c]">
                    <th className="px-6 py-4 text-left text-sm font-bold text-white uppercase tracking-wider">Request ID</th>
                    <th className="px-6 py-4 text-left text-sm font-bold text-white uppercase tracking-wider">Applicant</th>
                    <th className="px-6 py-4 text-left text-sm font-bold text-white uppercase tracking-wider">Type</th>
                    <th className="px-6 py-4 text-left text-sm font-bold text-white uppercase tracking-wider">Created At</th>
                    <th className="px-6 py-4 text-left text-sm font-bold text-white uppercase tracking-wider">Actions</th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-[#b3cde0]/20">
                  {cardRequests.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="px-6 py-16 text-center">
                        <div className="flex flex-col items-center">
                          <div className="w-16 h-16 bg-gradient-to-r from-[#b3cde0] to-[#6497b1] rounded-full flex items-center justify-center mb-4">
                            <svg className="w-8 h-8 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                            </svg>
                          </div>
                          <p className="text-lg font-bold text-[#011f4b]">No pending {activeTab === 'reissue' ? 'reissue' : 'update'} requests found</p>
                          <p className="text-sm text-[#6497b1] mt-1">All requests have been processed</p>
                        </div>
                      </td>
                    </tr>
                  ) : (
                    cardRequests.map(request => (
                      <tr key={request.id} className="hover:bg-[#f8fafc]/50 transition-colors">
                        <td className="px-6 py-4 text-sm text-[#011f4b] font-semibold">#{request.id.slice(-8)}</td>
                        <td className="px-6 py-4 text-sm text-[#03396c]">
                          {request.employee
                            ? `${request.employee.firstName} ${request.employee.lastName || ''} (${request.employee.empId})`
                            : 'Unknown User'
                          }
                        </td>
                        <td className="px-6 py-4 text-sm text-[#03396c]">{getRequestTypeName(request)}</td>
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
                              </div>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
                  <br></br>
                  <br></br>
                  <br></br>
                  <br></br>
                  <br></br>
              </table>
            </div>
              {/* Pagination controls */}
              <div className="bg-[#f8fafc] px-6 py-4 flex items-center justify-between border-t border-[#b3cde0]/30 rounded-b-2xl">
                <div className="flex gap-2">
                  <button 
                    className="px-4 py-2 bg-white border border-[#b3cde0]/50 text-[#03396c] rounded-lg hover:bg-[#f8fafc] font-medium transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed" 
                    onClick={() => setPage(p => Math.max(1, p - 1))}
                    disabled={page <= 1}
                  >
                    Previous
                  </button>
                  <button 
                    className="px-4 py-2 bg-white border border-[#b3cde0]/50 text-[#03396c] rounded-lg hover:bg-[#f8fafc] font-medium transition-all duration-200" 
                    onClick={() => setPage(p => p + 1)}
                  >
                    Next
                  </button>
                </div>
                <div className="text-sm text-[#6497b1] font-medium">Page {page}</div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Viewing Staff Modal */}
      {viewingStaff && (
        <div className="fixed inset-0 flex items-center justify-center bg-black bg-opacity-40 z-50">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-lg mx-4 p-0 overflow-hidden">
            <div className="bg-gradient-to-r from-[#005b96] to-[#6497b1] px-6 py-4 flex items-center justify-between">
              <h3 className="text-xl font-bold text-white">Staff Details</h3>
              <button
                className="text-white text-2xl hover:text-gray-200 focus:outline-none"
                onClick={() => setViewingStaff(null)}
                title="Close"
              >✕</button>
            </div>
            <div className="p-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-x-8 gap-y-3 text-sm text-gray-800 mb-6">
                <div><span className="font-semibold text-[#005b96]">Employee ID:</span> <span className="ml-1">{getStaffEmployeeId(viewingStaff)}</span></div>
                <div><span className="font-semibold text-[#005b96]">First Name:</span> <span className="ml-1">{getStaffFirstName(viewingStaff)}</span></div>
                <div><span className="font-semibold text-[#005b96]">Middle Name:</span> <span className="ml-1">{getStaffMiddleName(viewingStaff)}</span></div>
                <div><span className="font-semibold text-[#005b96]">Last Name:</span> <span className="ml-1">{getStaffLastName(viewingStaff)}</span></div>
                <div><span className="font-semibold text-[#005b96]">Full Name:</span> <span className="ml-1">{getStaffName(viewingStaff)}</span></div>
                <div><span className="font-semibold text-[#005b96]">Email:</span> <span className="ml-1">{getStaffEmail(viewingStaff)}</span></div>
                <div><span className="font-semibold text-[#005b96]">Phone:</span> <span className="ml-1">{getStaffPhone(viewingStaff)}</span></div>
                <div><span className="font-semibold text-[#005b96]">Designation:</span> <span className="ml-1">{getStaffDesignation(viewingStaff)}</span></div>
                <div><span className="font-semibold text-[#005b96]">Department:</span> <span className="ml-1">{getStaffDepartment(viewingStaff)}</span></div>
                <div><span className="font-semibold text-[#005b96]">Joining Date:</span> <span className="ml-1">{getStaffJoiningDate(viewingStaff)}</span></div>
                <div><span className="font-semibold text-[#005b96]">Blood Group:</span> <span className="ml-1">{getStaffBloodGroup(viewingStaff)}</span></div>
                <div className="md:col-span-2"><span className="font-semibold text-[#005b96]">Address:</span> <span className="ml-1">{getStaffAddress(viewingStaff)}</span></div>
                <div className="md:col-span-2"><span className="font-semibold text-[#005b96]">Created At:</span> <span className="ml-1">{new Date(viewingStaff.createdAt).toLocaleString()}</span></div>
              </div>
              <div className="flex justify-end gap-3 mt-4">
                <button
                  className="px-5 py-2 bg-gray-200 hover:bg-gray-300 text-gray-800 rounded-lg font-semibold transition-colors"
                  onClick={() => setViewingStaff(null)}
                >Close</button>
                <button
                  className={`px-5 py-2 bg-green-600 hover:bg-green-700 text-white rounded-lg font-semibold transition-colors ${approving === viewingStaff.employeeId ? 'opacity-60' : ''}`}
                  onClick={() => { handleApprove(viewingStaff.employeeId); setViewingStaff(null); }}
                  disabled={approving === viewingStaff.employeeId}
                >{approving === viewingStaff.employeeId ? 'Approving...' : 'Approve'}</button>
                <button
                  className="px-5 py-2 bg-red-600 hover:bg-red-700 text-white rounded-lg font-semibold transition-colors"
                  onClick={() => { setRejecting(viewingStaff.employeeId); setViewingStaff(null); }}
                >Reject</button>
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
            </div>
          </div>
        </div>
      )}

      {/* Reject modal */}
      {rejecting && (
        <div className="fixed inset-0 flex items-center justify-center bg-black bg-opacity-40 z-50">
          <div className="bg-white p-6 rounded shadow-md w-96">
            <h3 className="text-lg font-medium mb-2">
              {viewingRequest ? 'Reject Request' : 'Reject Staff Entry'}
            </h3>
            <p className="text-sm text-gray-600 mb-4">Please provide the reason for rejection.</p>
            <p className="text-sm text-gray-700 mb-2">
              Rejecting: <strong>
                {viewingRequest 
                  ? `${getRequestTypeName(viewingRequest)} - #${rejecting.slice(-8)}`
                  : staff.find(s => s.employeeId === rejecting)?.employeeId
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
    </div>
  )
}
