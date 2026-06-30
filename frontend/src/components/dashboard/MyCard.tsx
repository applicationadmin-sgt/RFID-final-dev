'use client'

import React, { useEffect, useState } from 'react'
import { getBackendUrl } from '@/lib/config'
import { apiClient } from '@/lib/api'

interface CardInfo {
  id: string
  cardHolderType: string
  rfidUid: string
  issuedAt: string
  expiresAt: string
  status: string
  holderInfo: {
    name: string
    registrationNo?: string
    empId?: string
    email: string
    phone: string
    photoPath?: string
    bloodGroup?: string
    program?: string
    department?: string
    faculty?: string
    section?: string
    batch?: string
    designation?: string
    joinDate?: string
    validTill: string
  }
}

interface ReissueRequest {
  id: string
  reason: string
  reasonCode: string
  isPaid: boolean
  paymentAmount: number
  paymentStatus: string
  status: string
  createdAt: string
  proofFileName?: string
}

interface DetailUpdateRequest {
  id: string
  updateType: string
  oldData: any
  newData: any
  status: string
  createdAt: string
  newPhotoFileName?: string
}

interface RequestHistoryItem {
  id: string
  requestType: 'reissue' | 'detail_update'
  status: string
  createdAt: string
  approvedAt?: string
  rejectedAt?: string
  rejectionReason?: string
  // Reissue specific
  reason?: string
  reasonCode?: string
  paymentAmount?: number
  cardPrinted?: boolean  // Whether the reissued card has been printed
  proofS3Key?: string  // Path to uploaded proof file
  proofFileName?: string  // Original filename of proof
  // Detail update specific
  updateType?: string
  newPhotoS3Key?: string  // Path to uploaded new photo
  newPhotoFileName?: string  // Original filename of new photo
}

