'use client'

import React, { useEffect, useState } from 'react'
import { getBackendUrl } from '@/lib/config'
import { apiClient } from '@/lib/api'

interface PendingStaff {
  id: string
  employeeId: string
  employee: {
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
  position?: string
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

  // Permissions
  const [canApprove, setCanApprove] = useState(false)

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

      if (user.role === 'superadmin') {
        setCanApprove(true)
        return
      }

      const deptPerms = user.departmentPermissions || []
      const has = (deptPerms || []).some((d: any) => {
        if (!d) return false
        const perms = d.permissions || []
        if (Array.isArray(perms)) return perms.includes('approve_student_data')
        if (typeof perms === 'object') return !!perms['approve_student_data']
        return false
      })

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
        params: { type: requestType, page, limit, employeeType: 'staff' } 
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

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Approvals Dashboard</h1>
        <p className="text-gray-600">Approve or reject pending staff registrations</p>
      </div>

      {error && (
        <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-md">{error}</div>
      )}

      {success && (
        <div className="bg-green-50 border border-green-200 text-green-700 px-4 py-3 rounded-md">{success}</div>
      )}

      {/* Tab Navigation */}
      <div className="border-b border-gray-200">
        <nav className="-mb-px flex space-x-8">
          {[
            { id: 'staff', label: 'Staff Entries', icon: '👔' },
            { id: 'reissue', label: 'Card Reissue', icon: '🔄' },
            { id: 'updates', label: 'Detail Updates', icon: '✏️' }
          ].map(tab => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id as any)}
              className={`flex items-center space-x-2 py-2 px-1 border-b-2 font-medium text-sm ${
                activeTab === tab.id
                  ? 'border-blue-500 text-blue-600'
                  : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
              }`}
            >
              <span>{tab.icon}</span>
              <span>{tab.label}</span>
            </button>
          ))}
        </nav>
      </div>

      {/* Tab Content */}
      {activeTab === 'staff' && (
        <>
          {isLoading ? (
            <div className="text-center py-8">Loading...</div>
          ) : (
            <div className="overflow-x-auto bg-white rounded-md shadow-sm">
              <table className="min-w-full divide-y divide-gray-200">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-4 py-2 text-left">Employee ID</th>
                    <th className="px-4 py-2 text-left">Name</th>
                    <th className="px-4 py-2 text-left">Department</th>
                    <th className="px-4 py-2 text-left">Created At</th>
                    <th className="px-4 py-2 text-left">Actions</th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-100">
                  {staff.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="px-4 py-8 text-center text-gray-500">
                        No pending staff entries
                      </td>
                    </tr>
                  ) : (
                    staff.map(s => (
                      <tr key={s.id}>
                        <td className="px-4 py-2 text-sm text-gray-700">{s.employeeId}</td>
                        <td className="px-4 py-2 text-sm text-gray-700">
                          {s.employee?.userLogin?.firstName} {s.employee?.userLogin?.lastName}
                        </td>
                        <td className="px-4 py-2 text-sm text-gray-700">{s.employee?.department?.name || 'N/A'}</td>
                        <td className="px-4 py-2 text-sm text-gray-700">{new Date(s.createdAt).toLocaleString()}</td>
                        <td className="px-4 py-2 text-sm text-gray-700 space-x-2">
                          <button className="px-3 py-1 bg-blue-600 text-white rounded" onClick={() => setViewingStaff(s)}>View</button>
                          {canApprove && (
                            <>
                              <button
                                className={`px-3 py-1 bg-green-600 text-white rounded ${approving === s.employeeId ? 'opacity-60' : ''}`}
                                onClick={() => handleApprove(s.employeeId)}
                                disabled={approving === s.employeeId}
                              >
                                {approving === s.employeeId ? 'Approving...' : 'Approve'}
                              </button>
                              <button
                                className="px-3 py-1 bg-red-600 text-white rounded"
                                onClick={() => {
                                  setRejecting(s.employeeId)
                                  setRejectReason('')
                                }}
                              >Reject</button>
                            </>
                          )}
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
          )}
        </>
      )}

      {/* Card Requests Tab */}
      {(activeTab === 'reissue' || activeTab === 'updates') && (
        <>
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
                        <td className="px-4 py-3 text-sm text-gray-700 space-x-2">
                          <button 
                            className="px-3 py-1 bg-blue-600 text-white rounded hover:bg-blue-700 transition-colors" 
                            onClick={() => handleViewCardRequest(request)}
                          >View</button>
                          {canApprove && (
                            <>
                              <button
                                className={`px-3 py-1 bg-green-600 text-white rounded hover:bg-green-700 transition-colors ${approving === request.id ? 'opacity-60' : ''}`}
                                onClick={() => handleCardRequestApprove(request.id, request.requestType)}
                                disabled={approving === request.id}
                              >
                                {approving === request.id ? 'Approving...' : 'Approve'}
                              </button>
                              <button
                                className="px-3 py-1 bg-red-600 text-white rounded hover:bg-red-700 transition-colors"
                                onClick={() => {
                                  setRejecting(request.id)
                                  setViewingRequest(request)
                                  setRejectReason('')
                                }}
                              >Reject</button>
                            </>
                          )}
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
        </>
      )}

      {/* Viewing Staff Modal */}
      {viewingStaff && (
        <div className="fixed inset-0 flex items-center justify-center bg-black bg-opacity-40">
          <div className="bg-white p-6 rounded shadow-md w-96 max-w-3xl">
            <h3 className="text-lg font-medium mb-2">Staff Details</h3>
            <div className="text-sm text-gray-700 mb-2">
              <div><strong>Employee ID:</strong> {viewingStaff.employeeId}</div>
              <div><strong>Name:</strong> {viewingStaff.employee?.userLogin?.firstName} {viewingStaff.employee?.userLogin?.lastName}</div>
              <div><strong>Email:</strong> {viewingStaff.employee?.userLogin?.email}</div>
              <div><strong>Phone:</strong> {viewingStaff.employee?.userLogin?.phone}</div>
              <div><strong>Department:</strong> {viewingStaff.employee?.department?.name}</div>
              <div><strong>Position:</strong> {viewingStaff.position || 'N/A'}</div>
              <div><strong>Created At:</strong> {new Date(viewingStaff.createdAt).toLocaleString()}</div>
            </div>
            <div className="flex justify-end space-x-2">
              <button className="px-3 py-1 bg-gray-200 rounded" onClick={() => setViewingStaff(null)}>Close</button>
              {canApprove && (
                <>
                  <button
                    className={`px-3 py-1 bg-green-600 text-white rounded ${approving === viewingStaff.employeeId ? 'opacity-60' : ''}`}
                    onClick={() => { handleApprove(viewingStaff.employeeId); setViewingStaff(null); }}
                    disabled={approving === viewingStaff.employeeId}
                  >{approving === viewingStaff.employeeId ? 'Approving...' : 'Approve'}</button>
                  <button
                    className="px-3 py-1 bg-red-600 text-white rounded"
                    onClick={() => { setRejecting(viewingStaff.employeeId); setViewingStaff(null); }}
                  >Reject</button>
                </>
              )}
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

              {/* Reissue Proof Document */}
              {viewingRequest.requestType === 'reissue' && viewingRequest.proofS3Key && (
                <div className="bg-gradient-to-br from-blue-50 to-cyan-50 rounded-lg p-4 border border-blue-200">
                  <p className="text-sm font-medium text-blue-700 mb-3">Proof Document</p>
                  <div className="flex items-center gap-3">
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
                        href={`${getBackendUrl()}/${viewingRequest.proofS3Key}`}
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

              {viewingRequest.requestType === 'detail_update' && (
                <div className="bg-green-50 p-4 rounded-lg border border-green-200">
                  <h4 className="font-medium text-green-900 mb-3">Update Details</h4>
                  <div className="space-y-2 text-sm">
                    <div><span className="font-medium text-green-700">Update Type:</span> <span className="ml-2 text-green-900 capitalize">{viewingRequest.updateType?.replace('_', ' ')}</span></div>
                  </div>
                </div>
              )}

              {/* Detail Update New Photo */}
              {viewingRequest.requestType === 'detail_update' && viewingRequest.newPhotoS3Key && (
                <div className="bg-gradient-to-br from-green-50 to-emerald-50 rounded-lg p-4 border border-green-200">
                  <p className="text-sm font-medium text-green-700 mb-3">New Photo</p>
                  <div className="flex items-center gap-3">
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
  )
}
