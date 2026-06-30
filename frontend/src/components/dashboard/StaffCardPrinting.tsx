'use client'

import React, { useState, useEffect, useRef } from 'react'
import { getBackendUrl } from '@/lib/config'
import { Card } from '@/components/ui/Card'
import { apiClient } from '@/lib/api'
import { QRCodeSVG } from 'qrcode.react'
import QRCode from 'qrcode'

interface StaffMember {
  id: string
  employeeId: string
  empId: string
  firstName: string
  middleName?: string
  lastName: string
  email: string
  phone: string
  designation?: string
  photoPath?: string
  bloodGroup?: string
  address?: string
  department?: {
    id: string
    name: string
  }
}

interface PrintedCard {
  staffId: string
  staff: StaffMember
  printedAt: string
  cardNumber: string
}

const StaffCardPrinting: React.FC = () => {
  const [activeTab, setActiveTab] = useState<'new-cards' | 'reissue-cards'>('new-cards')
  const [staffMembers, setStaffMembers] = useState<StaffMember[]>([])
  const [reissueRequests, setReissueRequests] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [selectedStaff, setSelectedStaff] = useState<StaffMember | null>(null)
  const [selectedReissue, setSelectedReissue] = useState<any | null>(null)
  const [showPreview, setShowPreview] = useState(false)
  const [printing, setPrinting] = useState(false)
  const [searchQuery, setSearchQuery] = useState('')
  const [showPrintHistory, setShowPrintHistory] = useState(false)
  const [printedCards, setPrintedCards] = useState<PrintedCard[]>([])
  const [usePurpleTemplate, setUsePurpleTemplate] = useState(false)
  const printRef = useRef<HTMLIFrameElement>(null)
  const frontTemplatePath = usePurpleTemplate
    ? '/background/staff_card_front_purple.png'
    : '/background/staff_card_front.png'
  const backTemplatePath = usePurpleTemplate
    ? '/background/staff_card_back_purple.png'
    : '/background/staff_card_back.png'

  useEffect(() => {
    if (activeTab === 'new-cards') {
      fetchStaffForPrinting()
    } else if (activeTab === 'reissue-cards') {
      fetchApprovedReissueRequests()
    }
  }, [activeTab])

  const fetchApprovedReissueRequests = async () => {
    try {
      setLoading(true)
      const response = await apiClient.request({
        url: '/card-management/pending-requests',
        method: 'get',
        params: {
          type: 'reissue',
          status: 'approved',
          employeeType: 'staff',
          departmentType: 'HR_NON_TEACHING'
        }
      })
      console.log('Fetched approved reissue requests:', response.data)
      // Handle response.data which might be an array or object with data/requests property
      const data = response.data
      const requestsArray = Array.isArray(data) ? data : (data?.requests || data?.data || [])
      const filtered = requestsArray.filter((req: any) => {
        const employee = req?.employee
        const isEmployee = req?.cardHolderType ? req.cardHolderType === 'employee' : !!employee
        const isNonTeaching = !!(employee?.hrNonTeachingStaffDetails && employee.hrNonTeachingStaffDetails.length > 0)
        return isEmployee && isNonTeaching
      })
      setReissueRequests(filtered)
    } catch (err) {
      console.error('Error fetching approved reissue requests:', err)
      setError('Failed to fetch approved reissue requests')
      setReissueRequests([])
    } finally {
      setLoading(false)
    }
  }

  const fetchStaffForPrinting = async () => {
    try {
      setLoading(true)
      setError(null)
      const response = await apiClient.request({
        url: '/staff-approvals/hr-non-teaching/ready-for-printing',
        method: 'get'
      })
      
      const data = response.data || response
      console.log('Staff ready for printing:', data)
      setStaffMembers(Array.isArray(data) ? data : [])
    } catch (err: any) {
      console.error('Error fetching staff for printing:', err)
      setError(err.message || 'Failed to fetch staff for printing')
    } finally {
      setLoading(false)
    }
  }

  const searchData = () => {
    // Search is handled in filteredStaffMembers
  }

  const previewCard = (staff: StaffMember) => {
    setSelectedStaff(staff)
    setSelectedReissue(null)
    setUsePurpleTemplate(false)
    setShowPreview(true)
  }

  const previewReissueCard = (reissue: any) => {
    setSelectedReissue(reissue)
    setSelectedStaff(null)
    setUsePurpleTemplate(false)
    setShowPreview(true)
  }

  const closePreview = () => {
    setShowPreview(false)
    setUsePurpleTemplate(false)
  }

  // Helper function to construct photo URL
  const getPhotoUrl = (photoPath: string | undefined) => {
    if (!photoPath) return ''
    // Remove leading slash if present to avoid double slashes
    const cleanPath = photoPath.startsWith('/') ? photoPath.substring(1) : photoPath
    return `${getBackendUrl()}/${cleanPath}`
  }

  // Helper function to get photo path for reissue employee
  const getEmployeePhotoPath = (employee: any) => {
    // Check if this is a reissue request with metadata
    if (employee?.hrTeachingStaffDetails && Array.isArray(employee.hrTeachingStaffDetails) && employee.hrTeachingStaffDetails.length > 0) {
      return employee.hrTeachingStaffDetails[0]?.metadata?.photoPath
    }
    if (employee?.hrNonTeachingStaffDetails && Array.isArray(employee.hrNonTeachingStaffDetails) && employee.hrNonTeachingStaffDetails.length > 0) {
      return employee.hrNonTeachingStaffDetails[0]?.metadata?.photoPath
    }
    // Fallback to direct photoPath (for new cards)
    return employee?.photoPath
  }

  const printCardFront = async () => {
    await printCardSide('front', false)
  }

  const printCardBack = async () => {
    await printCardSide('back', false)
  }

  // Data-only print functions (for pre-printed cards)
  const printDataOnlyFront = async () => {
    await printCardSide('front', true)
  }

  const printDataOnlyBack = async () => {
    await printCardSide('back', true)
  }

  const printDualSideFull = async () => {
    await printCardSide('dual', false)
  }

  const printDualSidePreprint = async () => {
    await printCardSide('dual', true)
  }

  // Helper function to format address with 34 characters for first line, 38 for subsequent lines
  const formatAddressLines = (address: string): string[] => {
    if (!address) return ['']
    
    const lines: string[] = []
    let remaining = address
    let isFirstLine = true
    
    while (remaining.length > 0) {
      const charLimit = isFirstLine ? 34 : 38
      
      if (remaining.length <= charLimit) {
        lines.push(remaining)
        break
      }
      
      // Find last space within character limit
      let breakIndex = remaining.lastIndexOf(' ', charLimit)
      
      if (breakIndex <= 0) {
        // No space found, break at character limit
        breakIndex = charLimit
      }
      
      lines.push(remaining.substring(0, breakIndex).trim())
      remaining = remaining.substring(breakIndex).trim()
      isFirstLine = false
    }
    
    return lines
  }

  const printCardSide = async (side: 'front' | 'back' | 'dual', dataOnly: boolean = false) => {
    // Handle both new cards and reissue cards
    const cardHolder = selectedStaff || selectedReissue?.employee
    if (!cardHolder) return

    try {
      setPrinting(true)
      const cardId = cardHolder.id
      const cardNumber = `SGT${Date.now().toString().slice(-6)}${cardId.slice(-4)}`
      
      await new Promise(resolve => setTimeout(resolve, 2000))
      
      // Mark card as printed in the backend
      try {
        if (selectedStaff) {
          // New card - mark staff as printed using employeeId (NOT hrNonTeachingStaffDetails.id)
          await apiClient.request({
            url: `/staff-approvals/hr-non-teaching/mark-printed/${selectedStaff.employeeId}`,
            method: 'post'
          })
          console.log('New staff card marked as printed in database')
        } else if (selectedReissue) {
          // Reissue card - mark reissue request as printed
          await apiClient.request({
            url: `/card-management/reissue-request/${selectedReissue.id}/mark-printed`,
            method: 'post'
          })
          console.log('Reissue card marked as printed in database')
        }
      } catch (err) {
        console.error('Error marking card as printed:', err)
      }

      // Add to printed cards history
      const printedCard: PrintedCard = {
        staffId: cardHolder.id,
        staff: cardHolder,
        printedAt: new Date().toISOString(),
        cardNumber
      }
      
      setPrintedCards(prev => [printedCard, ...prev])
      
      // Remove from appropriate list
      if (selectedStaff) {
        setStaffMembers(prev => prev.filter(s => s.id !== selectedStaff.id))
      } else if (selectedReissue) {
        setReissueRequests(prev => prev.filter(r => r.id !== selectedReissue.id))
      }
      
      // Extract data BEFORE closing preview
      const name = `${cardHolder.firstName} ${cardHolder.lastName}`
      const firstName = cardHolder.firstName || ''
      const middleName = cardHolder.middleName || ''
      const lastName = cardHolder.lastName || ''
      // Get photo path - check if it's a reissue request or new card
      const photoPath = selectedStaff?.photoPath || getEmployeePhotoPath(selectedReissue?.employee) || ''
      const phone = cardHolder.phone || ''
      const empId = cardHolder.empId || ''
      const designation = cardHolder.designation || 'Staff Member'
      const departmentName = cardHolder.department?.name || 'Department not assigned'
      const bloodGroup = cardHolder.bloodGroup || '-'
      const address = cardHolder.address || 'SGT University, Gurugram'
      // Split address into multiple lines
      const addressLines = formatAddressLines(address)
      
      // Generate QR code data URL for public profile
      const profileURL = `${window.location.origin}/public/profile/${empId}`
      const qrDataURL = await QRCode.toDataURL(profileURL, {
        errorCorrectionLevel: 'M',
        width: 100,
        margin: 1
      })
      
      // Format designation text - only show designation, not department
      let designationTextFormatted = designation
      const designationWords = designation.trim().split(/\s+/).filter(Boolean)
      let firstLine = ''
      let secondLine = ''
      for (let i = 0; i < designationWords.length; i++) {
        const candidate = firstLine ? `${firstLine} ${designationWords[i]}` : designationWords[i]
        if (candidate.length <= 26 || !firstLine) {
          firstLine = candidate
        } else {
          secondLine = designationWords.slice(i).join(' ')
          break
        }
      }
      designationTextFormatted = secondLine ? `${firstLine}<br/>${secondLine}` : firstLine
      
      // Don't close preview - allow printing both sides
      
      // Trigger browser print dialog with selected card side (landscape orientation with rotated text)
      const printWindow = window.open('', '_blank', 'width=800,height=600')
      if (printWindow) {
        printWindow.document.write(`
          <!DOCTYPE html>
          <html>
            <head>
              <title>ID Card - ${name}</title>
              <style>
                * {
                  margin: 0;
                  padding: 0;
                  box-sizing: border-box;
                  font-family: Arial, sans-serif;
                }
                
                html, body {
                  width: 100%;
                  min-height: 100%;
                  margin: 0;
                  padding: 0;
                  background: #f3f4f6;
                }

                .print-sheet {
                  display: flex;
                  flex-direction: column;
                  align-items: center;
                  gap: 4mm;
                  padding: 4mm;
                }

                .print-page {
                  width: 86mm;
                  height: 54mm;
                  display: flex;
                  align-items: center;
                  justify-content: center;
                }

                .print-page.dual-back-rotated .card-container {
                  transform: rotate(180deg);
                  transform-origin: center;
                }

                .print-page.page-break {
                  page-break-after: always;
                }
                
                .card-container {
                  width: 86mm;
                  height: 54mm;
                  position: relative;
                }
                
                .card-side {
                  width: 86mm;
                  height: 54mm;
                  position: relative;
                  background-size: 100% 100%;
                  background-position: center center;
                  background-repeat: no-repeat;
                  -webkit-print-color-adjust: exact;
                  print-color-adjust: exact;
                }
                
                /* Front Card - Using background image */
                .front-card {
                  ${dataOnly ? '' : `background-image: url('${frontTemplatePath}');`}
                }
                
                /* Back Card - Using background image */
                .back-card {
                  ${dataOnly ? '' : `background-image: url('${backTemplatePath}');`}
                }
                
                /* Data-only mode - ensure transparent background */
                ${dataOnly ? `
                .card-side {
                  background: transparent !important;
                }
                ` : ''}
                
                /* Overlay for dynamic content */
                .card-overlay {
                  position: absolute;
                  width: 100%;
                  height: 100%;
                  top: 0;
                  left: 0;
                }
                
                /* Front card overlays - positioned for portrait view on landscape background */
                .front-photo {
                  position: absolute;
                  top: 11.1mm;
                  left: 24.6mm;
                  width: 21mm;
                  height: 21mm;
                  border-radius: 50%;
                  overflow: hidden;
                }
                
                .front-photo img {
                  width: 100%;
                  height: 100%;
                  object-fit: cover;
                  transform: rotate(-90deg);
                }
                
                .front-name {
                  position: absolute;
                  top: 40%;
                  left: 26.8mm;
                  transform: translateY(-50%) rotate(-90deg);
                  transform-origin: center;
                  width: 50mm;
                  text-align: center;
                  font-weight: bold;
                  font-size: 8pt;
                  color: #000;
                  white-space: nowrap;
                }
                
                .front-designation {
                  position: absolute;
                  top: 40%;
                  left: 31.5mm;
                  transform: translateY(-50%) rotate(-90deg);
                  transform-origin: center;
                  width: 50mm;
                  text-align: center;
                  font-size: 7pt;
                  color: #000000ff;
                  white-space: normal;
                  overflow-wrap: normal;
                  word-wrap: normal;
                  word-break: normal;
                  hyphens: none;
                  line-height: 1.2;
                }
                
                .front-department {
                  position: absolute;
                  top: 40%;
                  left: 33mm;
                  transform: translateY(-50%) rotate(-90deg);
                  transform-origin: center;
                  width: 50mm;
                  text-align: center;
                  font-size: 6pt;
                  color: #374151;
                  white-space: nowrap;
                }
                
                .front-id {
                  position: absolute;
                  top: 40%;
                  left: 36.3mm;
                  transform: translateY(-50%) rotate(-90deg);
                  transform-origin: center;
                  width: 50mm;
                  text-align: center;
                  font-size: 7pt;
                  font-weight: bold;
                  color: #000;
                  white-space: nowrap;
                }
                
                .front-qr {
                  position: absolute;
                  top: 40%;
                  left: 66.6mm;
                  transform: translateY(-50%);
                  width: 16mm;
                  height: 16mm;
                }
                
                .front-qr img {
                  width: 100%;
                  height: 100%;
                  display: block;
                }
                
                /* Back card overlays - rotated 90deg counter-clockwise for landscape background */
                .back-blood {
                position: absolute;
                top: 61.5%;
                left: 6.6mm;
                transform: translateY(-50%) rotate(-90deg);
                transform-origin: center;
                width: 50mm;
                text-align: center;
                font-size: 6pt;
                font-weight: bold;
                color: #000;
                white-space: nowrap;
              }
              
              .back-phone {
                position: absolute;
                top: 36.4%;
                left: 11.0mm;
                transform: translateY(-50%) rotate(-90deg);
                transform-origin: center;
                width: 50mm;
                text-align: center;
                font-size: 6.6pt;
                color: #000000ff;
                font-weight: 550;
              }
              
              .back-address-line1 {
                position: absolute;
                top: 27.2%;
                left: 15.6mm;
                transform: translateY(-50%) rotate(-90deg);
                transform-origin: center;
                width: 50mm;
                text-align: left;
                font-size: 6pt;
                color: #000000ff;
                font-weight: 550;
                white-space: normal;
                word-wrap: break-word;
                overflow-wrap: break-word;
              }
              
              .back-address-line2 {
                position: absolute;
                top: 39.7%;
                left: 19mm;
                transform: translateY(-50%) rotate(-90deg);
                transform-origin: center;
                width: 50mm;
                text-align: left;
                font-size: 6pt;
                color: #000000ff;
                font-weight: 550;
                white-space: normal;
                word-wrap: break-word;
                overflow-wrap: break-word;
              }
              
              .back-address-line3 {
                position: absolute;
                top: 39.7%;
                left: 22.4mm;
                transform: translateY(-50%) rotate(-90deg);
                transform-origin: center;
                width: 50mm;
                text-align: left;
                font-size: 6pt;
                color: #000000ff;
                font-weight: 550;
                white-space: normal;
                word-wrap: break-word;
                overflow-wrap: break-word;
              }
              
              .back-address-line4 {
                position: absolute;
                top: 39.7%;
                left: 25.8mm;
                transform: translateY(-50%) rotate(-90deg);
                transform-origin: center;
                width: 50mm;
                text-align: left;
                font-size: 6pt;
                color: #000000ff;
                font-weight: 550;
                white-space: normal;
                word-wrap: break-word;
                overflow-wrap: break-word;
              }
                
                @media print { 
                  html, body {
                    background: white;
                  }

                  .print-sheet {
                    gap: 0;
                    padding: 0;
                  }

                  .print-page {
                    margin: 0;
                  }
                  
                  @page {
                    size: 86mm 54mm landscape;
                    margin: 0;
                  }
                  
                  .card-container,
                  .card-side {
                    page-break-inside: avoid;
                    -webkit-print-color-adjust: exact;
                    print-color-adjust: exact;
                  }
                }
              </style>
            </head>
            <body>
              <div class="print-sheet">
                ${(side === 'front' || side === 'dual') ? `
                <div class="print-page ${side === 'dual' ? 'page-break' : ''}">
                  <div class="card-container">
                    <div class="card-side front-card">
                      <div class="card-overlay">
                        <div class="front-photo">
                          <img src="${getPhotoUrl(photoPath)}" alt="${firstName} ${lastName}" />
                        </div>
                        <div class="front-name">${firstName} ${middleName} ${lastName}</div>
                        <div class="front-designation">${designationTextFormatted}</div>
                        <div class="front-id">Emp ID : ${empId}</div>
                        <div class="front-qr">
                          <img src="${qrDataURL}" alt="QR Code" />
                        </div>
                      </div>
                    </div>
                  </div>
                </div>` : ''}
                
                ${(side === 'back' || side === 'dual') ? `
                <div class="print-page ${side === 'dual' ? 'dual-back-rotated' : ''}">
                  <div class="card-container">
                    <div class="card-side back-card">
                      <div class="card-overlay">
                        <div class="back-blood">${cardHolder?.bloodGroup || '-'}</div>
                        <div class="back-phone">${phone}</div>
                        ${addressLines.map((line, index) => `<div class="back-address-line${index + 1}">${line}</div>`).join('')}
                      </div>
                    </div>
                  </div>
                </div>` : ''}
              </div>
            <script>
              // Auto-print when page loads and close window after
              window.onload = function() {
                setTimeout(function() {
                  window.print();
                  // Close the window after print dialog
                  setTimeout(function() {
                    window.close();
                  }, 100);
                }, 500);
              };
              
              // Also close if user cancels print
              window.onafterprint = function() {
                window.close();
              };
            </script>
          </body>
          </html>
        `)
        printWindow.document.close()
      }
      
      const printModeLabel = side === 'dual' ? 'front and back' : side
      alert(`Card ${printModeLabel} ready to print!`)
      
    } catch (err: any) {
      console.error('Error printing card:', err)
      const printModeLabel = side === 'dual' ? 'front and back' : side
      setError(`Failed to print card ${printModeLabel}`)
    } finally {
      setPrinting(false)
    }
  }

  const filteredStaffMembers = staffMembers.filter(staff => {
    if (!searchQuery.trim()) return true
    const query = searchQuery.toLowerCase()
    return staff.firstName.toLowerCase().includes(query) ||
      staff.lastName?.toLowerCase().includes(query) ||
      staff.empId.toLowerCase().includes(query) ||
      staff.email.toLowerCase().includes(query)
  })

  const filteredReissueRequests = reissueRequests.filter(request => {
    if (!searchQuery.trim()) return true
    const query = searchQuery.toLowerCase()
    const employee = request.employee
    return employee?.firstName.toLowerCase().includes(query) ||
      employee?.lastName?.toLowerCase().includes(query) ||
      employee?.empId.toLowerCase().includes(query) ||
      employee?.email.toLowerCase().includes(query) ||
      request.reason?.toLowerCase().includes(query)
  })

  if (loading && staffMembers.length === 0 && reissueRequests.length === 0) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-[#f8fafc] via-white to-[#f1f5f9] flex items-center justify-center p-8">
        <div className="text-center">
          <div className="inline-block animate-spin rounded-full h-16 w-16 border-4 border-[#6497b1] border-t-[#005b96] mb-4"></div>
          <p className="text-[#03396c] font-semibold text-lg">Loading staff members ready for printing...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-[#f8fafc] via-white to-[#f1f5f9] p-1">
      <div className="max-w-7xl mx-auto space-y-8">
        {/* Header Section */}
        <div className="bg-gradient-to-r from-[#011f4b] to-[#005b96] rounded-2xl p-6 shadow-2xl">
          <div className="flex items-center space-x-3">
            <div className="w-12 h-12 bg-white/20 rounded-xl flex items-center justify-center backdrop-blur-sm">
              <span className="text-2xl">📇</span>
            </div>
            <div>
              <h1 className="text-3xl font-bold text-white">Staff Card Printing</h1>
              <p className="text-[#b3cde0] text-sm mt-1">Print ID cards for staff members with approved data and captured photos</p>
            </div>
          </div>
        </div>

        {error && (
          <div className="bg-gradient-to-r from-red-50 to-red-100 border border-red-200/50 text-red-700 px-6 py-4 rounded-xl shadow-lg backdrop-blur-sm">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <svg className="w-6 h-6 text-red-600" fill="currentColor" viewBox="0 0 20 20">
                  <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clipRule="evenodd"/>
                </svg>
                <span className="font-medium">{error}</span>
              </div>
              <button 
                onClick={() => setError(null)}
                className="text-red-500 hover:text-red-700 font-semibold"
              >
                Dismiss
              </button>
            </div>
          </div>
        )}

        {/* Tab Navigation */}
        <div className="bg-white/80 backdrop-blur-sm rounded-2xl shadow-xl border border-[#b3cde0]/30 p-2">
          <nav className="flex space-x-2">
            {[
              { id: 'new-cards', label: 'New ID Cards', icon: (<svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4"/></svg>) },
              { id: 'reissue-cards', label: 'Reissue Cards', icon: (<svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15"/></svg>) }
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

        {/* Search and Actions */}
        <div className="bg-white/90 backdrop-blur-sm rounded-2xl shadow-xl border border-[#b3cde0]/30 p-6">
          <div className="flex flex-col sm:flex-row gap-4 items-center">
            <div className="flex-1 flex gap-3">
              <input
                type="text"
                placeholder="Search staff by name, employee ID, or email..."
                className="flex-1 px-4 py-3 border border-[#b3cde0]/50 rounded-xl focus:ring-2 focus:ring-[#005b96] focus:border-[#005b96] transition-all duration-200"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                onKeyPress={(e) => e.key === 'Enter' && searchData()}
              />
              <button
                onClick={searchData}
                className="px-6 py-3 bg-gradient-to-r from-[#005b96] to-[#6497b1] hover:from-[#6497b1] hover:to-[#b3cde0] text-white rounded-xl font-semibold transition-all duration-300 shadow-lg hover:shadow-xl transform hover:scale-105 flex items-center gap-2"
              >
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                </svg>
                Search
              </button>
            </div>
          </div>
        </div>

        {/* Card Preview Modal */}
        {showPreview && (selectedStaff || selectedReissue) && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
            <div className="bg-white rounded-lg p-6 max-w-4xl w-full mx-4 max-h-[90vh] overflow-y-auto">
              <div className="flex justify-between items-start mb-6 gap-4">
                <div>
                  <h3 className="text-lg font-semibold">
                    Card Preview - {(selectedStaff || selectedReissue?.employee)?.firstName} {(selectedStaff || selectedReissue?.employee)?.lastName}
                  </h3>
                  <button
                    onClick={() => setUsePurpleTemplate((previous) => !previous)}
                    className={`mt-3 px-4 py-2 rounded-lg text-sm font-semibold transition-all duration-200 ${usePurpleTemplate ? 'bg-gradient-to-r from-purple-700 to-fuchsia-700 text-white shadow-md' : 'bg-gradient-to-r from-violet-600 to-purple-600 text-white hover:from-violet-700 hover:to-purple-700'}`}
                    aria-pressed={usePurpleTemplate}
                  >
                    PURPLE PRINT
                  </button>
                  <p className="mt-2 text-xs text-gray-600">
                    {usePurpleTemplate
                      ? 'Purple template active. Click PURPLE PRINT again for normal background.'
                      : 'Normal template active.'}
                  </p>
                </div>
                <button
                  onClick={closePreview}
                  className="text-gray-500 hover:text-gray-700"
                >
                  ✕
                </button>
              </div>
            <br></br>
            <br></br>
            <br></br>
            
            <div className="flex flex-col lg:flex-row gap-8 items-center justify-center">
              {/* Front Side Preview - Iframe with Actual Print HTML */}
              <div className="relative rotate-90" style={{ width: '340px', height: '214px', border: '2px solid #e5e7eb', borderRadius: '8px', overflow: 'hidden' }}>
                <iframe
                  ref={printRef}
                  srcDoc={(() => {
                    const cardHolder = selectedStaff || selectedReissue?.employee;
                    const firstName = cardHolder?.firstName || '';
                    const middleName = cardHolder?.middleName || '';
                    const lastName = cardHolder?.lastName || '';
                    const photoPath = selectedStaff?.photoPath || getEmployeePhotoPath(selectedReissue?.employee) || '';
                    const empId = cardHolder?.empId || '';
                    const designation = cardHolder?.designation || 'Staff Member';
                    let designationTextFormatted = designation;
                    const designationWords = designation.trim().split(/\s+/).filter(Boolean);
                    let firstLine = '';
                    let secondLine = '';
                    for (let i = 0; i < designationWords.length; i++) {
                      const candidate = firstLine ? `${firstLine} ${designationWords[i]}` : designationWords[i];
                      if (candidate.length <= 26 || !firstLine) {
                        firstLine = candidate;
                      } else {
                        secondLine = designationWords.slice(i).join(' ');
                        break;
                      }
                    }
                    designationTextFormatted = secondLine ? `${firstLine}<br/>${secondLine}` : firstLine;
                    return `
                      <!DOCTYPE html>
                      <html>
                        <head>
                          <style>
                            * { margin: 0; padding: 0; box-sizing: border-box; }
                            html, body { width: 86mm; height: 54mm; margin: 0; padding: 0; overflow: hidden; font-family: Arial, sans-serif; }
                            .card-container { width: 86mm; height: 54mm; position: relative; }
                            .card-side { width: 86mm; height: 54mm; position: relative; background-size: 100% 100%; background-position: center center; background-repeat: no-repeat; }
                            .front-card { background-image: url('${frontTemplatePath}'); }
                            .card-overlay { position: absolute; width: 100%; height: 100%; top: 0; left: 0; }
                            .front-photo { position: absolute; top: 11.1mm; left: 24.6mm; width: 21mm; height: 21mm; border-radius: 50%; overflow: hidden; }
                            .front-photo img { width: 100%; height: 100%; object-fit: cover; transform: rotate(-90deg); }
                            .front-name { position: absolute; top: 40%; left: 26.8mm; transform: translateY(-50%) rotate(-90deg); transform-origin: center; width: 50mm; text-align: center; font-weight: bold; font-size: 8pt; color: #000; white-space: nowrap; }
                            .front-designation { position: absolute; top: 40%; left: 31.5mm; transform: translateY(-50%) rotate(-90deg); transform-origin: center; width: 50mm; text-align: center; font-size: 7pt; color: #000000ff; white-space: normal; overflow-wrap: normal; word-wrap: normal; word-break: normal; hyphens: none; line-height: 1.2; }
                            .front-id { position: absolute; top: 40%; left: 36.3mm; transform: translateY(-50%) rotate(-90deg); transform-origin: center; width: 50mm; text-align: center; font-size: 7pt; font-weight: bold; color: #000; white-space: nowrap; }
                            .front-qr { position: absolute; top: 40%; left: 68mm; transform: translateY(-50%); width: 16mm; height: 16mm; }
                            .front-qr img { width: 100%; height: 100%; display: block; }
                          </style>
                        </head>
                        <body>
                          <div class="card-container">
                            <div class="card-side front-card">
                              <div class="card-overlay">
                                <div class="front-photo">
                                  <img src="${getPhotoUrl(photoPath)}" alt="${firstName} ${lastName}" />
                                </div>
                                <div class="front-name">${firstName} ${middleName} ${lastName}</div>
                                <div class="front-designation">${designationTextFormatted}</div>
                                <div class="front-id">Emp ID : ${empId}</div>
                                <div class="front-qr">
                                  <img src="https://api.qrserver.com/v1/create-qr-code/?size=60x60&data=${encodeURIComponent(window.location.origin + '/public/profile/' + empId)}" alt="QR" />
                                </div>
                              </div>
                            </div>
                          </div>
                        </body>
                      </html>
                    `;
                  })()}
                  style={{ width: '100%', height: '100%', border: 'none' }}
                  title="Front Card Preview"
                />
              </div>
              
              {/* Back Side Preview - Iframe with Actual Print HTML */}
              <div className="relative rotate-90" style={{ width: '340px', height: '214px', border: '2px solid #e5e7eb', borderRadius: '8px', overflow: 'hidden' }}>
                <iframe
                  srcDoc={(() => {
                    const cardHolder = selectedStaff || selectedReissue?.employee;
                    const phone = cardHolder?.phone || '';
                    const bloodGroup = cardHolder?.bloodGroup || '-';
                    const address = cardHolder?.address || 'SGT University, Gurugram';
                    const previewAddressLines = formatAddressLines(address);
                    return `
                      <!DOCTYPE html>
                      <html>
                        <head>
                          <style>
                            * { margin: 0; padding: 0; box-sizing: border-box; }
                            html, body { width: 86mm; height: 54mm; margin: 0; padding: 0; overflow: hidden; font-family: Arial, sans-serif; }
                            .card-container { width: 86mm; height: 54mm; position: relative; }
                            .card-side { width: 86mm; height: 54mm; position: relative; background-size: 100% 100%; background-position: center center; background-repeat: no-repeat; }
                            .back-card { background-image: url('${backTemplatePath}'); }
                            .card-overlay { position: absolute; width: 100%; height: 100%; top: 0; left: 0; }
                            .back-blood { position: absolute; top: 61.5%; left: 6.6mm; transform: translateY(-50%) rotate(-90deg); transform-origin: center; width: 50mm; text-align: center; font-size: 6pt;  color: #000; white-space: nowrap; }
                            .back-phone { position: absolute; top: 39.5%; left: 11.0mm; transform: translateY(-50%) rotate(-90deg); transform-origin: center; width: 50mm; text-align: center; font-size: 6pt; color: #000; white-space: nowrap; }
                            .back-address-line1 { position: absolute; top: 27.2%; left: 15.6mm; transform: translateY(-50%) rotate(-90deg); transform-origin: center; width: 50mm; text-align: left; font-size: 6pt; color: #000; white-space: normal; word-wrap: break-word; overflow-wrap: break-word; }
                            .back-address-line2 { position: absolute; top: 39.7%; left: 19mm; transform: translateY(-50%) rotate(-90deg); transform-origin: center; width: 50mm; text-align: left; font-size: 6pt; color: #000; white-space: normal; word-wrap: break-word; overflow-wrap: break-word; }
                            .back-address-line3 { position: absolute; top: 39.7%; left: 22.4mm; transform: translateY(-50%) rotate(-90deg); transform-origin: center; width: 50mm; text-align: left; font-size: 6pt; color: #000; white-space: normal; word-wrap: break-word; overflow-wrap: break-word; }
                            .back-address-line4 { position: absolute; top: 39.7%; left: 25.8mm; transform: translateY(-50%) rotate(-90deg); transform-origin: center; width: 50mm; text-align: left; font-size: 6pt; color: #000; white-space: normal; word-wrap: break-word; overflow-wrap: break-word; }
                          </style>
                        </head>
                        <body>
                          <div class="card-container">
                            <div class="card-side back-card">
                              <div class="card-overlay">
                                <div class="back-blood">${bloodGroup}</div>
                                <div class="back-phone">${phone}</div>
                                ${previewAddressLines.map((line, index) => `<div class="back-address-line${index + 1}">${line}</div>`).join('')}
                              </div>
                            </div>
                          </div>
                        </body>
                      </html>
                    `;
                  })()}
                  style={{ width: '100%', height: '100%', border: 'none' }}
                  title="Back Card Preview"
                />
              </div>
            </div>
            <br></br>
            <br></br>
            <br></br>
            
            {/* Print Buttons - Full Card with Background */}
            <div className="mt-6">
              <p className="text-sm font-semibold text-[#011f4b] mb-3 flex items-center gap-2">
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z"/>
                </svg>
                Full Card (With Background Design)
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <button
                  onClick={printCardFront}
                  disabled={printing}
                  className="px-6 py-3 bg-gradient-to-r from-[#005b96] to-[#6497b1] hover:from-[#03396c] hover:to-[#011f4b] text-white rounded-xl font-semibold transition-all duration-200 transform hover:scale-105 disabled:opacity-50 flex items-center justify-center gap-2"
                >
                  {printing ? ' Printing...' : ' Print Front'}
                </button>
                <button
                  onClick={printCardBack}
                  disabled={printing}
                  className="px-6 py-3 bg-gradient-to-r from-[#005b96] to-[#6497b1] hover:from-[#03396c] hover:to-[#011f4b] text-white rounded-xl font-semibold transition-all duration-200 transform hover:scale-105 disabled:opacity-50 flex items-center justify-center gap-2"
                >
                  {printing ? ' Printing...' : ' Print Back'}
                </button>
                <button
                  onClick={printDualSideFull}
                  disabled={printing}
                  className="px-6 py-3 bg-gradient-to-r from-[#005b96] to-[#6497b1] hover:from-[#03396c] hover:to-[#011f4b] text-white rounded-xl font-semibold transition-all duration-200 transform hover:scale-105 disabled:opacity-50 flex items-center justify-center gap-2"
                >
                  {printing ? ' Printing...' : ' Dual Side Print Full'}
                </button>
              </div>
            </div>

            {/* Print Buttons - Data Only (For Pre-Printed Cards) */}
            <div className="mt-4">
              <p className="text-sm font-semibold text-[#011f4b] mb-3 flex items-center gap-2">
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"/>
                </svg>
                Data Only (For Pre-Printed Cards)
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <button
                  onClick={printDataOnlyFront}
                  disabled={printing}
                  className="px-6 py-3 bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-600 hover:to-orange-600 text-white rounded-xl font-semibold transition-all duration-200 transform hover:scale-105 disabled:opacity-50 flex items-center justify-center gap-2"
                >
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"/>
                  </svg>
                  {printing ? 'Printing...' : 'Print Front Data'}
                </button>
                <button
                  onClick={printDataOnlyBack}
                  disabled={printing}
                  className="px-6 py-3 bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-600 hover:to-orange-600 text-white rounded-xl font-semibold transition-all duration-200 transform hover:scale-105 disabled:opacity-50 flex items-center justify-center gap-2"
                >
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"/>
                  </svg>
                  {printing ? 'Printing...' : 'Print Back Data'}
                </button>
                <button
                  onClick={printDualSidePreprint}
                  disabled={printing}
                  className="px-6 py-3 bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-600 hover:to-orange-600 text-white rounded-xl font-semibold transition-all duration-200 transform hover:scale-105 disabled:opacity-50 flex items-center justify-center gap-2"
                >
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"/>
                  </svg>
                  {printing ? 'Printing...' : 'Dual Side Print PREPRINT'}
                </button>
              </div>
            </div>
            
            {/* Staff Info */}
            <div className="mt-6">
              <div className="lg:w-80 mx-auto">
                
                
                <div className="mt-4 space-y-2">
                  <div className="grid grid-cols-2 gap-2">
                    
                  </div>
                  <button
                    onClick={closePreview}
                    className="w-full px-4 py-2 bg-gray-200 text-gray-700 rounded-md hover:bg-gray-300 transition-colors"
                  >
                    Cancel
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Staff/Reissue Cards List */}
      <div className="bg-white/90 backdrop-blur-sm rounded-2xl shadow-xl border border-[#b3cde0]/30 p-6">
        {activeTab === 'new-cards' && (
          filteredStaffMembers.length > 0 ? (
            <div className="space-y-4">
              <h3 className="text-xl font-bold text-[#011f4b] mb-6 flex items-center gap-3">
                <div className="w-2 h-8 bg-gradient-to-b from-[#005b96] to-[#6497b1] rounded-full"></div>
                Ready for Printing ({filteredStaffMembers.length})
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {filteredStaffMembers.map((staff) => {
                  const photoUrl = getPhotoUrl(staff.photoPath)
                  return (
                  <div key={staff.id} className="bg-gradient-to-br from-[#f8fafc] to-[#f1f5f9] border border-[#b3cde0]/30 rounded-xl p-6 hover:shadow-lg transition-all duration-200">
                    <div className="space-y-4">
                      <div className="flex items-center space-x-4">
                        <img
                          src={photoUrl || 'data:image/svg+xml,%3Csvg xmlns="http://www.w3.org/2000/svg" width="64" height="64" viewBox="0 0 64 64"%3E%3Ccircle cx="32" cy="32" r="32" fill="%23e5e7eb"/%3E%3Cpath d="M32 14c-4.4 0-8 3.6-8 8s3.6 8 8 8 8-3.6 8-8-3.6-8-8-8zm0 20c-6.6 0-12 5.4-12 12v4h24v-4c0-6.6-5.4-12-12-12z" fill="%239ca3af"/%3E%3C/svg%3E'}
                          alt={`${staff.firstName} ${staff.lastName}`}
                          className="w-16 h-16 rounded-full object-cover border-2 border-[#6497b1]"
                          onError={(e) => {
                            e.currentTarget.src = 'data:image/svg+xml,%3Csvg xmlns="http://www.w3.org/2000/svg" width="64" height="64" viewBox="0 0 64 64"%3E%3Ccircle cx="32" cy="32" r="32" fill="%23e5e7eb"/%3E%3Cpath d="M32 14c-4.4 0-8 3.6-8 8s3.6 8 8 8 8-3.6 8-8-3.6-8-8-8zm0 20c-6.6 0-12 5.4-12 12v4h24v-4c0-6.6-5.4-12-12-12z" fill="%239ca3af"/%3E%3C/svg%3E'
                          }}
                        />
                        <div className="flex-1">
                          <h4 className="font-semibold text-[#011f4b] text-base">
                            {staff.firstName || ''} {staff.middleName || ''} {staff.lastName || ''}
                          </h4>
                          <p className="text-sm text-[#03396c] font-medium">ID: {staff.empId}</p>
                        </div>
                      </div>
                      
                      <div className="text-sm text-[#03396c] space-y-1">
                        <p><span className="font-medium">Email:</span> {staff.email}</p>
                        <p><span className="font-medium">Phone:</span> {staff.phone}</p>
                        {staff.designation && (
                          <p><span className="font-medium">Designation:</span> {staff.designation}</p>
                        )}
                        {staff.department && (
                          <p><span className="font-medium">Department:</span> {staff.department.name}</p>
                        )}
                      </div>
                      
                      <div className="pt-4">
                        <button
                          onClick={() => previewCard(staff)}
                          className="w-full px-4 py-3 bg-gradient-to-r from-[#005b96] to-[#6497b1] hover:from-[#6497b1] hover:to-[#b3cde0] text-white rounded-xl font-semibold transition-all duration-200 transform hover:scale-105 shadow-lg flex items-center justify-center gap-2"
                        >
                          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 17h2a2 2 0 002-2v-4a2 2 0 00-2-2H5a2 2 0 00-2 2v4a2 2 0 002 2h2m2 4H7a2 2 0 01-2-2v-4a2 2 0 012-2h10a2 2 0 012 2v4a2 2 0 01-2 2zm-6-4h.01M9 17h.01"/>
                          </svg>
                          Preview & Print Card
                        </button>
                      </div>
                    </div>
                  </div>
                  )
                })}
              </div>
            </div>
          ) : (
            <div className="text-center py-12">
              <div className="w-16 h-16 bg-[#b3cde0]/30 rounded-full flex items-center justify-center mx-auto mb-4">
                <svg className="w-8 h-8 text-[#6497b1]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"/>
                </svg>
              </div>
              <p className="text-lg font-medium text-[#03396c] mb-2">No staff members ready for card printing</p>
              <p className="text-sm text-[#6497b1]">
                Staff members will appear here after photo capture is completed
              </p>
            </div>
          )
        )}
        
        {activeTab === 'reissue-cards' && (
          filteredReissueRequests.length > 0 ? (
            <div className="space-y-4">
              <h3 className="text-xl font-bold text-[#011f4b] mb-6 flex items-center gap-3">
                <div className="w-2 h-8 bg-gradient-to-b from-[#005b96] to-[#6497b1] rounded-full"></div>
                Approved Reissue Requests ({filteredReissueRequests.length})
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {filteredReissueRequests.map((request) => (
                  <div key={request.id} className="bg-gradient-to-br from-[#fff7ed] to-[#ffedd5] border border-[#fb923c]/30 rounded-xl p-6 hover:shadow-lg transition-all duration-200">
                    <div className="space-y-4">
                      <div className="flex items-center justify-between mb-2">
                        <span className="px-3 py-1 bg-orange-100 text-orange-800 text-xs font-semibold rounded-full border border-orange-200">
                          🔄 REISSUE
                        </span>
                      </div>
                      <div className="flex items-center space-x-4">
                        <img
                          src={`${getBackendUrl()}/${getEmployeePhotoPath(request.employee)}`}
                          alt={`${request.employee?.firstName} ${request.employee?.lastName}`}
                          className="w-16 h-16 rounded-full object-cover border-2 border-orange-400"
                          onError={(e) => {
                            e.currentTarget.src = 'data:image/svg+xml,%3Csvg xmlns="http://www.w3.org/2000/svg" width="64" height="64" viewBox="0 0 64 64"%3E%3Ccircle cx="32" cy="32" r="32" fill="%23e5e7eb"/%3E%3Cpath d="M32 14c-4.4 0-8 3.6-8 8s3.6 8 8 8 8-3.6 8-8-3.6-8-8-8zm0 20c-6.6 0-12 5.4-12 12v4h24v-4c0-6.6-5.4-12-12-12z" fill="%239ca3af"/%3E%3C/svg%3E'
                          }}
                        />
                        <div>
                          <h4 className="font-semibold text-[#011f4b]">
                            {request.employee?.firstName} {request.employee?.lastName}
                          </h4>
                          <p className="text-sm text-[#03396c]">ID: {request.employee?.empId}</p>
                        </div>
                      </div>
                      
                      <div className="text-sm text-[#03396c] space-y-1">
                        {request.employee?.designation && (
                          <p><span className="font-medium">Designation:</span> {request.employee.designation}</p>
                        )}
                        {request.employee?.department && (
                          <p><span className="font-medium">Department:</span> {request.employee.department.name}</p>
                        )}
                        <p className="text-orange-700 font-medium mt-2">
                          <span className="font-semibold">Reason:</span> {request.reason || 'Not specified'}
                        </p>
                      </div>
                      
                      <div className="pt-4">
                        <button
                          onClick={() => previewReissueCard(request)}
                          className="w-full px-4 py-3 bg-gradient-to-r from-orange-500 to-orange-600 hover:from-orange-600 hover:to-orange-700 text-white rounded-xl font-semibold transition-all duration-200 transform hover:scale-105 shadow-lg flex items-center justify-center gap-2"
                        >
                          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 17h2a2 2 0 002-2v-4a2 2 0 00-2-2H5a2 2 0 00-2 2v4a2 2 0 002 2h2m2 4H7a2 2 0 01-2-2v-4a2 2 0 012-2h10a2 2 0 012 2v4a2 2 0 01-2 2zm-6-4h.01M9 17h.01"/>
                          </svg>
                          Preview & Print Reissue Card
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <div className="text-center py-12">
              <div className="w-16 h-16 bg-orange-100 rounded-full flex items-center justify-center mx-auto mb-4">
                <svg className="w-8 h-8 text-orange-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15"/>
                </svg>
              </div>
              <p className="text-lg font-medium text-[#03396c] mb-2">No approved reissue requests</p>
              <p className="text-sm text-[#6497b1]">
                Approved reissue requests will appear here
              </p>
            </div>
          )
        )}
      </div>
      </div>
    </div>
  )
}

export default StaffCardPrinting
