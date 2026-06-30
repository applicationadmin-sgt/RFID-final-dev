'use client'

import React, { useEffect, useState, useRef } from 'react'
import { apiClient } from '@/lib/api'
import { getBackendUrl } from '@/lib/config'

interface PendingStudent {
  id: string
  firstName: string
  middleName?: string
  lastName?: string
  registrationNo: string
  email: string
  phone: string
  address?: string
  bloodGroup?: string
  dataEntryStatus: string
  createdAt: string
  batchStartDate?: string
  expiryDate?: string
  program?: {
    name: string
    department: { name: string, faculty: { name: string } }
  } | null
}

export default function ApproveData() {
  const [activeTab, setActiveTab] = useState<'students' | 'reissue' | 'updates'>('students')
  const [students, setStudents] = useState<PendingStudent[]>([])
  const [cardRequests, setCardRequests] = useState<any[]>([])
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState('')
  const [page, setPage] = useState(1)
  const [limit] = useState(10)

  // Modal states
  const [approving, setApproving] = useState<string | null>(null)
  const [rejecting, setRejecting] = useState<string | null>(null)
  const [rejectReason, setRejectReason] = useState('')
  const [viewingStudent, setViewingStudent] = useState<PendingStudent | null>(null)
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
    if (activeTab === 'students') {
      loadPendingStudents()
    } else if (activeTab === 'reissue' || activeTab === 'updates') {
      loadPendingCardRequests()
    }
    
    checkPermission()
  }, [page, activeTab])

  const checkPermission = async () => {
    try {
      // Prefer calling the profile API so we always get the latest departmentPermissions
      const profileResp = await apiClient.getProfile()
      if (!profileResp || !profileResp.success) {
        console.warn('Profile API returned error or not successful')
        setCanApprove(false)
        return
      }

      const user = profileResp.user
      if (!user) {
        console.warn('No user in profile response')
        setCanApprove(false)
        return
      }

      console.log('User profile:', { role: user.role, deptPerms: user.departmentPermissions })

      // Superadmin always has approve permission
      if (user.role === 'superadmin') {
        console.log('User is superadmin - granting approval permission')
        setCanApprove(true)
        return
      }

      const deptPerms = user.departmentPermissions || []
      console.log('Department permissions to check:', JSON.stringify(deptPerms, null, 2))

      // Look for any department that has approve_student_data permission
      const has = (deptPerms || []).some((d: any) => {
        if (!d) {
          console.log('Skipping null/undefined permission object');
          return false;
        }
        
        console.log('Checking dept permission object:', JSON.stringify(d, null, 2))
        
        // The permissions field can be:
        // 1. A JSON object with keys like "approve_student_data"
        // 2. An empty object {} 
        // 3. An array (legacy format)
        const perms = d.permissions || {}
        console.log('Permissions value:', perms, 'Type:', typeof perms)
        
        let hasApprovePermission = false;
        
        // Check different formats
        if (typeof perms === 'object' && !Array.isArray(perms)) {
          // JSON object format - check for the key directly
          hasApprovePermission = perms['approve_student_data'] === true
          console.log(`Checking object format for approve_student_data: ${hasApprovePermission}`)
        } else if (Array.isArray(perms)) {
          // Array format (legacy) 
          hasApprovePermission = perms.includes('approve_student_data')
          console.log(`Checking array format for approve_student_data: ${hasApprovePermission}`)
        }
        
        console.log(`Final check for ${d.department || 'unknown'}: ${hasApprovePermission}`)
        return hasApprovePermission
      })

      console.log('Final canApprove result:', has)
      setCanApprove(Boolean(has))
    } catch (err) {
      console.error('Error checking permission', err)
      setCanApprove(false)
    }
  }

  const loadPendingStudents = async () => {
    setIsLoading(true)
    setError('')

    try {
      const res = await apiClient.request({ url: '/students/pending-approval', method: 'get', params: { page, limit } })
      if (res && res.success) {
        setStudents(res.data.students || [])
      } else {
        const errorMsg = res.data?.details || res.data?.error || res.error || 'Failed to load pending students'
        setError(errorMsg)
      }
    } catch (err:any) {
      console.error('Error loading pending students', err)
      const errorMsg = err.response?.data?.details || err.response?.data?.error || err.message || 'Failed to load pending students'
      setError(errorMsg)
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
        params: { type: requestType, page, limit } 
      })
      if (res && res.success) {
        setCardRequests(res.data.requests || [])
      } else {
        const errorMsg = res.data?.details || res.data?.error || res.error || 'Failed to load pending requests'
        setError(errorMsg)
      }
    } catch (err:any) {
      console.error('Error loading pending requests', err)
      const errorMsg = err.response?.data?.details || err.response?.data?.error || err.message || 'Failed to load pending requests'
      setError(errorMsg)
    } finally {
      setIsLoading(false)
    }
  }

  const handleApprove = async (id: string) => {
    if (!canApprove) {
      setError('You do not have permission to approve students')
      return
    }

    setApproving(id)
    try {
      const res = await apiClient.request({ url: `/students/${id}/approve`, method: 'post' })
      if (res && res.success) {
        // Refresh list
        setCanApprove(false) // prevent double-approve; will be reset by profile check if still allowed
        loadPendingStudents()
        // show a small success message
        setError('')
        setTimeout(() => setError('Student approved successfully'), 100)
      } else {
        const errorMsg = res.data?.details || res.data?.error || res.error || 'Failed to approve student'
        setError(errorMsg)
      }
    } catch (err:any) {
      console.error('Approve error', err)
      const errorMsg = err.response?.data?.details || err.response?.data?.error || err.message || 'Failed to approve student'
      setError(errorMsg)
    } finally {
      setApproving(null)
    }
  }

  const openRejectModal = (id: string) => {
    setRejecting(id)
    setRejectReason('')
  }

  const handleView = async (id: string) => {
    try {
      setIsLoading(true)
      setError('')
      const res = await apiClient.request({ url: `/students/${id}`, method: 'get' })
      if (res && res.success) {
        setViewingStudent(res.data)
      } else {
        const errorMsg = res.data?.details || res.data?.error || res.error || 'Failed to load student details'
        setError(errorMsg)
      }
    } catch (err:any) {
      console.error('Error loading student details', err)
      const errorMsg = err.response?.data?.details || err.response?.data?.error || err.message || 'Failed to load student details'
      setError(errorMsg)
    } finally {
      setIsLoading(false)
    }
  }

  const submitReject = async () => {
    if (!rejecting) return
    if (!canApprove) {
      setError('You do not have permission to reject students')
      return
    }
    if (!rejectReason.trim()) {
      setError('Please provide a reason for rejection')
      return
    }
    try {
      const res = await apiClient.request({ url: `/students/${rejecting}/reject`, method: 'post', data: { reason: rejectReason } })
      if (res && res.success) {
        setRejecting(null)
        loadPendingStudents()
      } else {
        const errorMsg = res.data?.details || res.data?.error || res.error || 'Failed to reject student'
        setError(errorMsg)
      }
    } catch (err:any) {
      console.error('Reject error', err)
      const errorMsg = err.response?.data?.details || err.response?.data?.error || err.message || 'Failed to reject student'
      setError(errorMsg)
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
        setTimeout(() => setError('Request approved successfully'), 100)
      } else {
        const errorMsg = res.data?.details || res.data?.error || res.error || 'Failed to approve request'
        setError(errorMsg)
      }
    } catch (err:any) {
      console.error('Approve error', err)
      const errorMsg = err.response?.data?.details || err.response?.data?.error || err.message || 'Failed to approve request'
      setError(errorMsg)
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
        setTimeout(() => setError('Request rejected successfully'), 100)
      } else {
        const errorMsg = res.data?.details || res.data?.error || res.error || 'Failed to reject request'
        setError(errorMsg)
      }
    } catch (err:any) {
      console.error('Reject error', err)
      const errorMsg = err.response?.data?.details || err.response?.data?.error || err.message || 'Failed to reject request'
      setError(errorMsg)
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

  return (
    <div className="pt-0 pl-0 pr-2 pb-2 min-h-screen bg-gradient-to-br from-[#f8fafc] via-white to-[#f1f5f9] ">
      <div className="max-w-7xl mx-auto space-y-8 ">
        {/* Header Section */}
        <div className="bg-gradient-to-r from-[#011f4b] to-[#005b96] rounded-2xl p-6 shadow-2xl">
        <div className="flex items-center space-x-3">
          <div className="w-12 h-12 bg-white/20 rounded-xl flex items-center justify-center backdrop-blur-sm">
            <span className="text-2xl">🎓</span>
          </div>
          <div>
            <h1 className="text-3xl font-bold text-white">Approvals Dashboard</h1>
            <p className="text-[#b3cde0] text-sm mt-1">Approve or reject pending requests with comprehensive review capabilities
                      </p>
          </div>
        </div>
      </div>

        {error && (
          <div className={`bg-gradient-to-r ${error.toLowerCase().includes('success') ? 'from-green-50 to-green-100 border-green-200/50 text-green-700' : 'from-red-50 to-red-100 border-red-200/50 text-red-700'} border px-6 py-4 rounded-xl shadow-lg backdrop-blur-sm`}>
            <div className="flex items-center gap-3">
              <div className={`w-2 h-8 ${error.toLowerCase().includes('success') ? 'bg-green-500' : 'bg-red-500'} rounded-full`}></div>
              <span className="font-medium">{error}</span>
            </div>
          </div>
        )}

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

        {/* Tab Content */}
        {activeTab === 'students' && (
          <div className="space-y-6">
            {isLoading ? (
              <div className="text-center py-12">
                <div className="inline-block animate-spin rounded-full h-12 w-12 border-4 border-[#6497b1] border-t-[#005b96]"></div>
                <p className="mt-4 text-[#03396c] font-medium">Loading student entries...</p>
              </div>
            ) : (
              <div className="bg-white/90 backdrop-blur-sm rounded-2xl shadow-xl border border-[#b3cde0]/30 overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="min-w-full">
                    <thead>
                      <tr className="bg-gradient-to-r from-[#011f4b] to-[#03396c]">
                        <th className="px-6 py-4 text-left text-sm font-bold text-white uppercase tracking-wider">Registration No</th>
                        <th className="px-6 py-4 text-left text-sm font-bold text-white uppercase tracking-wider">Name</th>
                        <th className="px-6 py-4 text-left text-sm font-bold text-white uppercase tracking-wider">Program</th>
                        <th className="px-6 py-4 text-left text-sm font-bold text-white uppercase tracking-wider">Created At</th>
                        <th className="px-6 py-4 text-left text-sm font-bold text-white uppercase tracking-wider">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#b3cde0]/20">
                      {students.length === 0 ? (
                        <tr>
                          <td colSpan={5} className="px-6 py-12 text-center text-[#03396c]">
                            <div className="flex flex-col items-center space-y-4">
                              <div className="w-16 h-16 bg-[#b3cde0]/30 rounded-full flex items-center justify-center">
                                <svg className="w-8 h-8 text-[#6497b1]" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" /></svg>
                              </div>
                              <p className="text-lg font-medium">No pending student entries found</p>
                            </div>
                          </td>
                        </tr>
                      ) : (
                        students.map(student => (
                          <tr
                            key={student.id}
                            className="hover:bg-[#f8fafc] transition-colors duration-200 cursor-pointer"
                            onClick={() => handleView(student.id)}
                            onKeyDown={(e) => {
                              if (e.key === 'Enter' || e.key === ' ') {
                                e.preventDefault()
                                handleView(student.id)
                              }
                            }}
                            tabIndex={0}
                            role="button"
                            aria-label={`View details for ${student.firstName} ${student.lastName || ''}`}
                          >
                            <td className="px-6 py-4 text-sm font-medium text-[#011f4b]">{student.registrationNo}</td>
                            <td className="px-6 py-4 text-sm text-[#03396c]">{student.firstName} {student.middleName || ''} {student.lastName || ''}</td>
                            <td className="px-6 py-4 text-sm text-[#03396c]">
                              <div className="space-y-1">
                                <div className="font-medium">{student.program?.name}</div>
                                <div className="text-xs text-[#6497b1]">{student.program?.department?.name} • {student.program?.department?.faculty?.name}</div>
                              </div>
                            </td>
                            <td className="px-6 py-4 text-sm text-[#03396c]">{new Date(student.createdAt).toLocaleString()}</td>
                            <td className="px-6 py-4 text-sm relative">
                              <div className="relative inline-block">
                                <button 
                                  className="px-4 py-2 bg-gradient-to-r from-[#005b96] to-[#6497b1] hover:from-[#6497b1] hover:to-[#b3cde0] text-white rounded-lg font-medium transition-all duration-200 transform hover:scale-105 flex items-center gap-2" 
                                  onClick={(e) => {
                                    e.stopPropagation()
                                    setOpenActionMenu(openActionMenu === student.id ? null : student.id)
                                  }}
                                >
                                  Take Action
                                  <svg className={`w-4 h-4 transition-transform ${openActionMenu === student.id ? 'rotate-180' : ''}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                                  </svg>
                                </button>
                                
                                {openActionMenu === student.id && (
                                  <div className="absolute right-0 mt-2 w-48 bg-white rounded-xl shadow-2xl border border-[#b3cde0]/30 z-50 overflow-hidden" onClick={(e) => e.stopPropagation()}>
                                    <button
                                      className="w-full px-4 py-3 text-left text-sm text-[#03396c] hover:bg-[#f8fafc] transition-colors flex items-center gap-2 border-b border-[#b3cde0]/20"
                                      onClick={() => {
                                        handleView(student.id)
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
                                          className={`w-full px-4 py-3 text-left text-sm text-green-700 hover:bg-green-50 transition-colors flex items-center gap-2 border-b border-[#b3cde0]/20 ${approving === student.id ? 'opacity-60 cursor-not-allowed' : ''}`}
                                          onClick={() => {
                                            handleApprove(student.id)
                                            setOpenActionMenu(null)
                                          }}
                                          disabled={approving === student.id}
                                        >
                                          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                                          </svg>
                                          {approving === student.id ? 'Approving...' : 'Approve'}
                                        </button>
                                        <button
                                          className="w-full px-4 py-3 text-left text-sm text-red-700 hover:bg-red-50 transition-colors flex items-center gap-2"
                                          onClick={() => {
                                            openRejectModal(student.id)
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
                {/* Pagination controls */}
                <div className="px-6 py-4 bg-gradient-to-r from-[#f8fafc] to-[#f1f5f9] border-t border-[#b3cde0]/30 flex items-center justify-between">
                  <div className="flex items-center space-x-3">
                    <button 
                      className="px-4 py-2 bg-white hover:bg-[#f8fafc] border border-[#b3cde0]/50 rounded-lg text-sm font-medium text-[#03396c] transition-all duration-200 transform hover:scale-105 disabled:opacity-50 disabled:cursor-not-allowed" 
                      onClick={() => setPage(p => Math.max(1, p-1))}
                      disabled={page <= 1}
                    >
                      Previous
                    </button>
                    <button 
                      className="px-4 py-2 bg-white hover:bg-[#f8fafc] border border-[#b3cde0]/50 rounded-lg text-sm font-medium text-[#03396c] transition-all duration-200 transform hover:scale-105" 
                      onClick={() => setPage(p => p+1)}
                    >
                      Next
                    </button>
                  </div>
                  <div className="text-sm font-medium text-[#03396c] bg-white px-3 py-1 rounded-lg border border-[#b3cde0]/30">
                    Page {page}
                  </div>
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
              <div className="text-center py-12">
                <div className="inline-block animate-spin rounded-full h-12 w-12 border-4 border-[#6497b1] border-t-[#005b96]"></div>
                <p className="mt-4 text-[#03396c] font-medium">Loading {activeTab === 'reissue' ? 'reissue' : 'update'} requests...</p>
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
                        <th className="px-6 py-4 text-left text-sm font-bold text-white uppercase tracking-wider">Payment</th>
                        <th className="px-6 py-4 text-left text-sm font-bold text-white uppercase tracking-wider">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#b3cde0]/20">
                      {cardRequests.length === 0 ? (
                        <tr>
                          <td colSpan={6} className="px-6 py-12 text-center text-[#03396c]">
                            <div className="flex flex-col items-center space-y-4">
                              <div className="w-16 h-16 bg-[#b3cde0]/30 rounded-full flex items-center justify-center">
                                {activeTab === 'reissue' ? (
                                  <svg className="w-8 h-8 text-[#6497b1]" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" /></svg>
                                ) : (
                                  <svg className="w-8 h-8 text-[#6497b1]" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" /></svg>
                                )}
                              </div>
                              <p className="text-lg font-medium">No pending {activeTab === 'reissue' ? 'reissue' : 'update'} requests found</p>
                            </div>
                          </td>
                        </tr>
                      ) : (
                        cardRequests.map(request => (
                          <tr
                            key={request.id}
                            className="hover:bg-[#f8fafc] transition-colors duration-200 cursor-pointer"
                            onClick={() => handleViewCardRequest(request)}
                            onKeyDown={(e) => {
                              if (e.key === 'Enter' || e.key === ' ') {
                                e.preventDefault()
                                handleViewCardRequest(request)
                              }
                            }}
                            tabIndex={0}
                            role="button"
                            aria-label={`View request ${request.id.slice(-8)}`}
                          >
                            <td className="px-6 py-4 text-sm font-medium text-[#011f4b]">
                              <div className="flex items-center space-x-2">
                                <div className="w-2 h-8 bg-gradient-to-b from-[#005b96] to-[#6497b1] rounded-full"></div>
                                <span>#{request.id.slice(-8)}</span>
                              </div>
                            </td>
                            <td className="px-6 py-4 text-sm text-[#03396c]">
                              <div className="space-y-1">
                                <div className="font-medium">
                                  {request.student 
                                    ? `${request.student.firstName} ${request.student.lastName || ''}`
                                    : request.employee
                                    ? `${request.employee.firstName} ${request.employee.lastName || ''}`
                                    : 'Unknown User'
                                  }
                                </div>
                                <div className="text-xs text-[#6497b1]">
                                  {request.student?.registrationNo || request.employee?.empId || 'N/A'}
                                </div>
                              </div>
                            </td>
                            <td className="px-6 py-4 text-sm text-[#03396c]">
                              <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-medium bg-[#b3cde0]/30 text-[#011f4b]">
                                {getRequestTypeName(request)}
                              </span>
                            </td>
                            <td className="px-6 py-4 text-sm text-[#03396c]">{formatDate(request.createdAt)}</td>
                            <td className="px-6 py-4 text-sm text-[#03396c]">
                              <span className={`inline-flex items-center px-3 py-1 rounded-full text-xs font-medium ${
                                request.requestType === 'reissue' && request.paymentAmount 
                                  ? 'bg-yellow-100 text-yellow-800' 
                                  : 'bg-green-100 text-green-800'
                              }`}>
                                {request.requestType === 'reissue' && request.paymentAmount 
                                  ? `₹${request.paymentAmount} ${request.isPaid ? '(Required)' : '(Free)'}`
                                  : 'Free'
                                }
                              </span>
                            </td>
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
                        className="px-4 py-2 bg-white hover:bg-[#f8fafc] border border-[#b3cde0]/50 rounded-lg text-sm font-medium text-[#03396c] transition-all duration-200 transform hover:scale-105" 
                        onClick={() => setPage(p => p + 1)}
                      >
                        Next
                      </button>
                    </div>
                    <div className="text-sm font-medium text-[#03396c] bg-white px-3 py-1 rounded-lg border border-[#b3cde0]/30">
                      Page {page}
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}

        {/* Card Request Details Modal */}
        {viewingRequest && (
          <div className="fixed inset-0 flex items-center justify-center bg-black/40 backdrop-blur-sm z-50">
            <div className="bg-white/95 backdrop-blur-lg p-8 rounded-2xl shadow-2xl w-full max-w-4xl mx-4 max-h-[90vh] overflow-y-auto border border-[#b3cde0]/50">
              <div className="flex justify-between items-center mb-8">
                <h3 className="text-2xl font-bold text-[#011f4b] flex items-center gap-3">
                  <div className="w-2 h-8 bg-gradient-to-b from-[#005b96] to-[#6497b1] rounded-full"></div>
                  {viewingRequest.requestType === 'reissue' ? 'Card Reissue' : 'Detail Update'} Request Details
                </h3>
                <button 
                  className="text-[#03396c] hover:text-[#011f4b] bg-[#b3cde0]/20 hover:bg-[#b3cde0]/40 p-2 rounded-xl transition-all duration-200"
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
            
              <div className="space-y-6">
                {/* Request Information */}
                <div className="bg-gradient-to-br from-[#f8fafc] to-[#f1f5f9] p-6 rounded-xl border border-[#b3cde0]/30">
                  <h4 className="font-bold text-[#011f4b] mb-4 flex items-center gap-2">
                    <span className="w-1.5 h-6 bg-[#005b96] rounded-full"></span>
                    Request Information
                  </h4>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
                    <div>
                      <span className="font-semibold text-[#03396c]">Request ID:</span>
                      <span className="ml-2 text-[#011f4b] font-medium">#{viewingRequest.id.slice(-8)}</span>
                    </div>
                    <div>
                      <span className="font-semibold text-[#03396c]">Type:</span>
                      <span className="ml-2 text-[#011f4b]">{getRequestTypeName(viewingRequest)}</span>
                    </div>
                    <div>
                      <span className="font-semibold text-[#03396c]">Submitted At:</span>
                      <span className="ml-2 text-[#011f4b]">{formatDate(viewingRequest.createdAt)}</span>
                    </div>
                    <div>
                      <span className="font-semibold text-[#03396c]">Status:</span>
                      <span className="ml-2 text-[#011f4b] capitalize">{viewingRequest.status}</span>
                    </div>
                  </div>
                </div>

                {/* Applicant Information */}
                <div className="bg-gradient-to-br from-[#f8fafc] to-[#f1f5f9] p-6 rounded-xl border border-[#b3cde0]/30">
                  <h4 className="font-bold text-[#011f4b] mb-4 flex items-center gap-2">
                    <span className="w-1.5 h-6 bg-[#6497b1] rounded-full"></span>
                    Applicant Information
                  </h4>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
                    <div>
                      <span className="font-semibold text-[#03396c]">Name:</span>
                      <span className="ml-2 text-[#011f4b]">
                        {viewingRequest.student 
                          ? `${viewingRequest.student.firstName} ${viewingRequest.student.lastName || ''}`
                          : viewingRequest.employee
                          ? `${viewingRequest.employee.firstName} ${viewingRequest.employee.lastName || ''}`
                          : 'Unknown User'
                        }
                      </span>
                    </div>
                    <div>
                      <span className="font-semibold text-[#03396c]">ID:</span>
                      <span className="ml-2 text-[#011f4b]">
                        {viewingRequest.student?.registrationNo || viewingRequest.employee?.empId || 'N/A'}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Request Specific Details */}
                {viewingRequest.requestType === 'reissue' && (
                  <div className="bg-gradient-to-br from-blue-50 to-[#f8fafc] p-6 rounded-xl border border-blue-200/50">
                    <h4 className="font-bold text-blue-900 mb-4 flex items-center gap-2">
                      <span className="w-1.5 h-6 bg-blue-600 rounded-full"></span>
                      Reissue Details
                    </h4>
                    <div className="space-y-3 text-sm">
                      <div>
                        <span className="font-semibold text-blue-700">Reason:</span>
                        <span className="ml-2 text-blue-900">{viewingRequest.reason}</span>
                      </div>
                      {viewingRequest.paymentAmount && (
                        <div>
                          <span className="font-semibold text-blue-700">Payment:</span>
                          <span className="ml-2 text-blue-900">₹{viewingRequest.paymentAmount}</span>
                        </div>
                      )}
                      {viewingRequest.proofS3Key && (
                        <div>
                          <span className="font-semibold text-blue-700">Proof Document:</span>
                          <div className="mt-2">
                            {viewingRequest.proofS3Key.match(/\.(jpg|jpeg|png|gif|webp)$/i) ? (
                              <div className="flex-1">
                                <a 
                                  href={`${getBackendUrl()}/${viewingRequest.proofS3Key}`}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="block"
                                >
                                  <img 
                                    src={`${getBackendUrl()}/${viewingRequest.proofS3Key}`}
                                    alt="Proof document"
                                    className="w-full max-w-md rounded-lg border-2 border-blue-200 hover:border-blue-400 transition-colors cursor-pointer"
                                  />
                                </a>
                                <p className="text-xs text-blue-600 mt-2">📎 {viewingRequest.proofFileName}</p>
                              </div>
                            ) : (
                              <a 
                                href={`http://localhost:5000/${viewingRequest.proofS3Key}`}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
                              >
                                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                                </svg>
                                Download {viewingRequest.proofFileName}
                              </a>
                            )}
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                )}

                {viewingRequest.requestType === 'detail_update' && (
                  <div className="bg-gradient-to-br from-green-50 to-[#f8fafc] p-6 rounded-xl border border-green-200/50">
                    <h4 className="font-bold text-green-900 mb-4 flex items-center gap-2">
                      <span className="w-1.5 h-6 bg-green-600 rounded-full"></span>
                      Update Details
                    </h4>
                    <div className="space-y-3 text-sm">
                      <div>
                        <span className="font-semibold text-green-700">Update Type:</span>
                        <span className="ml-2 text-green-900 capitalize">{viewingRequest.updateType?.replace('_', ' ')}</span>
                      </div>
                      {viewingRequest.newData && Object.keys(viewingRequest.newData).length > 0 && (
                        <div>
                          <span className="font-semibold text-green-700">New Information:</span>
                          <div className="mt-2 p-4 bg-white rounded-lg border border-green-200/30">
                            <pre className="text-sm text-green-800">{JSON.stringify(viewingRequest.newData, null, 2)}</pre>
                          </div>
                        </div>
                      )}
                      {viewingRequest.newPhotoS3Key && (
                        <div>
                          <span className="font-semibold text-green-700">New Photo:</span>
                          <div className="mt-2">
                            <a 
                              href={`${getBackendUrl()}/${viewingRequest.newPhotoS3Key}`}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="block"
                            >
                              <img 
                                src={`${getBackendUrl()}/${viewingRequest.newPhotoS3Key}`}
                                alt="New photo"
                                className="w-full max-w-xs rounded-lg border-2 border-green-200 hover:border-green-400 transition-colors cursor-pointer"
                              />
                            </a>
                            <p className="text-xs text-green-600 mt-2">📷 {viewingRequest.newPhotoFileName}</p>
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                )}
              </div>

              <div className="flex justify-end space-x-4 mt-8 pt-6 border-t border-[#b3cde0]/30">
                <button 
                  className="px-6 py-3 bg-[#b3cde0]/30 hover:bg-[#b3cde0]/50 text-[#03396c] rounded-xl font-semibold transition-all duration-200 transform hover:scale-105 border border-[#b3cde0]/50" 
                  onClick={() => {
                    setViewingRequest(null)
                  }}
                >
                  Close
                </button>
                {canApprove && viewingRequest.status === 'pending' && (
                  <>
                    <button
                      className={`px-6 py-3 bg-gradient-to-r from-green-600 to-green-700 hover:from-green-700 hover:to-green-800 text-white rounded-xl font-semibold transition-all duration-200 transform hover:scale-105 shadow-lg ${approving === viewingRequest.id ? 'opacity-60 cursor-not-allowed' : ''}`}
                      onClick={() => {
                        handleCardRequestApprove(viewingRequest.id, viewingRequest.requestType)
                        setViewingRequest(null)
                      }}
                      disabled={approving === viewingRequest.id}
                    >
                      {approving === viewingRequest.id ? 'Approving...' : 'Approve'}
                    </button>
                    <button
                      className="px-6 py-3 bg-gradient-to-r from-red-600 to-red-700 hover:from-red-700 hover:to-red-800 text-white rounded-xl font-semibold transition-all duration-200 transform hover:scale-105 shadow-lg"
                      onClick={() => {
                        console.log('Opening reject modal for request:', viewingRequest.id)
                        setRejecting(viewingRequest.id)
                        setRejectReason('')
                      }}
                    >
                      Reject
                    </button>
                  </>
                )}
              </div>
            </div>
          </div>
        )}

        {/* Student Details Modal */}
        {viewingStudent && (
          <div className="fixed inset-0 flex items-center justify-center bg-black/40 backdrop-blur-sm z-50">
            <div className="bg-white/95 backdrop-blur-lg p-8 rounded-2xl shadow-2xl w-full max-w-2xl mx-4 border border-[#b3cde0]/50">
              <h3 className="text-2xl font-bold text-[#011f4b] mb-6 flex items-center gap-3">
                <div className="w-2 h-8 bg-gradient-to-b from-[#005b96] to-[#6497b1] rounded-full"></div>
                Student Details
              </h3>
              <div className="space-y-4 text-sm">
                <div className="bg-gradient-to-br from-[#f8fafc] to-[#f1f5f9] p-4 rounded-xl border border-[#b3cde0]/30">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div><span className="font-semibold text-[#03396c]">Registration No:</span> <span className="text-[#011f4b]">{viewingStudent.registrationNo}</span></div>
                    <div><span className="font-semibold text-[#03396c]">Name:</span> <span className="text-[#011f4b]">{viewingStudent.firstName} {viewingStudent.middleName || ''} {viewingStudent.lastName || ''}</span></div>
                    <div><span className="font-semibold text-[#03396c]">Email:</span> <span className="text-[#011f4b]">{viewingStudent.email}</span></div>
                    <div><span className="font-semibold text-[#03396c]">Phone:</span> <span className="text-[#011f4b]">{viewingStudent.phone}</span></div>
                    <div><span className="font-semibold text-[#03396c]">Blood Group:</span> <span className="text-[#011f4b]">{viewingStudent.bloodGroup || '-'}</span></div>
                    <div><span className="font-semibold text-[#03396c]">Address:</span> <span className="text-[#011f4b]">{viewingStudent.address || '-'}</span></div>
                    <div><span className="font-semibold text-[#03396c]">Program:</span> <span className="text-[#011f4b]">{viewingStudent.program?.name}</span></div>
                    <div><span className="font-semibold text-[#03396c]">Department:</span> <span className="text-[#011f4b]">{viewingStudent.program?.department?.name}</span></div>
                    <div><span className="font-semibold text-[#03396c]">Faculty:</span> <span className="text-[#011f4b]">{viewingStudent.program?.department?.faculty?.name}</span></div>
                    <div><span className="font-semibold text-[#03396c]">Batch Start Date:</span> <span className="text-[#011f4b]">{viewingStudent.batchStartDate || '-'}</span></div>
                    <div><span className="font-semibold text-[#03396c]">Expiry Date:</span> <span className="text-[#011f4b]">{viewingStudent.expiryDate || '-'}</span></div>
                    <div><span className="font-semibold text-[#03396c]">Created At:</span> <span className="text-[#011f4b]">{new Date(viewingStudent.createdAt).toLocaleString()}</span></div>
                  </div>
                </div>
              </div>
              <div className="flex justify-end space-x-4 mt-8">
                <button 
                  className="px-6 py-3 bg-[#b3cde0]/30 hover:bg-[#b3cde0]/50 text-[#03396c] rounded-xl font-semibold transition-all duration-200 transform hover:scale-105 border border-[#b3cde0]/50" 
                  onClick={() => setViewingStudent(null)}
                >
                  Close
                </button>
                {canApprove && (
                  <>
                    <button
                      className={`px-6 py-3 bg-gradient-to-r from-green-600 to-green-700 hover:from-green-700 hover:to-green-800 text-white rounded-xl font-semibold transition-all duration-200 transform hover:scale-105 shadow-lg ${approving === viewingStudent.id ? 'opacity-60 cursor-not-allowed' : ''}`}
                      onClick={() => { handleApprove(viewingStudent.id); setViewingStudent(null); }}
                      disabled={approving === viewingStudent.id}
                    >
                      {approving === viewingStudent.id ? 'Approving...' : 'Approve'}
                    </button>
                    <button
                      className="px-6 py-3 bg-gradient-to-r from-red-600 to-red-700 hover:from-red-700 hover:to-red-800 text-white rounded-xl font-semibold transition-all duration-200 transform hover:scale-105 shadow-lg"
                      onClick={() => { openRejectModal(viewingStudent.id); setViewingStudent(null); }}
                    >
                      Reject
                    </button>
                  </>
                )}
              </div>
            </div>
          </div>
        )}

        {/* Reject Modal */}
        {rejecting && (
          <div className="fixed inset-0 flex items-center justify-center bg-black/40 backdrop-blur-sm z-50">
            <div className="bg-white/95 backdrop-blur-lg p-8 rounded-2xl shadow-2xl w-full max-w-md mx-4 border border-[#b3cde0]/50">
              <h3 className="text-2xl font-bold text-[#011f4b] mb-6 flex items-center gap-3">
                <div className="w-2 h-8 bg-gradient-to-b from-red-500 to-red-600 rounded-full"></div>
                {viewingRequest ? 'Reject Request' : 'Reject Student Entry'}
              </h3>
              <div className="space-y-4">
                <p className="text-sm text-[#03396c]/80">Please provide the reason for rejection.</p>
                <div className="bg-gradient-to-br from-[#f8fafc] to-[#f1f5f9] p-4 rounded-xl border border-[#b3cde0]/30">
                  <p className="text-sm text-[#03396c] mb-2">
                    <span className="font-semibold">Rejecting:</span>
                    <span className="ml-2 text-[#011f4b] font-medium">
                      {viewingRequest 
                        ? `${getRequestTypeName(viewingRequest)} - #${rejecting.slice(-8)}`
                        : students.find(s => s.id === rejecting)?.registrationNo
                      }
                    </span>
                  </p>
                </div>
                <textarea 
                  className="w-full border border-[#b3cde0]/50 rounded-xl p-4 text-[#011f4b] placeholder-[#6497b1] focus:ring-2 focus:ring-[#005b96] focus:border-[#005b96] transition-all duration-200" 
                  value={rejectReason} 
                  onChange={(e) => setRejectReason(e.target.value)}
                  placeholder="Enter reason for rejection..."
                  rows={4}
                  autoFocus
                />
              </div>
              <div className="flex justify-end space-x-4 mt-8">
                <button 
                  className="px-6 py-3 bg-[#b3cde0]/30 hover:bg-[#b3cde0]/50 text-[#03396c] rounded-xl font-semibold transition-all duration-200 transform hover:scale-105 border border-[#b3cde0]/50" 
                  onClick={() => {
                    console.log('Cancel reject')
                    setRejecting(null)
                    setRejectReason('')
                  }}
                >
                  Cancel
                </button>
                <button 
                  className="px-6 py-3 bg-gradient-to-r from-red-600 to-red-700 hover:from-red-700 hover:to-red-800 disabled:from-gray-400 disabled:to-gray-500 text-white rounded-xl font-semibold transition-all duration-200 transform hover:scale-105 shadow-lg disabled:transform-none" 
                  onClick={viewingRequest ? handleCardRequestReject : submitReject}
                  disabled={!rejectReason.trim()}
                >
                  Reject
                </button>
              </div>
            </div>
          </div>
        )}

      </div>
    </div>
  )
}
