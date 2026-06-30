'use client'

import React, { useState, useEffect, useRef } from 'react'
import { getBackendUrl } from '@/lib/config'
import { apiClient } from '@/lib/api'
import { Card } from '@/components/ui/Card'
import { QRCodeSVG } from 'qrcode.react'
import QRCode from 'qrcode'
import { useRouter } from 'next/navigation'

interface StudentForPrinting {
  id: string
  firstName: string
  middleName?: string
  lastName: string
  registrationNo: string
  email: string
  phone: string
  photoPath: string
  bloodGroup?: string
  address?: string
  rollNumber?: string
  currentSemester: number
  program: {
    id: string
    programName: string
    durationYears?: number
    department: {
      id: string
      departmentName: string
      faculty: {
        id: string
        facultyName: string
      }
    }
  }
  section?: {
    id: string
    name: string
    academicYear: string
  }
  createdAt: string
  batchStartDate?: string
  expiryDate?: string
}

export default function CardPrinting() {
  const [activeTab, setActiveTab] = useState<'new-cards' | 'reissue-cards'>('new-cards')
  const [students, setStudents] = useState<StudentForPrinting[]>([])
  const [reissueRequests, setReissueRequests] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [searchQuery, setSearchQuery] = useState('')
  const [selectedStudent, setSelectedStudent] = useState<StudentForPrinting | null>(null)
  const [selectedReissue, setSelectedReissue] = useState<any | null>(null)
  const [showPreview, setShowPreview] = useState(false)
  const [printing, setPrinting] = useState(false)
  const [userDepartment, setUserDepartment] = useState<string | null>(null)
  
  // Print refs
  const printRef = useRef<HTMLDivElement>(null)

  // Detect user's department on mount
  useEffect(() => {
    const detectDepartment = async () => {
      try {
        const profile = await apiClient.getProfile()
        if (profile && profile.success && profile.user) {
          const deptPerms = profile.user.departmentPermissions || []
          // Find department with card_printing permission
          const dept = deptPerms.find((d: any) => 
            d.permissions && d.permissions.card_printing === true
          )
          if (dept) {
            setUserDepartment(dept.department)
          }
        }
      } catch (err) {
        console.error('Error detecting department:', err)
      }
    }
    detectDepartment()
  }, [])

  useEffect(() => {
    if (activeTab === 'new-cards') {
      fetchStudentsForPrinting()
    } else if (activeTab === 'reissue-cards') {
      fetchApprovedReissueRequests()
    }
  }, [activeTab, userDepartment])

  const fetchStudentsForPrinting = async () => {
    try {
      setLoading(true)
      setError(null)
      
      // Determine the correct endpoint based on user's department
      let endpoint = '/student-approvals/ready-for-printing?limit=100'
      if (userDepartment === 'REGISTRAR') {
        endpoint = '/registrar-approvals/ready-for-printing?limit=100'
      }
      
      // Fetch students ready for printing (includes isPrinted filter)
      const response = await apiClient.get<{
        success: boolean
        data: StudentForPrinting[]
      }>(endpoint)

      if (response.success) {
        // Data already filtered by backend to show only unprinted cards
        console.log('Fetched students for printing:', response.data)
        if (response.data && response.data.length > 0) {
          console.log('First student sample:', response.data[0])
          console.log('First student program:', response.data[0].program)
        }
        setStudents(response.data || [])
      } else {
        setError('Failed to fetch students ready for printing')
      }
    } catch (err: any) {
      console.error('Error fetching students:', err)
      setError(err.response?.data?.error || 'Failed to fetch students')
    } finally {
      setLoading(false)
    }
  }

  const fetchApprovedReissueRequests = async () => {
    try {
      setLoading(true)
      setError(null)
      
      // Fetch approved reissue requests ready for printing
      const response = await apiClient.request({
        url: '/card-management/pending-requests',
        method: 'get',
        params: { type: 'reissue', status: 'approved', employeeType: 'student' }
      })

      if (response && response.success) {
        setReissueRequests(response.data.requests || [])
      } else {
        setError('Failed to fetch approved reissue requests')
      }
    } catch (err: any) {
      console.error('Error fetching reissue requests:', err)
      setError(err.message || 'Failed to fetch reissue requests')
    } finally {
      setLoading(false)
    }
  }

  const searchData = async () => {
    if (!searchQuery.trim()) {
      if (activeTab === 'new-cards') {
        fetchStudentsForPrinting()
      } else {
        fetchApprovedReissueRequests()
      }
      return
    }

    if (activeTab === 'new-cards') {
      try {
        setLoading(true)
        const response = await apiClient.get<{
          success: boolean
          data: {
            students: StudentForPrinting[]
          }
        }>(`/students/approved?search=${encodeURIComponent(searchQuery)}&limit=50`)

        if (response.success) {
          const readyForPrinting = response.data.students.filter(student => student.photoPath)
          setStudents(readyForPrinting || [])
        } else {
          setError('No students found')
        }
      } catch (err: any) {
        console.error('Error searching students:', err)
        setError('Search failed')
      } finally {
        setLoading(false)
      }
    } else {
      // For reissue requests, we'll filter on the frontend for now
      // In a real implementation, you'd search via API
    }
  }

  const previewCard = (student: StudentForPrinting) => {
    console.log('=== PREVIEW CARD DEBUG ===')
    console.log('Full student object:', student)
    console.log('Program object:', student.program)
    console.log('Program name:', student.program?.programName)
    console.log('Department object:', student.program?.department)
    console.log('Department name:', student.program?.department?.departmentName)
    console.log('Faculty name:', student.program?.department?.faculty?.facultyName)
    setSelectedStudent(student)
    setSelectedReissue(null)
    setShowPreview(true)
  }

  const previewReissueCard = (reissueRequest: any) => {
    console.log('=== PREVIEW REISSUE DEBUG ===')
    console.log('Full reissue object:', reissueRequest)
    console.log('Student/Employee data:', reissueRequest.student || reissueRequest.employee)
    setSelectedReissue(reissueRequest)
    setSelectedStudent(null)
    setShowPreview(true)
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
    if (!selectedStudent && !selectedReissue) return

    try {
      setPrinting(true)
      
      // Get the appropriate data based on whether it's a new card or reissue
      const cardData = selectedStudent || selectedReissue?.student || selectedReissue?.employee
      const cardId = selectedStudent?.registrationNo || selectedReissue?.student?.registrationNo || selectedReissue?.employee?.empId || ''
      
      // Generate card number
      const cardNumber = `SGT${Date.now().toString().slice(-6)}${cardId.slice(-4)}`
      
      if (selectedStudent) {
        // Mark card as printed in the backend
        try {
          // Use department-specific endpoint
          const endpoint = userDepartment === 'REGISTRAR' 
            ? `/registrar-approvals/mark-printed/${selectedStudent.id}`
            : `/student-approvals/mark-printed/${selectedStudent.id}`
          
          await apiClient.request({
            url: endpoint,
            method: 'post'
          })
          console.log('Card marked as printed in database')
        } catch (err) {
          console.error('Error marking card as printed:', err)
          // Continue with the print flow even if the API call fails
        }

        // Remove from students list (they've been printed)
        setStudents(prev => prev.filter(s => s.id !== selectedStudent.id))
      } else if (selectedReissue) {
        // For reissue cards, mark as printed in the backend
        try {
          await apiClient.request({
            url: `/card-management/reissue-request/${selectedReissue.id}/mark-printed`,
            method: 'post'
          })
          console.log('Reissue card marked as printed in database')
        } catch (err) {
          console.error('Error marking reissue card as printed:', err)
          // Continue with the print flow even if the API call fails
        }

        // Remove from reissue requests list
        setReissueRequests(prev => prev.filter(r => r.id !== selectedReissue.id))
      }
      
      // Extract data BEFORE closing preview - handle both new student cards and reissue cards
      const cardHolder = selectedStudent || selectedReissue?.student || selectedReissue?.employee
      const name = cardHolder 
        ? `${cardHolder.firstName} ${cardHolder.lastName}`
        : 'ID Card'
      const firstName = cardHolder?.firstName || ''
      const middleName = cardHolder?.middleName || ''
      const lastName = cardHolder?.lastName || ''
      const photoPath = cardHolder?.photoPath || ''
      const phone = cardHolder?.phone || ''
      const registrationNo = selectedStudent?.registrationNo || selectedReissue?.student?.registrationNo || selectedReissue?.employee?.empId || ''
      const programShortName = selectedStudent?.program?.shortName || selectedReissue?.student?.program?.shortName || selectedReissue?.employee?.designation || 'Program not assigned'
      const addressText = selectedStudent?.address || selectedReissue?.student?.address || selectedReissue?.employee?.department?.departmentName || 'SGT University, Gurugram'
      const addressLines = formatAddressLines(addressText)
      const expiryDate = selectedStudent?.expiryDate || selectedReissue?.student?.expiryDate || selectedReissue?.employee?.expiryDate || ''
      
      console.log('=== PRINT DATA DEBUG ===')
      console.log('selectedStudent:', selectedStudent)
      console.log('selectedStudent?.program:', selectedStudent?.program)
      console.log('programShortName extracted:', programShortName)
      console.log('selectedReissue:', selectedReissue)
      
      // Generate QR code data URL for public profile
      const profileURL = `${window.location.origin}/public/profile/${registrationNo}`
      const qrDataURL = await QRCode.toDataURL(profileURL, {
        errorCorrectionLevel: 'M',
        width: 100,
        margin: 1
      })
      
      // Format program text - break into lines if exceeds 26 characters
      const fullProgramText = programShortName
      console.log('fullProgramText:', fullProgramText)
      let programTextFormatted = fullProgramText
      if (fullProgramText.length > 26) {
  // 1. Check if the 26th character is a space (perfect case)
  if (fullProgramText[26] === ' ') {
    // If it is a space, we can break cleanly at 26
    const line1 = fullProgramText.substring(0, 26);
    const line2 = fullProgramText.substring(27); // Start line 2 after the space
    programTextFormatted = `${line1}<br/>${line2}`;
  } else {
    // 2. Find the last space before the 26th character
    let breakIndex = fullProgramText.lastIndexOf(' ', 26);
    
    if (breakIndex > 0) {
      // Break at the last found space
      const line1 = fullProgramText.substring(0, breakIndex);
      const line2 = fullProgramText.substring(breakIndex + 1); // Start line 2 after the space
      programTextFormatted = `${line1}<br/>${line2}`;
    } else {
      // 3. Fallback: If no space is found before 26 (e.g., one long word),
      // we must break at 26 to fit the card.
      const line1 = fullProgramText.substring(0, 26);
      const line2 = fullProgramText.substring(26);
      programTextFormatted = `${line1}<br/>${line2}`;
    }
  }
}
      
      // Get backend URL for photo path
      const backendUrl = getBackendUrl()
      const photoUrl = `${backendUrl}/${photoPath}`
      
      // Open print in new window with proper content
      const printWindow = window.open('', '_blank', 'width=800,height=600')
      if (!printWindow) {
        alert('Please allow popups to print cards')
        return
      }
      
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
                font-color: red;
              }
              
              html, body {
                width: 100%;
                min-height: 100%;
                background: #f0f0f0;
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
              
              .front-card {
                ${dataOnly ? '' : "background-image: url('/background/student_card_front.png');"}
              }
              
              .back-card {
                ${dataOnly ? '' : "background-image: url('/background/student_card_back.png');"}
              }
              
              /* Data-only mode - ensure white/transparent background */
              ${dataOnly ? `
              .card-side {
                background: transparent !important;
              }
              ` : ''}
              
              .card-overlay {
                position: absolute;
                width: 100%;
                height: 100%;
                top: 0;
                left: 0;
              }
              
              .front-photo {
                position: absolute;
                top: 11.1mm;
                left: 24.6mm;
                width: 21mm;
                height: 21mm;
                border-radius: 50%;
                overflow: hidden;
                display: flex;
                align-items: center;
                justify-content: center;
                -webkit-print-color-adjust: exact;
                print-color-adjust: exact;
                backface-visibility: hidden;
                -webkit-backface-visibility: hidden;
                image-rendering: -webkit-optimize-contrast;
                image-rendering: smooth;
                transform: translateZ(0);
              }
              
              .front-photo img {
                width: 100%;
                height: 100%;
                object-fit: cover;
                object-position: center;
                transform: rotate(-90deg);
                border-radius: 50%;
                image-rendering: smooth;
                image-rendering: -webkit-optimize-contrast;
                image-rendering: high-quality;
                -webkit-font-smoothing: subpixel-antialiased;
                -moz-osx-font-smoothing: grayscale;
                font-smooth: always;
                -webkit-filter: contrast(1.05) brightness(1.02);
                filter: contrast(1.05) brightness(1.02);
                backface-visibility: hidden;
                -webkit-backface-visibility: hidden;
                transform-style: preserve-3d;
                will-change: transform;
                image-orientation: from-image;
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
                font-size: 8.9pt;
                color: #000;
                white-space: nowrap;
              }
              
              .front-program {
                position: absolute;
                top: 40%;
                left: 33mm;
                transform: translateY(-50%) rotate(-90deg);
                transform-origin: center;
                width: 50mm;
                text-align: center;
                font-weight: 550;
                font-size: 6pt;
                color: #000000ff;
                white-space: normal;
                overflow-wrap: break-word;
                word-wrap: break-word;
                line-height: 1.2;
              }
              
              .front-id {
                position: absolute;
                top: 40%;
                left: 37.1mm;
                transform: translateY(-50%) rotate(-90deg);
                transform-origin: center;
                width: 50mm;
                text-align: center;
                font-size: 6pt;
                color: #000;
                font-weight: 550;
                white-space: nowrap;
              }
              
              .front-expiry {
                position: absolute;
                top: 40%;
                left: 40mm;
                transform: translateY(-50%) rotate(-90deg);
                transform-origin: center;
                width: 50mm;
                text-align: center;
                font-size: 6pt;
                font-weight: 550;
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
                top: 39.5%;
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
                          <img src="${photoUrl}" alt="${firstName} ${lastName}" />
                        </div>
                        <div class="front-name">${firstName} ${middleName} ${lastName}</div>
                        <div class="front-program">${programTextFormatted}</div>
                        <div class="front-id">Student ID: ${registrationNo}</div>
                        <div class="front-expiry">Valid up to: ${expiryDate || 'N/A'}</div>
                        <div class="front-qr">
                          <img src="${qrDataURL}" alt="QR Code" />
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              ` : ''}
              ${(side === 'back' || side === 'dual') ? `
                <div class="print-page ${side === 'dual' ? 'dual-back-rotated' : ''}">
                  <div class="card-container">
                    <div class="card-side back-card">
                      <div class="card-overlay">
                        <div class="back-blood">${selectedStudent?.bloodGroup || selectedReissue?.student?.bloodGroup || '-'}</div>
                        <div class="back-phone">${phone}</div>
                        ${addressLines.map((line, index) => `<div class="back-address-line${index + 1}">${line}</div>`).join('')}
                      </div>
                    </div>
                  </div>
                </div>
              ` : ''}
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

  const filteredStudents = activeTab === 'new-cards' ? students.filter(student => {
    if (!searchQuery.trim()) return true // Show all when search is empty
    const query = searchQuery.toLowerCase()
    return student.firstName.toLowerCase().includes(query) ||
      student.lastName?.toLowerCase().includes(query) ||
      student.registrationNo.toLowerCase().includes(query) ||
      student.email.toLowerCase().includes(query)
  }) : []

  const filteredReissueRequests = activeTab === 'reissue-cards' ? reissueRequests.filter(request => {
    const holder = request.student || request.employee
    return holder && (
      holder.firstName?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      holder.lastName?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      holder.registrationNo?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      holder.empId?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      request.reason?.toLowerCase().includes(searchQuery.toLowerCase())
    )
  }) : []

  if (loading && (activeTab === 'new-cards' ? students.length === 0 : reissueRequests.length === 0)) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-[#f8fafc] via-white to-[#f1f5f9] p-6">
        <div className="flex items-center justify-center py-20">
          <div className="text-center">
            <div className="inline-block animate-spin rounded-full h-16 w-16 border-4 border-[#6497b1] border-t-[#005b96] mx-auto mb-6"></div>
            <p className="text-lg font-medium text-[#03396c]">
              Loading {activeTab === 'new-cards' ? 'students ready for printing' : 'approved reissue requests'}...
            </p>
          </div>
        </div>
      </div>
    )
  }
const router = useRouter()
  return (
    <div className="min-h-screen bg-gradient-to-br from-[#f8fafc] via-white to-[#f1f5f9] p-1">
      <div className="max-w-7xl mx-auto space-y-8">
        {/* Header Section */}
        
      <div className="mb-8 bg-gradient-to-r from-[#011f4b] to-[#005b96] rounded-2xl p-6 shadow-2xl">
        <div className="flex items-center justify-between">
          
          {/* ✅ LEFT SIDE (Icon + Title + Subtitle) */}
          <div className="flex items-center space-x-3">
            <div className="w-12 h-12 bg-white/20 rounded-xl flex items-center justify-center backdrop-blur-sm">
              <span className="text-2xl">📸</span>
            </div>
      
            <div>
              <h1 className="text-3xl font-bold text-white">
                Card Printing Studio
              </h1>
      
              <p className="text-[#b3cde0] text-sm mt-1">
                Professional ID card printing system for approved students with captured photos
                         
              </p>
            </div>
          </div>
      
          {/* ✅ RIGHT SIDE (Back Button aligned perfectly) */}
          <div className="flex gap-3">
            <button
              onClick={() => router.back()}
              className="px-6 py-3 bg-gradient-to-r from-[#005b96] to-[#6497b1] hover:from-[#6497b1] hover:to-[#b3cde0] text-white rounded-xl font-semibold transition-all duration-200 transform hover:scale-105 shadow-lg flex items-center gap-2"
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 19l-7-7m0 0l7-7m-7 7h18" />
              </svg>
              Back
            </button>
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
              { id: 'new-cards', label: 'New ID Cards', icon: (
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4"/>
                </svg>
              ), count: students.length },
              { id: 'reissue-cards', label: 'Reissue Cards', icon: (
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15"/>
                </svg>
              ), count: reissueRequests.length }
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
                <span className="bg-white/20 text-xs px-2 py-1 rounded-full">
                  {tab.count}
                </span>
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
                placeholder="Search students by name, registration no, or email..."
                className="flex-1 px-4 py-3 border border-[#b3cde0]/50 rounded-xl focus:ring-2 focus:ring-[#005b96] focus:border-[#005b96] transition-all duration-200"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                onKeyPress={(e) => e.key === 'Enter' && searchData()}
              />
              <button
                onClick={searchData}
                className="px-6 py-3 bg-gradient-to-r from-[#005b96] to-[#6497b1] hover:from-[#6497b1] hover:to-[#b3cde0] text-white rounded-xl font-semibold transition-all duration-200 transform hover:scale-105 shadow-lg"
              >
                Search
              </button>
            </div>
          </div>
        </div>

      {/* Card Preview Modal */}
      {showPreview && (selectedStudent || selectedReissue) && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="rounded-lg p-6 max-w-6xl w-full mx-4 max-h-[90vh] overflow-y-auto bg-[#e7e7e7]">

            <div className="flex justify-between items-center mb-6">
              <h3 className="text-lg font-semibold text-[#03396c]">
                Card Preview{selectedReissue ? ' (Reissue)' : ''} - {
                  selectedStudent 
                    ? `${selectedStudent.firstName} ${selectedStudent.lastName}`
                    : selectedReissue?.student 
                      ? `${selectedReissue.student.firstName} ${selectedReissue.student.lastName}`
                      : selectedReissue?.employee
                        ? `${selectedReissue.employee.firstName} ${selectedReissue.employee.lastName}`
                        : 'Unknown'
                }
              </h3>
              <button
                onClick={() => setShowPreview(false)}
                className="text-gray-500 hover:text-gray-700 text-2xl"
              >
                ✕
              </button>
            </div>
            <br></br>
            <br></br>
            <br></br>
            <div className="flex flex-col lg:flex-row gap-8 items-center justify-center">
              <br></br>
              <br></br>
              <br></br>
              {/* Front Side Preview - Iframe with Actual Print HTML */}
              <div className="relative rotate-90" style={{ width: '340px', height: '214px', border: '2px solid #e5e7eb', borderRadius: '8px', overflow: 'hidden' }}>
                <iframe
                  srcDoc={(() => {
                    const firstName = selectedStudent?.firstName || selectedReissue?.student?.firstName || selectedReissue?.employee?.firstName || '';
                    const middleName = selectedStudent?.middleName || selectedReissue?.student?.middleName || selectedReissue?.employee?.middleName || '';
                    const lastName = selectedStudent?.lastName || selectedReissue?.student?.lastName || selectedReissue?.employee?.lastName || '';
                    const cardHolder = selectedStudent || selectedReissue?.student;
                    const photoPath = selectedStudent?.photoPath || selectedReissue?.student?.photoPath || selectedReissue?.employee?.photoPath || '';
                    const cleanPath = photoPath.startsWith('/') ? photoPath.substring(1) : photoPath;
                    const photoUrl = `${getBackendUrl()}/${cleanPath}`;
                    const regNo = selectedStudent?.registrationNo || selectedReissue?.student?.registrationNo || selectedReissue?.employee?.empId || 'ID';
                    const programShortName = selectedStudent?.program?.shortName || selectedReissue?.student?.program?.shortName || selectedReissue?.employee?.designation || 'Program';
                    const fullProgramText = programShortName;
                    let programTextFormatted = fullProgramText;
                    if (fullProgramText.length > 26) {
  // 1. Check if the 26th character is a space (perfect case)
  if (fullProgramText[26] === ' ') {
    // If it is a space, we can break cleanly at 26
    const line1 = fullProgramText.substring(0, 26);
    const line2 = fullProgramText.substring(27); // Start line 2 after the space
    programTextFormatted = `${line1}<br/>${line2}`;
  } else {
    // 2. Find the last space before the 26th character
    let breakIndex = fullProgramText.lastIndexOf(' ', 26);
    
    if (breakIndex > 0) {
      // Break at the last found space
      const line1 = fullProgramText.substring(0, breakIndex);
      const line2 = fullProgramText.substring(breakIndex + 1); // Start line 2 after the space
      programTextFormatted = `${line1}<br/>${line2}`;
    } else {
      // 3. Fallback: If no space is found before 26 (e.g., one long word),
      // we must break at 26 to fit the card.
      const line1 = fullProgramText.substring(0, 26);
      const line2 = fullProgramText.substring(26);
      programTextFormatted = `${line1}<br/>${line2}`;
    }
  }
}
                    return `
                      <!DOCTYPE html>
                      <html>
                        <head>
                          <style>
                            * { margin: 0; padding: 0; box-sizing: border-box; }
                            html, body { width: 86mm; height: 54mm; margin: 0; padding: 0; overflow: hidden; font-family: Arial, sans-serif; }
                            .card-container { width: 86mm; height: 54mm; position: relative; }
                            .card-side { width: 86mm; height: 54mm; position: relative; background-size: 100% 100%; background-position: center center; background-repeat: no-repeat; }
                            .front-card { background-image: url('/background/student_card_front.png'); }
                            .card-overlay { position: absolute; width: 100%; height: 100%; top: 0; left: 0; }
                            .front-photo { position: absolute; top: 10.4mm; left: 24.5mm; width: 21.2mm; height: 21.2mm; border-radius: 50%; overflow: hidden; display: flex; align-items: center; justify-content: center; -webkit-print-color-adjust: exact; print-color-adjust: exact; backface-visibility: hidden; -webkit-backface-visibility: hidden; image-rendering: -webkit-optimize-contrast; image-rendering: smooth; transform: translateZ(0); }
                            .front-photo img { width: 100%; height: 100%; object-fit: cover; object-position: center; transform: rotate(-90deg); border-radius: 50%; image-rendering: smooth; image-rendering: -webkit-optimize-contrast; image-rendering: high-quality; -webkit-font-smoothing: subpixel-antialiased; -moz-osx-font-smoothing: grayscale; font-smooth: always; -webkit-filter: contrast(1.05) brightness(1.02); filter: contrast(1.05) brightness(1.02); backface-visibility: hidden; -webkit-backface-visibility: hidden; transform-style: preserve-3d; will-change: transform; image-orientation: from-image; }
                            .front-name { position: absolute; top: 40%; left: 26.8mm; transform: translateY(-50%) rotate(-90deg); transform-origin: center; width: 50mm; text-align: center; font-weight: bold; font-size: 8pt; color: #000; white-space: nowrap; }
                            .front-program { position: absolute; top: 40%; left: 31.5mm; transform: translateY(-50%) rotate(-90deg); transform-origin: center; width: 50mm; text-align: center; font-size: 7pt; color: #1f2937; white-space: normal; overflow-wrap: break-word; word-wrap: break-word; line-height: 1.2; }
                            .front-id { position: absolute; top: 40%; left: 36.3mm; transform: translateY(-50%) rotate(-90deg); transform-origin: center; width: 50mm; text-align: center; font-size: 7pt; font-weight: bold; color: #000; white-space: nowrap; }
                            .front-expiry { position: absolute; top: 40%; left: 40mm; transform: translateY(-50%) rotate(-90deg); transform-origin: center; width: 50mm; text-align: center; font-size: 6pt; font-weight: bold; color: #000; white-space: nowrap; }
                            .front-qr { position: absolute; top: 40%; left: 68mm; transform: translateY(-50%); width: 16mm; height: 16mm; }
                            .front-qr img { width: 100%; height: 100%; display: block; }
                          </style>
                        </head>
                        <body>
                          <div class="card-container">
                            <div class="card-side front-card">
                              <div class="card-overlay">
                                <div class="front-photo">
                                  <img src="${photoUrl}" alt="${firstName} ${lastName}" />
                                </div>
                                <div class="front-name">${firstName} ${middleName} ${lastName}</div>
                                <div class="front-program">${programTextFormatted}</div>
                                <div class="front-id">Student ID: ${regNo}</div>
                                <div class="front-expiry">Valid up to: ${selectedStudent?.expiryDate || selectedReissue?.student?.expiryDate || selectedReissue?.employee?.expiryDate || 'N/A'}</div>
                                <div class="front-qr">
                                  <img src="https://api.qrserver.com/v1/create-qr-code/?size=60x60&data=${encodeURIComponent(window.location.origin + '/public/profile/' + regNo)}" alt="QR" />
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
                    const phone = (selectedStudent || selectedReissue?.student || selectedReissue?.employee)?.phone || '';
                    const address = selectedStudent?.address || selectedReissue?.student?.address || selectedReissue?.employee?.department?.departmentName || 'SGT University, Gurugram';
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
                            .back-card { background-image: url('/background/student_card_back.png'); }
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
                                <div class="back-blood">${selectedStudent?.bloodGroup || selectedReissue?.student?.bloodGroup || '-'}</div>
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
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 17h2a2 2 0 002-2v-4a2 2 0 00-2-2H5a2 2 0 00-2 2v4a2 2 0 002 2h2m2 4H7a2 2 0 01-2-2v-4a2 2 0 012-2h10a2 2 0 012 2v4a2 2 0 01-2 2zm-6-4h.01M9 17h.01"/>
                  </svg>
                  {printing ? 'Printing...' : 'Print Front'}
                </button>
                <button
                  onClick={printCardBack}
                  disabled={printing}
                  className="px-6 py-3 bg-gradient-to-r from-[#005b96] to-[#6497b1] hover:from-[#03396c] hover:to-[#011f4b] text-white rounded-xl font-semibold transition-all duration-200 transform hover:scale-105 disabled:opacity-50 flex items-center justify-center gap-2"
                >
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 17h2a2 2 0 002-2v-4a2 2 0 00-2-2H5a2 2 0 00-2 2v4a2 2 0 002 2h2m2 4H7a2 2 0 01-2-2v-4a2 2 0 012-2h10a2 2 0 012 2v4a2 2 0 01-2 2zm-6-4h.01M9 17h.01"/>
                  </svg>
                  {printing ? 'Printing...' : 'Print Back'}
                </button>
                <button
                  onClick={printDualSideFull}
                  disabled={printing}
                  className="px-6 py-3 bg-gradient-to-r from-[#005b96] to-[#6497b1] hover:from-[#03396c] hover:to-[#011f4b] text-white rounded-xl font-semibold transition-all duration-200 transform hover:scale-105 disabled:opacity-50 flex items-center justify-center gap-2"
                >
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"/>
                  </svg>
                  {printing ? 'Printing...' : 'Dual Side Print Full'}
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
            
            <button
              onClick={() => setShowPreview(false)}
              className="mt-4 w-full px-6 py-3 bg-gray-600 hover:bg-gray-700 text-white rounded-xl font-semibold transition-all duration-200"
            >
              Close Preview
            </button>
          </div>
        </div>
      )}

        {/* New ID Cards Tab */}
        {activeTab === 'new-cards' && (
          <div className="bg-white/90 backdrop-blur-sm rounded-2xl shadow-xl border border-[#b3cde0]/30 p-6">
            <h3 className="text-xl font-bold text-[#011f4b] mb-6 flex items-center gap-3">
              <div className="w-2 h-8 bg-gradient-to-b from-[#005b96] to-[#6497b1] rounded-full"></div>
              Students Ready for Card Printing ({filteredStudents.length})
            </h3>
          
          {filteredStudents.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {filteredStudents.map((student) => (
                <div key={student.id} className="bg-gradient-to-br from-[#f8fafc] to-[#f1f5f9] border border-[#b3cde0]/30 rounded-xl p-6 hover:shadow-lg transition-all duration-200">
                  <div className="space-y-4">
                    <div className="flex items-center space-x-4">
                      <img
                        src={`${getBackendUrl()}/${student.photoPath}`}
                        alt={`${student.firstName} ${student.lastName}`}
                        className="w-16 h-16 rounded-full object-cover border-2 border-[#6497b1]"
                      />
                      <div>
                        <h4 className="font-semibold text-[#011f4b]">
                          {student.firstName} {student.middleName} {student.lastName}
                        </h4>
                        <p className="text-sm text-[#03396c]">Reg: {student.registrationNo}</p>
                        {student.rollNumber && (
                          <p className="text-sm text-[#6497b1]">Roll: {student.rollNumber}</p>
                        )}
                      </div>
                    </div>
                    
                    <div className="text-sm text-[#03396c] space-y-1">
                      <p><span className="font-medium">Email:</span> {student.email}</p>
                      <p><span className="font-medium">Phone:</span> {student.phone}</p>
                      <p><span className="font-medium">Semester:</span> {student.currentSemester}</p>
                      <p><span className="font-medium">Program:</span> {student.program?.shortName || student.program?.programName || 'Program not assigned'}</p>
                      <p><span className="font-medium">Department:</span> {student.program?.department?.departmentName || 'Department not assigned'}</p>
                    </div>
                    
                    <div className="pt-4">
                      <button
                        onClick={() => previewCard(student)}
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
              ))}
            </div>
          ) : (
            <div className="text-center py-12">
              <div className="w-16 h-16 bg-[#b3cde0]/30 rounded-full flex items-center justify-center mx-auto mb-4">
                <svg className="w-8 h-8 text-[#6497b1]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"/>
                </svg>
              </div>
              <p className="text-lg font-medium text-[#03396c] mb-2">
                {searchQuery ? 'No students found matching your search.' : 'No students ready for card printing.'}
              </p>
              {searchQuery && (
                <button
                  onClick={() => {
                    setSearchQuery('')
                    if (activeTab === 'new-cards') {
                      fetchStudentsForPrinting()
                    } else {
                      fetchApprovedReissueRequests()
                    }
                  }}
                  className="text-[#005b96] hover:text-[#011f4b] font-semibold"
                >
                  Clear search
                </button>
              )}
            </div>
          )}
          </div>
        )}

        {/* Reissue Cards Tab */}
        {activeTab === 'reissue-cards' && (
          <div className="bg-white/90 backdrop-blur-sm rounded-2xl shadow-xl border border-[#b3cde0]/30 p-6">
            <h3 className="text-xl font-bold text-[#011f4b] mb-6 flex items-center gap-3">
              <div className="w-2 h-8 bg-gradient-to-b from-[#005b96] to-[#6497b1] rounded-full"></div>
              Approved Reissue Requests ({filteredReissueRequests.length})
            </h3>
            
            {filteredReissueRequests.length > 0 ? (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {filteredReissueRequests.map((request) => (
                  <div key={request.id} className="bg-gradient-to-br from-[#f8fafc] to-[#f1f5f9] border border-[#b3cde0]/30 rounded-xl p-6 hover:shadow-lg transition-all duration-200">
                    <div className="space-y-4">
                      <div className="flex items-center justify-between gap-4">
                        <div className="flex items-center space-x-4">
                          <img
                            src={`${getBackendUrl()}/${request.student?.photoPath || request.employee?.photoPath}`}
                            alt={`${request.student?.firstName || request.employee?.firstName} ${request.student?.lastName || request.employee?.lastName}`}
                            className="w-16 h-16 rounded-full object-cover border-2 border-[#6497b1]"
                          />
                          <div>
                            <h4 className="font-semibold text-[#011f4b]">
                              {request.student ? 
                                `${request.student.firstName} ${request.student.lastName}` :
                                `${request.employee?.firstName} ${request.employee?.lastName}`
                              }
                            </h4>
                            <p className="text-sm text-[#03396c]">
                              {request.student ? 
                                `Reg: ${request.student.registrationNo}` :
                                `Emp: ${request.employee?.empId}`
                              }
                            </p>
                          </div>
                        </div>
                        <span className="px-3 py-1 bg-green-100 text-green-800 text-xs font-semibold rounded-full whitespace-nowrap">
                          Approved
                        </span>
                      </div>
                      
                      <div className="text-sm text-[#03396c] space-y-1">
                        <p><span className="font-semibold">Reason:</span> {request.reason}</p>
                        <p><span className="font-semibold">Requested:</span> {new Date(request.createdAt).toLocaleDateString()}</p>
                        <p><span className="font-semibold">Approved:</span> {new Date(request.approvedAt).toLocaleDateString()}</p>
                        {request.paymentAmount > 0 && (
                          <p><span className="font-semibold">Amount:</span> ₹{request.paymentAmount}</p>
                        )}
                      </div>
                      
                      <div className="pt-4">
                        <button
                          onClick={() => previewReissueCard(request)}
                          className="w-full px-4 py-3 bg-gradient-to-r from-[#005b96] to-[#6497b1] hover:from-[#6497b1] hover:to-[#b3cde0] text-white rounded-xl font-semibold transition-all duration-200 transform hover:scale-105 shadow-lg flex items-center justify-center gap-2"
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
            ) : (
              <div className="text-center py-12">
                <div className="w-16 h-16 bg-[#b3cde0]/30 rounded-full flex items-center justify-center mx-auto mb-4">
                  <svg className="w-8 h-8 text-[#6497b1]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15"/>
                  </svg>
                </div>
                <p className="text-lg font-medium text-[#03396c]">No approved reissue requests ready for printing.</p>
              </div>
            )}
          </div>
        )}

      </div>
    </div>
  )
}