export default function MyCard() {
  const [activeTab, setActiveTab] = useState<'view' | 'reissue' | 'update' | 'history'>('view')
  const [card, setCard] = useState<CardInfo | null>(null)
  const [requestHistory, setRequestHistory] = useState<RequestHistoryItem[]>([])
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [selectedRequest, setSelectedRequest] = useState<RequestHistoryItem | null>(null)
  const [showDetailsModal, setShowDetailsModal] = useState(false)

  // Confidential info masking: show even-indexed chars, always show last 2 chars
  const maskInfo = (value: string | undefined | null): string => {
    if (!value) return '';
    const s = String(value);
    const n = s.length;
    if (n <= 2) return s;
    const parts: string[] = [];
    let i = 0;
    while (i < n - 2) {
      parts.push(s[i]);
      i++;
      if (i < n - 2) {
        parts.push('*');
        i++;
      }
    }
    if (parts.length > 0 && parts[parts.length - 1] !== '*') {
      parts.push('*');
    }
    parts.push(s[n - 2]);
    parts.push(s[n - 1]);
    return parts.join('');
  };

  // Helper function to get photo URL and prevent double slashes
  const getPhotoUrl = (photoPath: string | undefined) => {
    if (!photoPath) return ''
    const cleanPath = photoPath.startsWith('/') ? photoPath.substring(1) : photoPath
    return `${getBackendUrl()}/${cleanPath}`
  }

  // Helper function to get photo path for different card holder types
  const getCardHolderPhoto = () => {
    if (!card) return '';
    
    // The backend returns photoPath directly in holderInfo for all types (students, faculty, staff)
    const photoPath = (card.holderInfo as any)?.photoPath;
    if (photoPath && typeof photoPath === 'string' && photoPath.trim() !== '') {
      return photoPath;
    }
    
    return '';
  }

  // Reissue form state
  const [reissueForm, setReissueForm] = useState({
    reasonCode: '',
    description: '',
    proofFile: null as File | null
  })

  // Update details form state
  const [updateForm, setUpdateForm] = useState({
    updateType: 'contact_info',
    contactNumber: '',
    email: '',
    address: '',
    emergencyContact: '',
    newPhoto: null as File | null
  })

  // Modal states
  const [showReasonModal, setShowReasonModal] = useState(false)
  const [selectedRequestReason, setSelectedRequestReason] = useState<string>('')

  // Local color palette for this page (keeps changes scoped here)
  const palette = {
    primary1: '#dd6e42', // warm orange
    accent1: '#e8dab2',
    primary2: '#4f6d7a', // deep teal
    paleBlue: '#c0d6df',
    neutral: '#eaeaea'
  }

  const reasonOptions = [
    { code: 'broken', label: 'Broken', isPaid: true, amount: 100 },
    { code: 'lost', label: 'Lost', isPaid: true, amount: 100 },
    { code: 'faded', label: 'Faded', isPaid: false, amount: 0 },
    { code: 'info_update', label: 'Info Update', isPaid: true, amount: 50 },
    { code: 'designation_change', label: 'Designation Change', isPaid: false, amount: 0 },
    { code: 'validity_expired', label: 'Validity Expired', isPaid: true, amount: 100 }
  ]

  useEffect(() => {
    loadCardData()
    if (activeTab === 'history') {
      loadRequestHistory()
    }
  }, [activeTab])

  const loadCardData = async () => {
    setIsLoading(true)
    setError('')
    
    try {
      const res = await apiClient.request({ url: '/card-management/my-card', method: 'get' })
      if (res && res.success) {
        setCard(res.data.card)
      } else {
        setError(res.error || 'Failed to load card data')
      }
    } catch (err: any) {
      console.error('Error loading card data:', err)
      setError(err.message || 'Failed to load card data')
    } finally {
      setIsLoading(false)
    }
  }

  const loadRequestHistory = async () => {
    setIsLoading(true)
    setError('')
    
    try {
      const res = await apiClient.request({ url: '/card-management/request-history', method: 'get' })
      if (res && res.success) {
        setRequestHistory(res.data.requests || [])
      } else {
        setError(res.error || 'Failed to load request history')
      }
    } catch (err: any) {
      console.error('Error loading request history:', err)
      setError(err.message || 'Failed to load request history')
    } finally {
      setIsLoading(false)
    }
  }

  const checkActiveRequests = async (requestType: 'reissue' | 'update') => {
    try {
      const res = await apiClient.request({ url: '/card-management/request-history', method: 'get' })
      if (res && res.success) {
        const activeRequests = (res.data.requests || []).filter((req: RequestHistoryItem) => {
          const isTargetType = requestType === 'reissue' ? req.requestType === 'reissue' : req.requestType === 'detail_update'
          const isActive = req.status === 'pending'
          return isTargetType && isActive
        })
        return activeRequests.length > 0
      }
    } catch (err) {
      console.error('Error checking active requests:', err)
    }
    return false
  }

  const handleReissueSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setIsLoading(true)
    setError('')
    setSuccess('')

    if (!reissueForm.reasonCode) {
      setError('Please select a reason for reissue')
      setIsLoading(false)
      return
    }

    const hasActiveReissue = await checkActiveRequests('reissue')
    if (hasActiveReissue) {
      setError('You already have an active Reissue Request. Please wait for it to be resolved before submitting a new one.')
      setIsLoading(false)
      return
    }

    try {
      // Create FormData for file upload
      const formData = new FormData()
      formData.append('reasonCode', reissueForm.reasonCode)
      formData.append('reason', reasonOptions.find(r => r.code === reissueForm.reasonCode)?.label || '')
      formData.append('description', reissueForm.description)
      if (reissueForm.proofFile) {
        formData.append('proofFile', reissueForm.proofFile)
      }

      const res = await apiClient.request({
        url: '/card-management/reissue-request',
        method: 'post',
        data: formData,
        headers: {
          'Content-Type': 'multipart/form-data'
        }
      })

      if (res && res.success) {
        setSuccess('Reissue request submitted successfully')
        setReissueForm({ reasonCode: '', description: '', proofFile: null })
        // Clear file input
        const fileInput = document.getElementById('proof-file') as HTMLInputElement
        if (fileInput) fileInput.value = ''
      } else {
        setError(res.error || 'Failed to submit reissue request')
      }
    } catch (err: any) {
      console.error('Error submitting reissue request:', err)
      setError(err.message || 'Failed to submit reissue request')
    } finally {
      setIsLoading(false)
    }
  }

  const handleUpdateSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setIsLoading(true)
    setError('')
    setSuccess('')

    const hasActiveUpdate = await checkActiveRequests('update')
    if (hasActiveUpdate) {
      setError('You already have an active Update Details Request. Please wait for it to be resolved before submitting a new one.')
      setIsLoading(false)
      return
    }

    try {
      const oldData = card?.holderInfo || {}
      const newData = {
        contactNumber: updateForm.contactNumber || (oldData as any).phone,
        email: updateForm.email || (oldData as any).email,
        address: updateForm.address,
        emergencyContact: updateForm.emergencyContact
      }

      // Create FormData for file upload
      const formData = new FormData()
      formData.append('updateType', updateForm.updateType)
      formData.append('oldData', JSON.stringify(oldData))
      formData.append('newData', JSON.stringify(newData))
      if (updateForm.newPhoto) {
        formData.append('newPhoto', updateForm.newPhoto)
      }

      const res = await apiClient.request({
        url: '/card-management/detail-update-request',
        method: 'post',
        data: formData,
        headers: {
          'Content-Type': 'multipart/form-data'
        }
      })

      if (res && res.success) {
        setSuccess('Update request submitted successfully')
        setUpdateForm({
          updateType: 'contact_info',
          contactNumber: '',
          email: '',
          address: '',
          emergencyContact: '',
          newPhoto: null
        })
        // Clear file input
        const fileInput = document.getElementById('update-photo') as HTMLInputElement
        if (fileInput) fileInput.value = ''
      } else {
        setError(res.error || 'Failed to submit update request')
      }
    } catch (err: any) {
      console.error('Error submitting update request:', err)
      setError(err.message || 'Failed to submit update request')
    } finally {
      setIsLoading(false)
    }
  }

  const selectedReason = reasonOptions.find(r => r.code === reissueForm.reasonCode)

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'approved': return 'text-green-600 bg-green-50'
      case 'rejected': return 'text-red-600 bg-red-50'
      case 'completed': return `text-[${palette.primary2}] bg-[${palette.paleBlue}]`
      case 'pending': return 'text-yellow-600 bg-yellow-50'
      default: return 'text-gray-600 bg-gray-50'
    }
  }

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString()
  }

  const formatDateTime = (dateString: string) => {
    return new Date(dateString).toLocaleString()
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-[#f8fafc] via-[#f1f5f9] to-[#e2e8f0] p-6">
      <div className="max-w-7xl mx-auto space-y-8">
        {/* Header */}
        

        {error && !error.includes('You already have an active Reissue Request') && !error.includes('You already have an active Update Details Request') && (
          <div className="bg-red-50/90 backdrop-blur-sm border-2 border-red-200 rounded-2xl p-6 flex items-center gap-4">
            <div className="w-12 h-12 bg-red-100 rounded-2xl flex items-center justify-center flex-shrink-0">
              <span className="text-red-500 text-2xl">⚠️</span>
            </div>
            <div>
              <h3 className="font-bold text-red-800 mb-1">Error</h3>
              <p className="text-red-700">{error}</p>
            </div>
          </div>
        )}

        {success && (
          <div className="bg-green-50/90 backdrop-blur-sm border-2 border-green-200 rounded-2xl p-6 flex items-center gap-4">
            <div className="w-12 h-12 bg-green-100 rounded-2xl flex items-center justify-center flex-shrink-0">
              <span className="text-green-500 text-2xl">✅</span>
            </div>
            <div>
              <h3 className="font-bold text-green-800 mb-1">Success</h3>
              <p className="text-green-700">{success}</p>
            </div>
          </div>
        )}

        {/* Tab Navigation */}
        <div className="bg-white/90 backdrop-blur-sm rounded-3xl shadow-2xl border border-[#b3cde0]/30 p-2">
          <nav className="flex space-x-2">
            {[
              { id: 'view', label: 'View Card', icon: ' ' },
              { id: 'reissue', label: 'Reissue Request', icon: ' ' },
              { id: 'update', label: 'Update Details', icon: ' ' },
              { id: 'history', label: 'Request History', icon: ' ' }
            ].map(tab => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id as any)}
                className={`flex items-center space-x-3 py-4 px-6 rounded-2xl font-semibold text-sm transition-all duration-200 flex-1 justify-center ${
                  activeTab === tab.id
                    ? 'bg-gradient-to-r from-[#005b96] to-[#6497b1] text-white shadow-lg transform scale-105'
                    : 'text-[#03396c] hover:bg-[#f8fafc] hover:text-[#005b96]'
                }`}
              >
                <span className="text-lg">{tab.icon}</span>
                <span>{tab.label}</span>
              </button>
            ))}
          </nav>
        </div>

        {/* Tab Content */}
        {activeTab === 'view' && (
          <div className="space-y-8">
            {isLoading ? (
              <div className="bg-white/90 backdrop-blur-sm rounded-3xl shadow-2xl border border-[#b3cde0]/30 p-12 text-center">
                <div className="w-16 h-16 bg-gradient-to-r from-[#005b96] to-[#6497b1] rounded-full flex items-center justify-center mx-auto mb-6">
                  <div className="animate-spin rounded-full h-8 w-8 border-2 border-white border-t-transparent"></div>
                </div>
                <h3 className="text-xl font-bold text-[#011f4b] mb-2">Loading Card</h3>
                <p className="text-[#03396c]">Fetching your card data...</p>
              </div>
            ) : card ? (
              <div className="flex flex-wrap justify-center items-stretch gap-8 lg:gap-12">
                {/* Front of Card */}
                <div className="relative bg-gradient-to-br from-[#011f4b] via-[#005b96] to-[#6497b1] text-white p-6 rounded-2xl shadow-xl border border-[#b3cde0]/30 w-full max-w-md h-[280px] overflow-hidden">
                  {/* Watermark Background with enhanced visibility */}
                  <div 
                    className="absolute inset-0 opacity-25 bg-center bg-cover" 
                    style={{ 
                      backgroundImage: 'url(/images/sgt-building.jpg)', 
                      backgroundSize: 'cover',
                      backgroundPosition: 'center'
                    }}>
                  </div>
                  <div className="absolute inset-0 bg-gradient-to-br from-black/20 via-transparent to-black/20"></div>
                  
                  {/* Content overlay */}
                  <div className="relative z-10">
                    <div className="text-center mb-4">
                      <h2 className="text-xl font-bold mb-1">SGT UNIVERSITY</h2>
                      <div className="w-20 h-0.5 bg-white/30 rounded-full mx-auto mb-1"></div>
                      <p className="text-[#b3cde0] text-sm font-medium">ID Card</p>
                    </div>
                    
                    <div className="flex items-start space-x-4">
                      <div className="w-20 h-24 bg-white/20 backdrop-blur-sm rounded-xl border-2 border-white/30 overflow-hidden flex items-center justify-center text-gray-400 flex-shrink-0">
                        {(() => {
                          const photoPath = getCardHolderPhoto();
                          if (photoPath) {
                            return (
                              <img
                                src={getPhotoUrl(photoPath)}
                                alt={card.holderInfo.name}
                                className="w-full h-full object-cover"
                                onError={(e) => { 
                                  console.error('MyCard - Image failed to load:', getPhotoUrl(photoPath));
                                  e.currentTarget.style.display = 'none'; 
                                }}
                              />
                            );
                          } else {
                            return <span className="text-white/60 text-3xl">📷</span>;
                          }
                        })()}
                      </div>
                      <div className="flex-1 space-y-1.5">
                        <h3 className="text-lg font-bold">{card.holderInfo.name}</h3>
                        <p className="text-[#b3cde0] text-sm font-medium">{maskInfo(card.holderInfo.registrationNo || card.holderInfo.empId)}</p>
                        <p className="text-white/90 text-xs">{card.holderInfo.program || card.holderInfo.designation}</p>
                        <p className="text-white/90 text-xs">
                          {card.holderInfo.section
                            ? `Batch: ${card.holderInfo.batch || 'N/A'}`
                            : card.holderInfo.joinDate
                              ? `Joined: ${formatDate(card.holderInfo.joinDate)}`
                              : (card.cardHolderType === 'student'
                                  ? `Department: ${card.holderInfo.department || 'N/A'}`
                                  : null)
                          }
                        </p>
                        {card.holderInfo.bloodGroup && (
                          <p className="text-white/80 text-xs">
                            <span className="bg-red-500/70 text-white text-xs font-bold px-1.5 py-0.5 rounded">
                              🩸 {card.holderInfo.bloodGroup}
                            </span>
                          </p>
                        )}
                      </div>
                    </div>
                  </div>
                </div>

                {/* Back of Card */}
                <div className="relative bg-gradient-to-br from-[#011f4b] via-[#005b96] to-[#6497b1] text-white p-6 rounded-2xl shadow-xl border border-[#b3cde0]/30 w-full max-w-md h-[280px] overflow-hidden">
                  {/* Watermark Background with enhanced visibility */}
                  <div 
                    className="absolute inset-0 opacity-25 bg-center bg-cover" 
                    style={{ 
                      backgroundImage: 'url(/images/sgt-building.jpg)', 
                      backgroundSize: 'cover',
                      backgroundPosition: 'center'
                    }}>
                  </div>
                  <div className="absolute inset-0 bg-gradient-to-br from-black/20 via-transparent to-black/20"></div>
                  
                  {/* Content overlay */}
                  <div className="relative z-10">
                    <div className="text-center mb-6">
                      <h3 className="text-lg font-bold mb-3 flex items-center justify-center gap-2">
                        <span>🆘</span>
                        Emergency Contact
                      </h3>
                      <div className="space-y-1.5">
                        <p className="text-[#b3cde0] text-sm font-medium flex items-center justify-center gap-2">
                          <span>📞</span>
                          {maskInfo(card.holderInfo.phone)}
                        </p>
                        <p className="text-[#b3cde0] text-sm font-medium flex items-center justify-center gap-2">
                          <span>📧</span>
                          {maskInfo(card.holderInfo.email)}
                        </p>
                      </div>
                    </div>
                    
                    <div className="flex justify-center mb-6">
                      <div className="w-28 h-28 bg-white/20 backdrop-blur-sm rounded-2xl border-2 border-white/30 flex items-center justify-center">
                        <div className="text-center">
                          <span className="text-3xl mb-1 block">🔲</span>
                          <span className="text-xs font-bold text-white/80">QR Code</span>
                        </div>
                      </div>
                    </div>
                    
                    <div className="text-center space-y-0.5 text-[#b3cde0]">
                      <p className="font-bold text-sm text-white">🏦 Property of SGT University</p>
                      <p className="text-xs">If found, please return to</p>
                      <p className="text-xs font-medium">SGT University, Budhera, Gurugram</p>
                    </div>
                  </div>
                </div>
              </div>
            ) : (
              <div className="bg-white/90 backdrop-blur-sm rounded-3xl shadow-2xl border border-[#b3cde0]/30 p-12 text-center">
                <div className="w-24 h-24 bg-[#b3cde0]/30 rounded-3xl flex items-center justify-center mx-auto mb-6">
                  <span className="text-5xl">🎫</span>
                </div>
                <h3 className="text-2xl font-bold text-[#011f4b] mb-3">No Card Data Available</h3>
                <p className="text-[#03396c] text-lg">Your ID card information is not currently available</p>
              </div>
            )}
        </div>
      )}

        {activeTab === 'reissue' && (
          <div className="bg-white/90 backdrop-blur-sm rounded-3xl shadow-2xl border border-[#b3cde0]/30 p-8">
            <div className="flex items-center gap-3 mb-8">
              <div className="w-2 h-8 bg-gradient-to-b from-[#005b96] to-[#6497b1] rounded-full"></div>
              <div>
                <h2 className="text-2xl font-bold text-[#011f4b]">Reissue Request</h2>
                <p className="text-[#03396c] font-medium">Request a replacement for your ID card</p>
              </div>
            </div>

          <form onSubmit={handleReissueSubmit} className="space-y-6">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Reason for Reissue
              </label>
              <select
                value={reissueForm.reasonCode}
                onChange={(e) => setReissueForm({ ...reissueForm, reasonCode: e.target.value })}
                className="w-full border border-gray-300 rounded-md px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                required
              >
                <option value="">Select reason</option>
                {reasonOptions.map(reason => (
                  <option key={reason.code} value={reason.code}>
                    {reason.label} - {reason.isPaid ? `₹${reason.amount} (Paid)` : 'Free'}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Description
              </label>
              <textarea
                value={reissueForm.description}
                onChange={(e) => setReissueForm({ ...reissueForm, description: e.target.value })}
                className="w-full border border-gray-300 rounded-md px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                rows={3}
                placeholder="Provide additional details about your request"
              />
            </div>

            {selectedReason && (selectedReason.code === 'broken' || selectedReason.code === 'lost') && (
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Upload Proof
                </label>
                <div className="border-2 border-dashed border-gray-300 rounded-md p-6 text-center">
                  <input
                    type="file"
                    id="proof-file"
                    accept=".png,.jpg,.jpeg,.pdf"
                    onChange={(e) => setReissueForm({ ...reissueForm, proofFile: e.target.files?.[0] || null })}
                    className="hidden"
                  />
                  <label htmlFor="proof-file" className="cursor-pointer">
                    <div className="text-4xl text-gray-400 mb-2">📤</div>
                    <p className="text-gray-600">
                      Upload photo of damaged/faded card or supporting documents
                    </p>
                    <p className="text-gray-500 text-sm mt-1">
                      PNG, JPG, PDF up to 5MB
                    </p>
                  </label>
                  {reissueForm.proofFile && (
                    <p className="text-sm text-green-600 mt-2">
                      Selected: {reissueForm.proofFile.name}
                    </p>
                  )}
                </div>
              </div>
            )}


            {selectedReason && (
              <div className="rounded-md p-4" style={{ backgroundColor: palette.accent1, border: `1px solid ${palette.paleBlue}` }}>
                <div className="flex items-center space-x-2 mb-2">
                  <span style={{ color: palette.primary1 }}>💰</span>
                  <span className="font-medium" style={{ color: palette.primary2 }}>Payment Information</span>
                </div>
                <p style={{ color: palette.primary2 }}>
                  {selectedReason.isPaid
                    ? `This request requires a payment of ₹${selectedReason.amount}`
                    : 'This request is free of charge'
                  }
                </p>
              </div>
            )}

            {/* Show active reissue error below payment info, above buttons */}
            {error && error.includes('You already have an active Reissue Request') && (
              <div className="bg-red-50/90 backdrop-blur-sm border-2 border-red-200 rounded-2xl p-4 flex items-center gap-4 mb-2">
                <div className="w-10 h-10 bg-red-100 rounded-2xl flex items-center justify-center flex-shrink-0">
                  <span className="text-red-500 text-xl">⚠️</span>
                </div>
                <div>
                  <h3 className="font-bold text-red-800 mb-1">Error</h3>
                  <p className="text-red-700 text-sm">{error}</p>
                </div>
              </div>
            )}

            <div className="flex space-x-3">
              <button
                type="button"
                className="flex-1 bg-gray-300 text-gray-700 px-4 py-2 rounded-md hover:bg-gray-400 transition-colors"
                onClick={() => {
                  setReissueForm({ reasonCode: '', description: '', proofFile: null })
                  const fileInput = document.getElementById('proof-file') as HTMLInputElement
                  if (fileInput) fileInput.value = ''
                }}
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={isLoading}
                className="flex-1 text-white px-4 py-2 rounded-md disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                style={{ backgroundColor: palette.primary2 }}
              >
                {isLoading ? 'Submitting...' : 'Submit Request'}
              </button>
            </div>
          </form>
        </div>
      )}

      {activeTab === 'update' && (
        <div className="bg-white/90 backdrop-blur-sm rounded-3xl shadow-2xl border border-[#b3cde0]/30 p-8">
          <div className="flex items-center gap-3 mb-8">
            <div className="w-12 h-12 bg-gradient-to-br from-[#005b96] to-[#6497b1] rounded-2xl flex items-center justify-center flex-shrink-0">
              <span className="text-white text-2xl">✏️</span>
            </div>
            <div>
              <h2 className="text-2xl font-bold text-[#011f4b]">Update Details</h2>
              <p className="text-[#03396c] font-medium">Update your contact information and photo</p>
            </div>
          </div>
          <div className="bg-amber-50 border-2 border-amber-200 rounded-2xl p-4 mb-8 flex items-center gap-3">
            <span className="text-amber-600 text-xl">⚠️</span>
            <p className="text-amber-700 font-medium">Changes require approval from department head</p>
          </div>

          <form onSubmit={handleUpdateSubmit} className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <label className="flex items-center gap-2 text-sm font-semibold text-[#011f4b] mb-3">
                  <span>📞</span>
                  Contact Number
                </label>
                <input
                  type="tel"
                  value={updateForm.contactNumber}
                  onChange={(e) => setUpdateForm({ ...updateForm, contactNumber: e.target.value })}
                  placeholder={card?.holderInfo.phone || '+91 98765 43210'}
                  className="w-full border-2 border-[#b3cde0]/50 rounded-xl px-4 py-3 focus:outline-none focus:ring-2 focus:ring-[#005b96] focus:border-[#005b96] transition-all"
                />
              </div>

              <div>
                <label className="flex items-center gap-2 text-sm font-semibold text-[#011f4b] mb-3">
                  <span>📧</span>
                  Email Address
                </label>
                <input
                  type="email"
                  value={updateForm.email}
                  onChange={(e) => setUpdateForm({ ...updateForm, email: e.target.value })}
                  placeholder={card?.holderInfo.email || 'user@student.sgt.edu'}
                  className="w-full border-2 border-[#b3cde0]/50 rounded-xl px-4 py-3 focus:outline-none focus:ring-2 focus:ring-[#005b96] focus:border-[#005b96] transition-all"
                />
              </div>
            </div>

            <div>
              <label className="flex items-center gap-2 text-sm font-semibold text-[#011f4b] mb-3">
                <span>🏠</span>
                Address
              </label>
              <textarea
                value={updateForm.address}
                onChange={(e) => setUpdateForm({ ...updateForm, address: e.target.value })}
                className="w-full border-2 border-[#b3cde0]/50 rounded-xl px-4 py-3 focus:outline-none focus:ring-2 focus:ring-[#005b96] focus:border-[#005b96] transition-all"
                rows={3}
                placeholder="123 Model Town, New Delhi - 110009"
              />
            </div>

            <div>
              <label className="flex items-center gap-2 text-sm font-semibold text-[#011f4b] mb-3">
                <span>🆘</span>
                Emergency Contact
              </label>
              <input
                type="tel"
                value={updateForm.emergencyContact}
                onChange={(e) => setUpdateForm({ ...updateForm, emergencyContact: e.target.value })}
                placeholder="+91 87654 32109"
                className="w-full border-2 border-[#b3cde0]/50 rounded-xl px-4 py-3 focus:outline-none focus:ring-2 focus:ring-[#005b96] focus:border-[#005b96] transition-all"
              />
            </div>

            <div>
              <label className="flex items-center gap-2 text-sm font-semibold text-[#011f4b] mb-3">
                <span>📸</span>
                Update Photo
              </label>
              <div className="border-2 border-dashed border-[#b3cde0] rounded-2xl p-8 text-center bg-gradient-to-br from-[#f8fafc] to-[#f1f5f9] hover:border-[#005b96] transition-all">
                <input
                  type="file"
                  id="update-photo"
                  accept=".png,.jpg,.jpeg"
                  onChange={(e) => setUpdateForm({ ...updateForm, newPhoto: e.target.files?.[0] || null })}
                  className="hidden"
                />
                <label htmlFor="update-photo" className="cursor-pointer">
                  <div className="w-16 h-16 bg-[#b3cde0]/30 rounded-2xl flex items-center justify-center mx-auto mb-4">
                    <span className="text-4xl">📸</span>
                  </div>
                  <p className="text-[#011f4b] font-semibold mb-1">
                    Upload new photo (requires approval)
                  </p>
                  <p className="text-[#03396c] text-sm">
                    PNG, JPG up to 5MB
                  </p>
                </label>
                {updateForm.newPhoto && (
                  <div className="mt-4 p-3 bg-green-50 border border-green-200 rounded-xl">
                    <p className="text-sm text-green-700 font-medium flex items-center justify-center gap-2">
                      <span>✅</span>
                      Selected: {updateForm.newPhoto.name}
                    </p>
                  </div>
                )}
              </div>
            </div>

            {/* Show active update details error below photo upload, above buttons */}
            {error && error.includes('You already have an active Update Details Request') && (
              <div className="bg-red-50/90 backdrop-blur-sm border-2 border-red-200 rounded-2xl p-4 flex items-center gap-4 mb-2">
                <div className="w-10 h-10 bg-red-100 rounded-2xl flex items-center justify-center flex-shrink-0">
                  <span className="text-red-500 text-xl">⚠️</span>
                </div>
                <div>
                  <h3 className="font-bold text-red-800 mb-1">Error</h3>
                  <p className="text-red-700 text-sm">{error}</p>
                </div>
              </div>
            )}

            <div className="flex space-x-4 pt-4">
              <button
                type="button"
                className="flex-1 bg-gradient-to-r from-gray-200 to-gray-300 text-gray-700 px-6 py-3 rounded-xl hover:from-gray-300 hover:to-gray-400 transition-all font-semibold transform hover:scale-105 shadow-lg"
                onClick={() => {
                  setUpdateForm({
                    updateType: 'contact_info',
                    contactNumber: '',
                    email: '',
                    address: '',
                    emergencyContact: '',
                    newPhoto: null
                  })
                  const fileInput = document.getElementById('update-photo') as HTMLInputElement
                  if (fileInput) fileInput.value = ''
                }}
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={isLoading}
                className="flex-1 bg-gradient-to-r from-[#005b96] to-[#6497b1] text-white px-6 py-3 rounded-xl disabled:opacity-50 disabled:cursor-not-allowed hover:from-[#6497b1] hover:to-[#b3cde0] transition-all font-semibold transform hover:scale-105 shadow-lg"
              >
                {isLoading ? 'Submitting...' : 'Submit for Approval'}
              </button>
            </div>
          </form>
        </div>
      )}

      {activeTab === 'history' && (
        <div className="space-y-6">
          <div className="bg-white/90 backdrop-blur-sm rounded-3xl shadow-2xl border border-[#b3cde0]/30 p-8">
            <div className="flex items-center gap-3 mb-8">
              <div className="w-12 h-12 bg-gradient-to-br from-[#005b96] to-[#6497b1] rounded-2xl flex items-center justify-center flex-shrink-0">
                <span className="text-white text-2xl">📜</span>
              </div>
              <div>
                <h2 className="text-2xl font-bold text-[#011f4b]">Request History</h2>
                <p className="text-[#03396c] font-medium">All your past requests and their status</p>
              </div>
            </div>

            {isLoading ? (
              <div className="text-center py-12">
                <div className="w-16 h-16 bg-gradient-to-r from-[#005b96] to-[#6497b1] rounded-full flex items-center justify-center mx-auto mb-6">
                  <div className="animate-spin rounded-full h-8 w-8 border-2 border-white border-t-transparent"></div>
                </div>
                <p className="text-[#03396c] font-medium">Loading request history...</p>
              </div>
            ) : requestHistory.length === 0 ? (
              <div className="text-center py-12">
                <div className="w-24 h-24 bg-[#b3cde0]/30 rounded-3xl flex items-center justify-center mx-auto mb-6">
                  <span className="text-5xl">📋</span>
                </div>
                <h3 className="text-xl font-bold text-[#011f4b] mb-2">No Requests Found</h3>
                <p className="text-[#03396c]">You haven't submitted any requests yet</p>
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-6">
                {requestHistory.map(request => (
                  <div key={request.id} className="bg-gradient-to-br from-[#f8fafc] to-[#f1f5f9] rounded-2xl border-2 border-[#b3cde0]/30 p-6 hover:border-[#005b96]/50 hover:shadow-xl transition-all">
                    <div className="flex flex-wrap items-start justify-between gap-4 mb-4">
                      <div className="flex items-center gap-3">
                        <div className="w-12 h-12 bg-gradient-to-br from-[#03396c] to-[#005b96] rounded-xl flex items-center justify-center flex-shrink-0">
                          <span className="text-white text-xl">{request.requestType === 'reissue' ? '🔄' : '✏️'}</span>
                        </div>
                        <div>
                          <h3 className="text-lg font-bold text-[#011f4b]">#{request.id.slice(-8)}</h3>
                          <p className="text-sm text-[#03396c] font-medium capitalize">
                            {request.requestType === 'reissue' ? 'Reissue Request' : 'Detail Update'}
                          </p>
                        </div>
                      </div>
                      <span className={`inline-flex px-4 py-2 text-sm font-bold rounded-full ${
                        request.status === 'approved' ? 'bg-green-100 text-green-800' :
                        request.status === 'rejected' ? 'bg-red-100 text-red-800' :
                        request.status === 'pending' ? 'bg-yellow-100 text-yellow-800' :
                        'bg-gray-100 text-gray-800'
                      }`}>
                        {request.status === 'approved' ? '✅ Approved' :
                         request.status === 'rejected' ? '❌ Rejected' :
                         request.status === 'pending' ? '⏳ Pending' :
                         request.status.charAt(0).toUpperCase() + request.status.slice(1)}
                      </span>
                    </div>
                    
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-4">
                      <div className="bg-white/60 rounded-xl p-3">
                        <p className="text-xs text-[#03396c] mb-1 font-medium">Reason</p>
                        <p className="text-sm font-semibold text-[#011f4b]">
                          {request.requestType === 'reissue' 
                            ? reasonOptions.find(r => r.code === request.reasonCode)?.label || request.reason
                            : request.updateType?.replace('_', ' ').replace(/\b\w/g, l => l.toUpperCase())
                          }
                        </p>
                      </div>
                      <div className="bg-white/60 rounded-xl p-3">
                        <p className="text-xs text-[#03396c] mb-1 font-medium">Date</p>
                        <p className="text-sm font-semibold text-[#011f4b]">{formatDate(request.createdAt)}</p>
                      </div>
                      {request.requestType === 'reissue' && request.status === 'approved' && (
                        <div className="bg-white/60 rounded-xl p-3">
                          <p className="text-xs text-[#03396c] mb-1 font-medium">Card Status</p>
                          <span className={`inline-flex px-2 py-1 text-xs font-bold rounded-full ${
                            request.cardPrinted 
                              ? 'bg-green-100 text-green-800' 
                              : 'bg-yellow-100 text-yellow-800'
                          }`}>
                            {request.cardPrinted ? '✓ Printed' : '⏳ Pending'}
                          </span>
                        </div>
                      )}
                      <div className="bg-white/60 rounded-xl p-3">
                        <p className="text-xs text-[#03396c] mb-1 font-medium">Payment</p>
                        <p className="text-sm font-semibold text-[#011f4b]">
                          {request.requestType === 'reissue' && request.paymentAmount 
                            ? `₹${request.paymentAmount}`
                            : 'Free'
                          }
                        </p>
                      </div>
                    </div>
                    
                    <div className="flex gap-3">
                      {request.status === 'rejected' && request.rejectionReason && (
                        <button 
                          onClick={() => {
                            setSelectedRequestReason(request.rejectionReason || '')
                            setShowReasonModal(true)
                          }}
                          className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold bg-gradient-to-r from-red-500 to-red-600 text-white hover:shadow-lg transition-all transform hover:scale-105"
                        >
                          <span>📋</span>
                          Show Rejection Reason
                        </button>
                      )}
                      {request.status !== 'rejected' && (
                        <button 
                          onClick={() => {
                            setSelectedRequest(request)
                            setShowDetailsModal(true)
                          }}
                          className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold bg-gradient-to-r from-[#03396c] to-[#005b96] text-white hover:shadow-lg transition-all transform hover:scale-105"
                        >
                          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                          </svg>
                          View Details
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

        {/* Request Details Modal */}
        {showDetailsModal && selectedRequest && (
          <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
            <div className="bg-white/95 backdrop-blur-sm rounded-3xl shadow-2xl border border-[#b3cde0]/30 p-8 max-w-2xl w-full max-h-[90vh] overflow-y-auto">
              <div className="flex items-center justify-between mb-6">
                <div className="flex items-center gap-3">
                  <div className="w-12 h-12 bg-gradient-to-br from-[#03396c] to-[#005b96] rounded-2xl flex items-center justify-center">
                    <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                    </svg>
                  </div>
                  <div>
                    <h3 className="text-xl font-bold text-gray-900">Request Details</h3>
                    <p className="text-sm text-gray-500">#{selectedRequest.id.slice(-8)}</p>
                  </div>
                </div>
                <button
                  onClick={() => setShowDetailsModal(false)}
                  className="text-gray-400 hover:text-gray-600 transition-colors"
                >
                  <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </button>
              </div>

              <div className="space-y-6">
                {/* Request Type & Status */}
                <div className="grid grid-cols-2 gap-4">
                  <div className="bg-gradient-to-br from-blue-50 to-indigo-50 rounded-2xl p-4">
                    <p className="text-sm text-gray-600 mb-1">Request Type</p>
                    <p className="text-lg font-semibold text-gray-900 capitalize">
                      {selectedRequest.requestType === 'reissue' ? '🔄 Reissue' : '✏️ Detail Update'}
                    </p>
                  </div>
                  <div className="bg-gradient-to-br from-purple-50 to-pink-50 rounded-2xl p-4">
                    <p className="text-sm text-gray-600 mb-1">Status</p>
                    <span className={`inline-flex px-3 py-1 text-sm font-semibold rounded-full ${
                      selectedRequest.status === 'approved' ? 'bg-green-100 text-green-800' :
                      selectedRequest.status === 'rejected' ? 'bg-red-100 text-red-800' :
                      selectedRequest.status === 'pending' ? 'bg-yellow-100 text-yellow-800' :
                      'bg-gray-100 text-gray-800'
                    }`}>
                      {selectedRequest.status.charAt(0).toUpperCase() + selectedRequest.status.slice(1)}
                    </span>
                  </div>
                </div>

                {/* Reason */}
                {selectedRequest.requestType === 'reissue' && selectedRequest.reason && (
                  <div className="bg-gradient-to-br from-amber-50 to-orange-50 rounded-2xl p-4">
                    <p className="text-sm text-gray-600 mb-1">Reason</p>
                    <p className="text-base font-medium text-gray-900">{selectedRequest.reason}</p>
                  </div>
                )}

                {/* Card Printed Status */}
                {selectedRequest.requestType === 'reissue' && selectedRequest.status === 'approved' && (
                  <div className="bg-gradient-to-br from-emerald-50 to-teal-50 rounded-2xl p-4">
                    <p className="text-sm text-gray-600 mb-1">Card Status</p>
                    <span className={`inline-flex items-center gap-2 px-3 py-1.5 text-sm font-semibold rounded-full ${
                      selectedRequest.cardPrinted 
                        ? 'bg-green-100 text-green-800' 
                        : 'bg-yellow-100 text-yellow-800'
                    }`}>
                      {selectedRequest.cardPrinted ? '✓ Printed' : '⏳ Pending Print'}
                    </span>
                  </div>
                )}

                {/* Payment Info */}
                {selectedRequest.requestType === 'reissue' && selectedRequest.paymentAmount && (
                  <div className="bg-gradient-to-br from-green-50 to-emerald-50 rounded-2xl p-4">
                    <p className="text-sm text-gray-600 mb-1">Payment</p>
                    <p className="text-lg font-semibold text-gray-900">
                      ₹{selectedRequest.paymentAmount}
                      <span className="text-sm font-normal text-gray-600 ml-2">
                        ({selectedRequest.status === 'completed' ? 'Paid' : 'Pending'})
                      </span>
                    </p>
                  </div>
                )}

                {/* Dates */}
                <div className="grid grid-cols-1 gap-4">
                  <div className="bg-gray-50 rounded-2xl p-4">
                    <p className="text-sm text-gray-600 mb-1">Submitted On</p>
                    <p className="text-base font-medium text-gray-900">
                      {new Date(selectedRequest.createdAt).toLocaleString('en-IN', {
                        day: '2-digit',
                        month: 'short',
                        year: 'numeric',
                        hour: '2-digit',
                        minute: '2-digit'
                      })}
                    </p>
                  </div>
                  {selectedRequest.approvedAt && (
                    <div className="bg-gray-50 rounded-2xl p-4">
                      <p className="text-sm text-gray-600 mb-1">Approved On</p>
                      <p className="text-base font-medium text-gray-900">
                        {new Date(selectedRequest.approvedAt).toLocaleString('en-IN', {
                          day: '2-digit',
                          month: 'short',
                          year: 'numeric',
                          hour: '2-digit',
                          minute: '2-digit'
                        })}
                      </p>
                    </div>
                  )}
                  {selectedRequest.rejectedAt && (
                    <div className="bg-gray-50 rounded-2xl p-4">
                      <p className="text-sm text-gray-600 mb-1">Rejected On</p>
                      <p className="text-base font-medium text-gray-900">
                        {new Date(selectedRequest.rejectedAt).toLocaleString('en-IN', {
                          day: '2-digit',
                          month: 'short',
                          year: 'numeric',
                          hour: '2-digit',
                          minute: '2-digit'
                        })}
                      </p>
                    </div>
                  )}
                </div>

                {/* Reissue Proof Document */}
                {selectedRequest.requestType === 'reissue' && selectedRequest.proofS3Key && (
                  <div className="bg-gradient-to-br from-blue-50 to-cyan-50 rounded-2xl p-4">
                    <p className="text-sm text-gray-600 mb-3">Proof Document</p>
                    <div className="flex items-center gap-3">
                      {selectedRequest.proofS3Key.match(/\.(jpg|jpeg|png|gif|webp)$/i) ? (
                        <div className="flex-1">
                          <a 
                            href={`${getBackendUrl()}/${selectedRequest.proofS3Key}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="block"
                          >
                            <img 
                              src={`${getBackendUrl()}/${selectedRequest.proofS3Key}`}
                              alt="Proof document"
                              className="w-full max-w-md rounded-lg border-2 border-gray-200 hover:border-blue-400 transition-colors cursor-pointer"
                            />
                          </a>
                          <p className="text-xs text-gray-500 mt-2">📎 {selectedRequest.proofFileName}</p>
                        </div>
                      ) : (
                        <a 
                          href={`${getBackendUrl()}/${selectedRequest.proofS3Key}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
                        >
                          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                          </svg>
                          Download {selectedRequest.proofFileName}
                        </a>
                      )}
                    </div>
                  </div>
                )}

                {/* Detail Update New Photo */}
                {selectedRequest.requestType === 'detail_update' && selectedRequest.newPhotoS3Key && (
                  <div className="bg-gradient-to-br from-purple-50 to-pink-50 rounded-2xl p-4">
                    <p className="text-sm text-gray-600 mb-3">New Photo</p>
                    <div className="flex items-center gap-3">
                      <a 
                        href={`${getBackendUrl()}/${selectedRequest.newPhotoS3Key}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="block"
                      >
                        <img 
                          src={`${getBackendUrl()}/${selectedRequest.newPhotoS3Key}`}
                          alt="New photo"
                          className="w-48 h-48 object-cover rounded-lg border-2 border-gray-200 hover:border-purple-400 transition-colors cursor-pointer"
                        />
                      </a>
                      <p className="text-xs text-gray-500">📎 {selectedRequest.newPhotoFileName}</p>
                    </div>
                  </div>
                )}

                {/* Rejection Reason */}
                {selectedRequest.status === 'rejected' && selectedRequest.rejectionReason && (
                  <div className="bg-gradient-to-br from-red-50 to-rose-50 rounded-2xl p-4 border-l-4 border-red-500">
                    <p className="text-sm text-red-600 font-semibold mb-2">Rejection Reason</p>
                    <p className="text-base text-gray-900">{selectedRequest.rejectionReason}</p>
                  </div>
                )}
              </div>

              <div className="mt-8 flex justify-end">
                <button
                  onClick={() => setShowDetailsModal(false)}
                  className="px-6 py-2.5 bg-gradient-to-r from-[#03396c] to-[#005b96] text-white rounded-xl hover:shadow-lg transition-all duration-200 font-medium"
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Rejection Reason Modal */}
        {showReasonModal && (
          <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
            <div className="bg-white/95 backdrop-blur-sm rounded-3xl shadow-2xl border border-[#b3cde0]/30 p-8 max-w-md w-full">
              <div className="flex items-center gap-3 mb-6">
                <div className="w-12 h-12 bg-red-100 rounded-2xl flex items-center justify-center">
                  <span className="text-red-500 text-2xl">📋</span>
                </div>
                <h3 className="text-xl font-bold text-[#011f4b]">Rejection Reason</h3>
              </div>
              <div className="bg-red-50 border border-red-200 rounded-2xl p-6 mb-6">
                <p className="text-red-700 font-medium">{selectedRequestReason}</p>
              </div>
              <button
                onClick={() => setShowReasonModal(false)}
                className="w-full px-6 py-3 bg-gradient-to-r from-[#005b96] to-[#6497b1] hover:from-[#6497b1] hover:to-[#b3cde0] text-white rounded-2xl font-semibold transition-all duration-200 transform hover:scale-105 shadow-lg"
              >
                Close
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
