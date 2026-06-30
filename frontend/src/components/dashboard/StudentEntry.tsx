'use client'

import { useState, useEffect, useRef } from 'react'
import { getBackendUrl } from '@/lib/config'
import { Plus, Search, User, Edit, ArrowLeft, Save, X, Upload } from 'lucide-react'
import { Card } from '@/components/ui/Card'
import { BulkUpload } from '@/components/dashboard/BulkUpload'

interface Faculty {
  id: string
  facultyName: string
  facultyCode: string
}

interface Department {
  id: string
  departmentName: string
  departmentCode: string
  facultyId: string
}

interface Program {
  id: string
  programName: string
  programCode: string
  departmentId: string
  durationYears?: number
}

interface StudentFormData {
  firstName: string
  middleName: string
  lastName: string
  registrationNo: string
  phone: string
  email: string
  address: string
  bloodGroup: string
  facultyId: string
  departmentId: string
  programId: string
  batchStartDate: string
  expiryDate: string
}

type ViewMode = 'menu' | 'add' | 'edit' | 'search' | 'bulk-upload'

export function StudentEntry() {
  const [viewMode, setViewMode] = useState<ViewMode>('menu')
  const [formData, setFormData] = useState<StudentFormData>({
    firstName: '',
    middleName: '',
    lastName: '',
    registrationNo: '',
    phone: '',
    email: '',
    address: '',
    bloodGroup: '',
    facultyId: '',
    departmentId: '',
    programId: '',
    batchStartDate: '',
    expiryDate: '',
  })
  
  // Data states
  const [faculties, setFaculties] = useState<Faculty[]>([])
  const [departments, setDepartments] = useState<Department[]>([])
  const [programs, setPrograms] = useState<Program[]>([])
  
  // UI states
  const [isLoading, setIsLoading] = useState(false)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [dateValidationError, setDateValidationError] = useState(false)
  
  // Search states
  const [searchRegNo, setSearchRegNo] = useState('')
  const [searchResult, setSearchResult] = useState<any>(null)
  const [isSearching, setIsSearching] = useState(false)
  const [editingStudentId, setEditingStudentId] = useState<string | null>(null)

  // Photo upload states (edit mode only)
  const [photoUploadStep, setPhotoUploadStep] = useState<'idle' | 'position' | 'cropped' | 'card-preview'>('idle')
  const [uploadedImageUrl, setUploadedImageUrl] = useState<string | null>(null)
  const [imagePosition, setImagePosition] = useState({ x: 0, y: 0 })
  const [isDraggingPhoto, setIsDraggingPhoto] = useState(false)
  const [dragStartPhoto, setDragStartPhoto] = useState({ x: 0, y: 0 })
  const [photoImageScale, setPhotoImageScale] = useState(1)
  const [croppedPhotoData, setCroppedPhotoData] = useState<string | null>(null)
  const [isUploadingPhoto, setIsUploadingPhoto] = useState(false)
  const [photoSuccess, setPhotoSuccess] = useState('')
  const [currentPhotoPath, setCurrentPhotoPath] = useState<string | null>(null)

  // Photo refs
  const cropCanvasRef = useRef<HTMLCanvasElement | null>(null)
  const uploadContainerRef = useRef<HTMLDivElement | null>(null)
  const photoFileInputRef = useRef<HTMLInputElement | null>(null)

  // Helper function to show error in both UI and browser dialog
  const showError = (message: string) => {
    setError(message)
    alert(`⚠️ Error: ${message}`)
  }

  // Check authentication on mount
  useEffect(() => {
    const token = localStorage.getItem('token')
    if (!token) {
      console.error('No authentication token found - user needs to login')
      showError('Please login to access the student entry system')
      return
    }
    console.log('User is authenticated, token exists')
    // Don't block the UI if faculty loading fails - just try to load it
    fetchFaculties()
  }, [])

  useEffect(() => {
    if (formData.facultyId) {
      fetchDepartments(formData.facultyId)
      // Only clear if not in edit mode with pre-filled data
      if (viewMode === 'add') {
        setFormData(prev => ({ ...prev, departmentId: '', programId: '' }))
      }
    }
  }, [formData.facultyId, viewMode])

  useEffect(() => {
    if (formData.departmentId) {
      fetchPrograms(formData.departmentId)
      // Only clear if not in edit mode with pre-filled data
      if (viewMode === 'add') {
        setFormData(prev => ({ ...prev, programId: '' }))
      }
    }
  }, [formData.departmentId, viewMode])

  useEffect(() => {
    // Recompute expiry whenever batch start date or program changes
    const selectedProgram = programs.find(p => p.id === formData.programId)
    const duration = selectedProgram?.durationYears
    const expiry = computeExpiryDate(formData.batchStartDate, duration)
    setFormData(prev => ({ ...prev, expiryDate: expiry }))
  }, [formData.batchStartDate, formData.programId, programs])

  const computeExpiryDate = (batchStart: string, durationYears?: number) => {
    if (!batchStart || !durationYears || Number.isNaN(durationYears)) return ''
    const parts = batchStart.split('/').map(p => p.trim())
    if (parts.length !== 3) return ''
    const [dd, mm, yyyy] = parts
    const startYear = parseInt(yyyy, 10)
    if (!startYear || startYear < 1900) return ''
    const expiryYear = startYear + durationYears
    return `${dd.padStart(2, '0')}/${mm.padStart(2, '0')}/${expiryYear}`
  }

  // Validate date format DD/MM/YYYY
  const validateDateFormat = (dateStr: string) => {
    const dateRegex = /^\d{2}\/\d{2}\/\d{4}$/
    if (!dateRegex.test(dateStr)) return false
    
    const parts = dateStr.split('/')
    const [dd, mm, yyyy] = parts.map(p => parseInt(p, 10))
    
    if (dd < 1 || dd > 31 || mm < 1 || mm > 12 || yyyy < 1900) return false
    
    // Basic month validation
    const daysInMonth = [31, 29, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31]
    if (dd > daysInMonth[mm - 1]) return false
    
    return true
  }

  // Convert YYYY-MM-DD to DD/MM/YYYY
  const convertDateFormat = (isoDate: string) => {
    if (!isoDate) return ''
    const [yyyy, mm, dd] = isoDate.split('-')
    return `${dd}/${mm}/${yyyy}`
  }

  // Convert DD/MM/YYYY to YYYY-MM-DD for date input
  const convertToISODate = (ddmmyyyy: string) => {
    if (!ddmmyyyy) return ''
    const parts = ddmmyyyy.split('/')
    if (parts.length !== 3) return ''
    const [dd, mm, yyyy] = parts
    return `${yyyy}-${mm.padStart(2, '0')}-${dd.padStart(2, '0')}`
  }

  const fetchFaculties = async () => {
    setIsLoading(true)
    setError('')
    
    try {
      const token = localStorage.getItem('token')
      console.log('Fetching faculties, token exists:', !!token)
      
      if (!token) {
        console.error('No authentication token found')
        setError('Please login to access this page')
        setIsLoading(false)
        return
      }

      const response = await fetch(`${getBackendUrl()}/api/hierarchy/faculties/simple?limit=100&isActive=true`, {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
      })

      console.log('Faculties response status:', response.status)

      if (response.ok) {
        const result = await response.json()
        console.log('Faculties response:', result)
        if (result.success) {
          setFaculties(result.data.faculties)
          console.log('Faculties loaded:', result.data.faculties.length)
        } else {
          console.error('Faculties API error:', result.error)
          // Don't set blocking error - just log it
          console.warn('Could not load faculties:', result.error)
        }
      } else {
        const errorText = await response.text()
        console.error('Faculties fetch failed:', response.status, errorText)
        // Don't set blocking error for 403 - user might not have permission but can still use basic functionality
        if (response.status !== 403) {
          showError(`Failed to load faculties: ${response.status}`)
        } else {
          console.warn('User does not have permission to load faculties, but can still use basic student entry')
        }
      }
    } catch (err) {
      console.error('Error fetching faculties:', err)
      // Don't set blocking error for network issues
      console.warn('Network error loading faculties, but student entry should still work')
    } finally {
      setIsLoading(false)
    }
  }

  const fetchDepartments = async (facultyId: string) => {
    try {
      const token = localStorage.getItem('token')
      const response = await fetch(`${getBackendUrl()}/api/hierarchy/departments/simple?facultyId=${facultyId}&limit=100&isActive=true`, {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
      })

      if (response.ok) {
        const result = await response.json()
        if (result.success) {
          setDepartments(result.data.departments)
          console.log('Departments loaded for faculty', facultyId, result.data.departments.length)
        }
      } else {
        const errorText = await response.text()
        console.error('Departments fetch failed:', response.status, errorText)
        if (response.status === 403) {
          console.warn('User does not have permission to view departments, defaulting to empty list')
          setDepartments([])
        } else {
          console.warn('Failed to fetch departments:', response.status)
        }
      }
    } catch (err) {
      console.error('Error fetching departments:', err)
    }
  }

  const fetchPrograms = async (departmentId: string) => {
    try {
      const token = localStorage.getItem('token')
      const response = await fetch(`${getBackendUrl()}/api/hierarchy/programs?departmentId=${departmentId}&limit=100&isActive=true`, {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
      })

      if (response.ok) {
        const result = await response.json()
        if (result.success) {
          setPrograms(result.data.programs)
          console.log('Programs loaded for department', departmentId, result.data.programs.length)
        }
      } else {
        const errorText = await response.text()
        console.error('Programs fetch failed:', response.status, errorText)
        if (response.status === 403) {
          console.warn('User does not have permission to view programs, defaulting to empty list')
          setPrograms([])
        } else {
          console.warn('Failed to fetch programs:', response.status)
        }
      }
    } catch (err) {
      console.error('Error fetching programs:', err)
    }
  }

  const fetchAllDepartments = async () => {
    try {
      const token = localStorage.getItem('token')
      const response = await fetch(`${getBackendUrl()}/api/hierarchy/departments/simple?limit=1000&isActive=true`, {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
      })

      if (response.ok) {
        const result = await response.json()
        if (result.success) {
          setDepartments(result.data.departments)
          console.log('All departments loaded:', result.data.departments.length)
          return result.data.departments
        }
      }
    } catch (err) {
      console.error('Error fetching all departments:', err)
    }
    return []
  }

  const fetchAllPrograms = async (departments: any[] = []) => {
    try {
      const token = localStorage.getItem('token')
      let allPrograms: any[] = []

      if (departments.length === 0) {
        departments = await fetchAllDepartments()
      }

      for (const dept of departments) {
        try {
          const response = await fetch(`${getBackendUrl()}/api/hierarchy/programs?departmentId=${dept.id}&limit=1000&isActive=true`, {
            headers: {
              'Authorization': `Bearer ${token}`,
              'Content-Type': 'application/json',
            },
          })

          if (response.ok) {
            const result = await response.json()
            if (result.success) {
              allPrograms = [...allPrograms, ...result.data.programs]
            }
          }
        } catch (err) {
          console.error('Error fetching programs for department:', dept.id, err)
        }
      }

      setPrograms(allPrograms)
      console.log('All programs loaded:', allPrograms.length)
      return allPrograms
    } catch (err) {
      console.error('Error fetching all programs:', err)
    }
    return []
  }

  const handleSearchStudent = async () => {
    if (!searchRegNo.trim()) {
      showError('Please enter a registration number')
      return
    }

    setIsSearching(true)
    setError('')
    setSearchResult(null)

    try {
      const token = localStorage.getItem('token')
      const response = await fetch(`${getBackendUrl()}/api/students/search?registrationNo=${encodeURIComponent(searchRegNo.trim())}`, {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
      })

      if (response.ok) {
        const result = await response.json()
        if (result.success && result.data) {
          setSearchResult(result.data)
          console.log('Search result:', result.data)
          
          // Extract IDs from nested structure
          const facultyId = result.data.program?.department?.faculty?.id || ''
          const departmentId = result.data.program?.department?.id || ''
          const programId = result.data.programId || result.data.program?.id || ''
          const rawBatchDate = result.data.batchStartDate || ''
          const batchStartDate = rawBatchDate && rawBatchDate.includes('-') ? convertDateFormat(rawBatchDate) : rawBatchDate
          const durationYears = result.data.program?.durationYears
          const expiryDate = computeExpiryDate(batchStartDate, durationYears)
          
          console.log('Setting form data with:', { facultyId, departmentId, programId })
          
          // Populate form with existing data
          setFormData({
            firstName: result.data.firstName || '',
            middleName: result.data.middleName || '',
            lastName: result.data.lastName || '',
            registrationNo: result.data.registrationNo || '',
            phone: result.data.phone || '',
            email: result.data.email || '',
            address: result.data.address || '',
            bloodGroup: result.data.bloodGroup || '',
            facultyId,
            departmentId,
            programId,
            batchStartDate,
            expiryDate,
          })
          
          // Load departments and programs for the selected faculty/department
          if (facultyId) {
            fetchDepartments(facultyId)
          }
          if (departmentId) {
            fetchPrograms(departmentId)
          }
          
          setEditingStudentId(result.data.id)
          setCurrentPhotoPath(result.data.photoPath ? `${getBackendUrl()}/${result.data.photoPath}` : null)
          setPhotoUploadStep('idle')
          setViewMode('edit')
        } else {
          showError('Student not found with this registration number')
        }
      } else {
        const errorData = await response.json()
        showError(errorData.error || 'Failed to search student')
      }
    } catch (err: any) {
      console.error('Error searching student:', err)
      showError(err.message || 'Failed to search student')
    } finally {
      setIsSearching(false)
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setIsSubmitting(true)
    setError('')
    setSuccess('')

    // Validation
    if (!formData.firstName.trim() || !formData.registrationNo.trim() || 
        !formData.phone.trim() || !formData.email.trim() || 
        !formData.facultyId || !formData.departmentId || !formData.programId || !formData.batchStartDate) {
      showError('Please fill in all required fields')
      setIsSubmitting(false)
      return
    }

    // Email validation
    if (!formData.email.includes('@') || !formData.email.toLowerCase().includes('gmail')) {
      showError('Please provide a valid Gmail address')
      setIsSubmitting(false)
      return
    }

    // Registration number validation (9-10 digits)
    if (formData.registrationNo.length < 9 || formData.registrationNo.length > 10) {
      showError('Registration number must be 9-10 digits')
      setIsSubmitting(false)
      return
    }

    // Batch start date validation dd/mm/yyyy
    const dateParts = formData.batchStartDate.split('/')
    if (dateParts.length !== 3) {
      showError('Batch start date must be in DD/MM/YYYY format')
      setIsSubmitting(false)
      return
    }
    const [dd, mm, yyyy] = dateParts
    const parsedDate = new Date(`${yyyy}-${mm}-${dd}`)
    if (Number.isNaN(parsedDate.getTime())) {
      showError('Batch start date is invalid')
      setIsSubmitting(false)
      return
    }

    if (!formData.expiryDate) {
      showError('Could not compute expiry date. Please ensure program has duration and batch start date is valid.')
      setIsSubmitting(false)
      return
    }

    // Phone validation
    if (!/^\d{10}$/.test(formData.phone)) {
      showError('Phone number must be exactly 10 digits')
      setIsSubmitting(false)
      return
    }

    // Full name length validation (first + middle + last name combined)
    const fullNameLength = (formData.firstName + formData.middleName + formData.lastName).length
    if (fullNameLength > 24) {
      showError('Full name (first + middle + last names combined) must not exceed 24 characters total')
      setIsSubmitting(false)
      return
    }

    // Address length validation
    if (formData.address.trim().length > 100) {
      showError('Address must not exceed 100 characters')
      setIsSubmitting(false)
      return
    }

    try {
      const token = localStorage.getItem('token')
      const endpoint = editingStudentId 
        ? `${getBackendUrl()}/api/students/${editingStudentId}`
        : `${getBackendUrl()}/api/students`
      
      const method = editingStudentId ? 'PUT' : 'POST'

      const response = await fetch(endpoint, {
        method,
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(formData),
      })

      if (response.ok) {
        const result = await response.json()
        if (result.success) {
          setSuccess(
            editingStudentId 
              ? 'Student data updated successfully! Changes are pending approval.'
              : 'Student added successfully! Entry is pending approval. Student can login with email and phone number as password.'
          )
          
          // Reset form after success
          setTimeout(() => {
            resetForm()
            setViewMode('menu')
          }, 3000)
        } else {
          showError(result.error || 'Failed to save student')
        }
      } else {
        const errorData = await response.json()
        if (response.status === 409) {
          // Use the specific error message from backend
          showError(errorData.error || 'Data already exists')
        } else {
          showError(errorData.error || 'Failed to save student')
        }
      }
    } catch (err: any) {
      console.error('Error saving student:', err)
      showError(err.message || 'Failed to save student')
    } finally {
      setIsSubmitting(false)
    }
  }

  const resetForm = () => {
    setFormData({
      firstName: '',
      middleName: '',
      lastName: '',
      registrationNo: '',
      phone: '',
      email: '',
      address: '',
      bloodGroup: '',
      facultyId: '',
      departmentId: '',
      programId: '',
      batchStartDate: '',
      expiryDate: '',
    })
    setEditingStudentId(null)
    setSearchResult(null)
    setSearchRegNo('')
    setError('')
    setSuccess('')
  }

  const handleInputChange = (field: keyof StudentFormData, value: string) => {
    // Special handling for batch start date with validation
    if (field === 'batchStartDate') {
      setFormData(prev => ({ ...prev, [field]: value }))
      // Validate date format
      if (value && !validateDateFormat(value)) {
        setDateValidationError(true)
      } else {
        setDateValidationError(false)
        // Auto-calculate expiry date if valid date and program selected
        if (value && formData.programId) {
          const program = programs.find(p => p.id === formData.programId)
          const computedExpiry = computeExpiryDate(value, program?.durationYears)
          setFormData(prev => ({ ...prev, batchStartDate: value, expiryDate: computedExpiry }))
          return
        }
      }
    } else {
      setFormData(prev => ({ ...prev, [field]: value }))
    }
  }

  // Handle calendar date input change
  const handleCalendarDateChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const isoDate = e.target.value
    const formattedDate = convertDateFormat(isoDate)
    handleInputChange('batchStartDate', formattedDate)
  }

  const handleCancel = () => {
    resetForm()
    setViewMode('menu')
  }

  // ----------- Photo Upload Functions (edit mode) -----------
  const handlePhotoFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    if (!file.type.startsWith('image/')) {
      setError('Please upload an image file')
      return
    }
    const reader = new FileReader()
    reader.onload = (event) => {
      setUploadedImageUrl(event.target?.result as string)
      setImagePosition({ x: 0, y: 0 })
      setPhotoImageScale(1)
      setCroppedPhotoData(null)
      setPhotoUploadStep('position')
    }
    reader.readAsDataURL(file)
  }

  const handlePhotoMouseDown = (e: React.MouseEvent) => {
    if (!uploadedImageUrl) return
    e.preventDefault()
    setIsDraggingPhoto(true)
    setDragStartPhoto({ x: e.clientX - imagePosition.x, y: e.clientY - imagePosition.y })
  }

  const handlePhotoMouseMove = (e: React.MouseEvent) => {
    if (!isDraggingPhoto) return
    e.preventDefault()
    setImagePosition({ x: e.clientX - dragStartPhoto.x, y: e.clientY - dragStartPhoto.y })
  }

  const handlePhotoMouseUp = () => setIsDraggingPhoto(false)

  const cropPhoto = () => {
    if (!uploadedImageUrl || !cropCanvasRef.current || !uploadContainerRef.current) return
    const canvas = cropCanvasRef.current
    const ctx = canvas.getContext('2d')
    if (!ctx) return
    const ovalWidth = 340
    const ovalHeight = 460
    canvas.width = ovalWidth
    canvas.height = ovalHeight
    const img = new Image()
    img.onload = () => {
      const container = uploadContainerRef.current!
      const containerRect = container.getBoundingClientRect()
      const containerCenterX = containerRect.width / 2
      const containerCenterY = containerRect.height / 2
      const scaledWidth = img.width * photoImageScale
      const scaledHeight = img.height * photoImageScale
      const imgLeft = containerCenterX + imagePosition.x - scaledWidth / 2
      const imgTop = containerCenterY + imagePosition.y - scaledHeight / 2
      const ovalLeft = containerCenterX - ovalWidth / 2
      const ovalTop = containerCenterY - ovalHeight / 2
      const sourceX = (ovalLeft - imgLeft) / photoImageScale
      const sourceY = (ovalTop - imgTop) / photoImageScale
      const sourceWidth = ovalWidth / photoImageScale
      const sourceHeight = ovalHeight / photoImageScale
      ctx.clearRect(0, 0, ovalWidth, ovalHeight)
      ctx.save()
      ctx.beginPath()
      ctx.ellipse(ovalWidth / 2, ovalHeight / 2, ovalWidth / 2, ovalHeight / 2, 0, 0, 2 * Math.PI)
      ctx.clip()
      ctx.drawImage(img, sourceX, sourceY, sourceWidth, sourceHeight, 0, 0, ovalWidth, ovalHeight)
      ctx.restore()
      setCroppedPhotoData(canvas.toDataURL('image/jpeg', 0.9))
      setPhotoUploadStep('cropped')
    }
    img.src = uploadedImageUrl
  }

  const handlePhotoUpload = async () => {
    if (!editingStudentId || !croppedPhotoData) return
    setIsUploadingPhoto(true)
    try {
      const token = localStorage.getItem('token')
      const r = await fetch(croppedPhotoData)
      const blob = await r.blob()
      const photoBlob = new Blob([blob], { type: 'image/jpeg' })
      const form = new FormData()
      form.append('photo', photoBlob, `${formData.registrationNo}-photo.jpg`)
      const response = await fetch(`${getBackendUrl()}/api/students/${editingStudentId}/photo`, {
        method: 'POST',
        headers: { 'Authorization': `Bearer ${token}` },
        body: form,
      })
      const result = await response.json()
      if (response.ok && result.success) {
        setCurrentPhotoPath(result.data?.photoPath ? `${getBackendUrl()}/${result.data.photoPath}` : croppedPhotoData)
        setPhotoSuccess('Photo saved successfully!')
        setPhotoUploadStep('idle')
        setCroppedPhotoData(null)
        setUploadedImageUrl(null)
        setTimeout(() => setPhotoSuccess(''), 5000)
      } else {
        setError(result.error || 'Photo upload failed')
      }
    } catch (err: any) {
      setError('Photo upload failed: ' + (err.message || 'Unknown error'))
    } finally {
      setIsUploadingPhoto(false)
    }
  }

  if (viewMode === 'menu') {
    return (
      <div className="min-h-screen bg-gradient-to-br from-[#b3cde0]/20 via-[#f8fafc] to-[#e2e8f0] space-y-8">
        {/* Header */}
        <div className="mt-6 bg-gradient-to-r from-[#011f4b] to-[#005b96] rounded-2xl p-8 text-white shadow-2xl">
          <div className="text-center">
            
            <h1 className="text-3xl font-bold mb-2">Student Data Entry</h1>
            <p className="text-[#b3cde0] text-lg">Add new students or edit existing student data</p>
          </div>
        </div>

        {/* Error Message */}
        {error && (
          <div className="bg-gradient-to-r from-red-50 to-red-100 border border-red-200 text-red-700 px-6 py-4 rounded-xl shadow-lg">
            <div className="flex items-center">
              <span className="mr-3 text-xl">⚠️</span>
              <span className="font-semibold">{error}</span>
            </div>
          </div>
        )}

        {/* Loading State */}
        {isLoading && (
          <div className="text-center py-12">
            <div className="inline-block animate-spin rounded-full h-12 w-12 border-4 border-[#b3cde0] border-t-[#005b96] mb-4"></div>
            <p className="text-[#03396c] font-semibold">Loading university data...</p>
          </div>
        )}

        {/* Action Cards - Always show the buttons */}
        <div className=" mt-6 grid grid-cols-1 md:grid-cols-3 gap-8">
          {/* Add New Student Card */}
          <div 
            className="bg-white/80 backdrop-blur-sm rounded-2xl border border-[#b3cde0]/30 shadow-xl p-8 hover:shadow-2xl transition-all duration-300 cursor-pointer hover:bg-[#b3cde0]/5 hover:border-[#6497b1]/50 transform hover:scale-105"
            onClick={() => {
              console.log('Add New Student clicked');
              setViewMode('add');
              // Try to load faculties when user clicks to add
              if (faculties.length === 0) {
                fetchFaculties();
              }
            }}
          >
            <div className="flex items-center space-x-6">
              <div className="w-16 h-16 bg-gradient-to-r from-[#011f4b] to-[#005b96] rounded-xl flex items-center justify-center shadow-lg">
                <Plus className="w-8 h-8 text-white" />
              </div>
              <div>
                <h3 className="text-xl font-bold text-[#011f4b] mb-2">Add New Student</h3>
                <p className="text-[#03396c]/80 leading-relaxed">Register a new student with their academic details</p>
              </div>
            </div>
          </div>

          {/* Edit Existing Student Card */}
          <div 
            className="bg-white/80 backdrop-blur-sm rounded-2xl border border-[#b3cde0]/30 shadow-xl p-8 hover:shadow-2xl transition-all duration-300 cursor-pointer hover:bg-[#b3cde0]/5 hover:border-[#6497b1]/50 transform hover:scale-105"
            onClick={() => {
              console.log('Edit Existing Student clicked');
              setViewMode('search');
            }}
          >
            <div className="flex items-center space-x-6">
              <div className="w-16 h-16 bg-gradient-to-r from-[#005b96] to-[#6497b1] rounded-xl flex items-center justify-center shadow-lg">
                <Edit className="w-8 h-8 text-white" />
              </div>
              <div>
                <h3 className="text-xl font-bold text-[#011f4b] mb-2">Edit Existing Student</h3>
                <p className="text-[#03396c]/80 leading-relaxed">Search and update student information</p>
              </div>
            </div>
          </div>

          {/* Bulk Upload Card */}
          <div 
            className="bg-white/80 backdrop-blur-sm rounded-2xl border border-[#b3cde0]/30 shadow-xl p-8 hover:shadow-2xl transition-all duration-300 cursor-pointer hover:bg-[#b3cde0]/5 hover:border-[#6497b1]/50 transform hover:scale-105"
            onClick={async () => {
              console.log('Bulk Upload clicked');
              setViewMode('bulk-upload');
              // Load faculties first
              if (faculties.length === 0) {
                await fetchFaculties();
              }
              // Load all departments and programs for validation
              console.log('Loading all departments and programs for bulk upload validation...');
              const depts = await fetchAllDepartments();
              await fetchAllPrograms(depts);
            }}
          >
            <div className="flex items-center space-x-6">
              <div className="w-16 h-16 bg-gradient-to-r from-[#6497b1] to-[#b3cde0] rounded-xl flex items-center justify-center shadow-lg">
                <Upload className="w-8 h-8 text-[#011f4b]" />
              </div>
              <div>
                <h3 className="text-xl font-bold text-[#011f4b] mb-2">Bulk Upload</h3>
                <p className="text-[#03396c]/80 leading-relaxed">Upload multiple students using Excel or CSV file</p>
              </div>
            </div>
          </div>
        </div>

        {/* Info Card */}
        <div className="bg-white/80 backdrop-blur-sm rounded-2xl shadow-xl border border-[#b3cde0]/30 p-8">
          <div className="flex items-start space-x-6">
            <div className="w-12 h-12 bg-gradient-to-r from-[#6497b1] to-[#b3cde0] rounded-xl flex items-center justify-center">
              <User className="w-6 h-6 text-[#011f4b]" />
            </div>
            <div>
              <h4 className="text-lg font-bold text-[#011f4b] mb-3">Important Information</h4>
              <ul className="text-sm text-[#03396c] space-y-2 leading-relaxed">
                <li className="flex items-start">
                  <span className="text-[#005b96] mr-2">•</span>
                  <span>New student entries require approval before becoming active</span>
                </li>
                <li className="flex items-start">
                  <span className="text-[#005b96] mr-2">•</span>
                  <span>Students can login using their email and phone number as password</span>
                </li>
                <li className="flex items-start">
                  <span className="text-[#005b96] mr-2">•</span>
                  <span>Use bulk upload to add multiple students at once via Excel or CSV</span>
                </li>
                <li className="flex items-start">
                  <span className="text-[#005b96] mr-2">•</span>
                  <span>Students can use their account to request card reissue if needed</span>
                </li>
                <li className="flex items-start">
                  <span className="text-[#005b96] mr-2">•</span>
                  <span>All changes to existing student data require re-approval</span>
                </li>
              </ul>
            </div>
          </div>
        </div>
      </div>
    )
  }

  if (viewMode === 'search') {
    return (
      <div className="min-h-screen bg-gradient-to-br from-[#b3cde0]/20 via-[#f8fafc] to-[#e2e8f0] space-y-8">
        {/* Header */}
        <div className="mt-6 bg-gradient-to-r from-[#011f4b] to-[#005b96] rounded-2xl p-8 text-white shadow-2xl">
          <div className="flex items-center space-x-6">
            <button
              onClick={() => setViewMode('menu')}
              className="p-3 bg-white/20 hover:bg-white/30 rounded-xl transition-all duration-200 backdrop-blur-sm border border-white/30"
            >
              <ArrowLeft className="w-6 h-6" />
            </button>
            <div>
              
              <h1 className="text-3xl font-bold mb-2">Search Student</h1>
              <p className="text-[#b3cde0] text-lg">Enter registration number to find and edit student data</p>
            </div>
          </div>
        </div>

        {/* Search Form */}
        <div className="bg-white/80 backdrop-blur-sm rounded-2xl shadow-xl border border-[#b3cde0]/30 p-8">
          <div className="space-y-6">
            <div>
              <label className="block text-sm font-semibold text-[#011f4b] mb-3">
                Registration Number
              </label>
              <div className="flex space-x-4">
                <input
                  type="text"
                  value={searchRegNo}
                  onChange={(e) => setSearchRegNo(e.target.value)}
                  placeholder="Enter registration number"
                  className="flex-1 px-4 py-3 border border-[#b3cde0]/50 rounded-xl focus:ring-2 focus:ring-[#005b96] focus:border-[#005b96] transition-all duration-200 bg-white/50"
                  onKeyPress={(e) => e.key === 'Enter' && handleSearchStudent()}
                />
                <button
                  onClick={handleSearchStudent}
                  disabled={isSearching || !searchRegNo.trim()}
                  className="px-8 py-3 bg-gradient-to-r from-[#005b96] to-[#6497b1] hover:from-[#6497b1] hover:to-[#b3cde0] text-white rounded-xl font-semibold transition-all duration-300 disabled:opacity-50 disabled:cursor-not-allowed flex items-center space-x-3 shadow-lg hover:shadow-xl transform hover:scale-105 disabled:transform-none"
                >
                  <Search className="w-5 h-5" />
                  <span>{isSearching ? 'Searching...' : 'Search'}</span>
                </button>
              </div>
            </div>

            {error && (
              <div className="bg-gradient-to-r from-red-50 to-red-100 border border-red-200 text-red-700 px-6 py-4 rounded-xl shadow-lg">
                <div className="flex items-center">
                  <span className="mr-3 text-xl">⚠️</span>
                  <span className="font-semibold">{error}</span>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    )
  }

  if (viewMode === 'bulk-upload') {
    return (
      <BulkUpload
        onCancel={() => setViewMode('menu')}
        onSuccess={(count) => {
          setSuccess(`Successfully submitted ${count} students for approval!`)
          setTimeout(() => {
            setViewMode('menu')
          }, 3000)
        }}
        faculties={faculties}
        departments={departments}
        programs={programs}
      />
    )
  }

  // Form view (for both add and edit)
  return (
    <div className="min-h-screen bg-gradient-to-br from-[#b3cde0]/20 via-[#f8fafc] to-[#e2e8f0] space-y-8">
      {/* Header */}
      <div className="mt-6 bg-gradient-to-r from-[#011f4b] to-[#005b96] rounded-2xl p-8 text-white shadow-2xl">
        <div className="flex items-center space-x-6">
          <button
            onClick={handleCancel}
            className="p-3 bg-white/20 hover:bg-white/30 rounded-xl transition-all duration-200 backdrop-blur-sm border border-white/30"
          >
            <ArrowLeft className="w-6 h-6" />
          </button>
          <div>
            
            <h1 className="text-3xl font-bold mb-2">
              {viewMode === 'add' ? 'Add New Student' : 'Edit Student Data'}
            </h1>
            <p className="text-[#b3cde0] text-lg">
              {viewMode === 'add' 
                ? 'Enter student information to create a new entry' 
                : 'Update student information - changes require approval'
              }
            </p>
          </div>
        </div>
      </div>

      {/* Success Message */}
      {success && (
        <div className="bg-gradient-to-r from-green-50 to-green-100 border border-green-200 text-green-700 px-6 py-4 rounded-xl shadow-lg">
          <div className="flex items-center">
            <span className="mr-3 text-xl">✅</span>
            <span className="font-semibold">{success}</span>
          </div>
        </div>
      )}

      {/* Photo Success Message */}
      {photoSuccess && (
        <div className="bg-gradient-to-r from-green-50 to-green-100 border border-green-200 text-green-700 px-6 py-4 rounded-xl shadow-lg">
          <div className="flex items-center">
            <span className="mr-3 text-xl">📸</span>
            <span className="font-semibold">{photoSuccess}</span>
          </div>
        </div>
      )}

      {/* Error Message */}
      {error && (
        <div className="bg-gradient-to-r from-red-50 to-red-100 border border-red-200 text-red-700 px-6 py-4 rounded-xl shadow-lg">
          <div className="flex items-center">
            <span className="mr-3 text-xl">⚠️</span>
            <span className="font-semibold">{error}</span>
          </div>
        </div>
      )}

      {/* Form */}
      <div className="bg-white/80 backdrop-blur-sm rounded-2xl shadow-xl border border-[#b3cde0]/30 p-8">
        <form onSubmit={handleSubmit} className="space-y-8">
          {/* Personal Information */}
          <div>
            <h3 className="text-xl font-bold text-[#011f4b] mb-6 pb-3 border-b border-[#b3cde0]/30">Personal Information</h3>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <div>
                <label className="block text-sm font-semibold text-[#011f4b] mb-2">
                  First Name <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  value={formData.firstName}
                  onChange={(e) => handleInputChange('firstName', e.target.value.replace(/[^a-zA-Z ]/g, ''))}
                  className="w-full px-4 py-3 border border-[#b3cde0]/50 rounded-xl focus:ring-2 focus:ring-[#005b96] focus:border-[#005b96] transition-all duration-200"
                  placeholder="Enter first name"
                  required
                />
              </div>

              <div>
                <label className="block text-sm font-semibold text-[#011f4b] mb-2">
                  Middle Name
                </label>
                <input
                  type="text"
                  value={formData.middleName}
                  onChange={(e) => handleInputChange('middleName', e.target.value.replace(/[^a-zA-Z ]/g, ''))}
                  className="w-full px-4 py-3 border border-[#b3cde0]/50 rounded-xl focus:ring-2 focus:ring-[#005b96] focus:border-[#005b96] transition-all duration-200"
                  placeholder="Enter middle name (optional)"
                />
              </div>

              <div>
                <label className="block text-sm font-semibold text-[#011f4b] mb-2">
                  Last Name
                </label>
                <input
                  type="text"
                  value={formData.lastName}
                  onChange={(e) => handleInputChange('lastName', e.target.value.replace(/[^a-zA-Z ]/g, ''))}
                  className="w-full px-4 py-3 border border-[#b3cde0]/50 rounded-xl focus:ring-2 focus:ring-[#005b96] focus:border-[#005b96] transition-all duration-200"
                  placeholder="Enter last name (optional)"
                />
              </div>
            </div>
          </div>

          {/* Contact Information */}
          <div>
            <h3 className="text-xl font-bold text-[#011f4b] mb-6 pb-3 border-b border-[#b3cde0]/30">Contact Information</h3>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <div>
                <label className="block text-sm font-semibold text-[#011f4b] mb-2">
                  Registration Number <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  value={formData.registrationNo}
                  onChange={(e) => handleInputChange('registrationNo', e.target.value.replace(/\D/g, ''))}
                  disabled={editingStudentId !== null}
                  className="w-full px-4 py-3 border border-[#b3cde0]/50 rounded-xl focus:ring-2 focus:ring-[#005b96] focus:border-[#005b96] transition-all duration-200 disabled:bg-gray-100 disabled:cursor-not-allowed"
                  placeholder="Enter registration number"
                  required
                />
              </div>

              <div>
                <label className="block text-sm font-semibold text-[#011f4b] mb-2">
                  Phone Number <span className="text-red-500">*</span>
                </label>
                <input
                  type="tel"
                  value={formData.phone}
                  onChange={(e) => handleInputChange('phone', e.target.value.replace(/\D/g, '').slice(0, 10))}
                  className="w-full px-4 py-3 border border-[#b3cde0]/50 rounded-xl focus:ring-2 focus:ring-[#005b96] focus:border-[#005b96] transition-all duration-200"
                  placeholder="Enter 10-digit phone number"
                  required
                />
              </div>

              <div>
                <label className="block text-sm font-semibold text-[#011f4b] mb-2">
                  Gmail Address <span className="text-red-500">*</span>
                </label>
                <input
                  type="email"
                  value={formData.email}
                  onChange={(e) => handleInputChange('email', e.target.value)}
                  className="w-full px-4 py-3 border border-[#b3cde0]/50 rounded-xl focus:ring-2 focus:ring-[#005b96] focus:border-[#005b96] transition-all duration-200"
                  placeholder="Enter Gmail address"
                  required
                />
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mt-6">
              <div>
                <label className="block text-sm font-semibold text-[#011f4b] mb-2">
                  Address <span className="text-red-500">*</span> <span className="text-xs font-normal text-gray-500">({formData.address.length}/100)</span>
                </label>
                <textarea
                  value={formData.address}
                  onChange={(e) => handleInputChange('address', e.target.value.slice(0, 100))}
                  maxLength={100}
                  className="w-full px-4 py-3 border border-[#b3cde0]/50 rounded-xl focus:ring-2 focus:ring-[#005b96] focus:border-[#005b96] transition-all duration-200 min-h-[100px]"
                  placeholder="Enter complete address"
                  required
                />
              </div>

              <div>
                <label className="block text-sm font-semibold text-[#011f4b] mb-2">
                  Blood Group <span className="text-red-500">*</span>
                </label>
                <select
                  value={formData.bloodGroup}
                  onChange={(e) => handleInputChange('bloodGroup', e.target.value)}
                  className="w-full px-4 py-3 border border-[#b3cde0]/50 rounded-xl focus:ring-2 focus:ring-[#005b96] focus:border-[#005b96] transition-all duration-200"
                  required
                >
                  <option value="">Select Blood Group</option>
                  <option value="A+">A+</option>
                  <option value="A-">A-</option>
                  <option value="B+">B+</option>
                  <option value="B-">B-</option>
                  <option value="AB+">AB+</option>
                  <option value="AB-">AB-</option>
                  <option value="O+">O+</option>
                  <option value="O-">O-</option>
                </select>
              </div>
            </div>
          </div>

          {/* Academic Information */}
          <div>
            <h3 className="text-xl font-bold text-[#011f4b] mb-6 pb-3 border-b border-[#b3cde0]/30">Academic Information</h3>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <div>
                <label className="block text-sm font-semibold text-[#011f4b] mb-2">
                  Faculty <span className="text-red-500">*</span>
                </label>
                <select
                  value={formData.facultyId}
                  onChange={(e) => handleInputChange('facultyId', e.target.value)}
                  className="w-full px-4 py-3 border border-[#b3cde0]/50 rounded-xl focus:ring-2 focus:ring-[#005b96] focus:border-[#005b96] transition-all duration-200"
                  required
                >
                  <option value="">Select Faculty</option>
                  {faculties.map((faculty) => (
                    <option key={faculty.id} value={faculty.id}>
                      {faculty.facultyName}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-sm font-semibold text-[#011f4b] mb-2">
                  Department <span className="text-red-500">*</span>
                </label>
                <select
                  value={formData.departmentId}
                  onChange={(e) => handleInputChange('departmentId', e.target.value)}
                  className="w-full px-4 py-3 border border-[#b3cde0]/50 rounded-xl focus:ring-2 focus:ring-[#005b96] focus:border-[#005b96] transition-all duration-200"
                  required
                  disabled={!formData.facultyId}
                >
                  <option value="">Select Department</option>
                  {departments.map((department) => (
                    <option key={department.id} value={department.id}>
                      {department.departmentName}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-sm font-semibold text-[#011f4b] mb-2">
                  Program <span className="text-red-500">*</span>
                </label>
                <select
                  value={formData.programId}
                  onChange={(e) => handleInputChange('programId', e.target.value)}
                  className="w-full px-4 py-3 border border-[#b3cde0]/50 rounded-xl focus:ring-2 focus:ring-[#005b96] focus:border-[#005b96] transition-all duration-200"
                  required
                  disabled={!formData.departmentId}
                >
                  <option value="">Select Program</option>
                  {programs.map((program) => (
                    <option key={program.id} value={program.id}>
                      {program.programName}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-sm font-semibold text-[#011f4b] mb-2">
                  Batch Start Date (DD/MM/YYYY) <span className="text-red-500">*</span>
                </label>
                <div className="relative">
                  <input
                    type="text"
                    value={formData.batchStartDate}
                    onChange={(e) => handleInputChange('batchStartDate', e.target.value)}
                    placeholder="31/12/2026"
                    className={`w-full px-4 py-3 pr-12 border rounded-xl focus:ring-2 focus:ring-[#005b96] focus:border-[#005b96] transition-all duration-200 ${
                      dateValidationError 
                        ? 'border-red-500 bg-red-50' 
                        : 'border-[#b3cde0]/50'
                    }`}
                    required
                  />
                  {/* Calendar icon (visual only, pointer-events-none so clicks go to date input behind it) */}
                  <div className="absolute right-3 top-1/2 transform -translate-y-1/2 pointer-events-none">
                    <svg 
                      className="w-5 h-5 text-gray-400"
                      fill="none" 
                      stroke="currentColor" 
                      viewBox="0 0 24 24"
                    >
                      <path 
                        strokeLinecap="round" 
                        strokeLinejoin="round" 
                        strokeWidth={2} 
                        d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" 
                      />
                    </svg>
                  </div>
                  {/* Transparent native date input overlaying the calendar icon area */}
                  <input
                    type="date"
                    onChange={handleCalendarDateChange}
                    value={formData.batchStartDate ? convertToISODate(formData.batchStartDate) : ''}
                    className="absolute right-1 top-1/2 transform -translate-y-1/2 w-10 h-10 opacity-0 cursor-pointer"
                    style={{ zIndex: 10 }}
                    title="Pick a date"
                  />
                </div>
                {dateValidationError && (
                  <p className="mt-1 text-sm text-red-500">
                    Please enter a valid date in DD/MM/YYYY format
                  </p>
                )}
              </div>

              <div>
                <label className="block text-sm font-semibold text-[#011f4b] mb-2">
                  Expiry (auto-calculated)
                </label>
                <input
                  type="text"
                  value={formData.expiryDate}
                  readOnly
                  placeholder="Calculated after selecting program"
                  className="w-full px-4 py-3 border border-[#b3cde0]/50 rounded-xl bg-gray-50 text-gray-600"
                />
              </div>
            </div>
          </div>

          {/* Student Photo — Edit Mode Only */}
          {editingStudentId && (
            <div>
              <h3 className="text-xl font-bold text-[#011f4b] mb-6 pb-3 border-b border-[#b3cde0]/30">Student Photo</h3>

              {/* Step: idle — show current photo + upload button */}
              {photoUploadStep === 'idle' && (
                <div className="flex items-center space-x-6">
                  <div className="w-24 h-24 rounded-full overflow-hidden bg-gray-100 border-2 border-[#b3cde0]/50 flex items-center justify-center flex-shrink-0">
                    {currentPhotoPath ? (
                      <img src={currentPhotoPath} alt="Current photo" className="w-full h-full object-cover" />
                    ) : (
                      <User className="w-10 h-10 text-gray-400" />
                    )}
                  </div>
                  <div>
                    <p className="text-sm text-[#03396c] mb-3">
                      {currentPhotoPath ? 'Photo on file. Click below to change.' : 'No photo uploaded yet.'}
                    </p>
                    <button
                      type="button"
                      onClick={() => photoFileInputRef.current?.click()}
                      className="px-6 py-2.5 bg-gradient-to-r from-[#005b96] to-[#6497b1] hover:from-[#6497b1] hover:to-[#b3cde0] text-white rounded-xl font-semibold transition-all duration-200 shadow-md flex items-center space-x-2"
                    >
                      <Upload className="w-4 h-4" />
                      <span>{currentPhotoPath ? 'Change Photo' : 'Upload Photo'}</span>
                    </button>
                  </div>
                </div>
              )}

              {/* Step: position — drag & zoom to position image within oval */}
              {photoUploadStep === 'position' && (
                <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                  <div
                    className="lg:col-span-2 bg-gradient-to-br from-gray-900 to-gray-800 rounded-2xl overflow-hidden relative shadow-2xl border border-[#b3cde0]/20"
                    style={{ aspectRatio: '16/9' }}
                  >
                    <div
                      ref={uploadContainerRef}
                      className="w-full h-full flex items-center justify-center cursor-move relative"
                      onMouseDown={handlePhotoMouseDown}
                      onMouseMove={handlePhotoMouseMove}
                      onMouseUp={handlePhotoMouseUp}
                      onMouseLeave={handlePhotoMouseUp}
                    >
                      {uploadedImageUrl && (
                        <img
                          src={uploadedImageUrl}
                          alt="Uploaded"
                          className="absolute max-w-none select-none"
                          style={{
                            transform: `translate(${imagePosition.x}px, ${imagePosition.y}px) scale(${photoImageScale})`,
                            transformOrigin: 'center',
                            userSelect: 'none',
                            pointerEvents: 'none',
                          }}
                          draggable={false}
                        />
                      )}
                      <div
                        className="absolute border-4 border-green-400 rounded-full pointer-events-none z-10"
                        style={{ width: 340, height: 460, boxShadow: '0 0 0 9999px rgba(0,0,0,0.5)' }}
                      />
                      <div className="absolute left-4 top-4 bg-black/70 text-white p-3 rounded-lg text-sm z-20">
                        <p className="font-semibold mb-1">Drag to Position</p>
                        <p className="text-xs">• Drag the image to fit inside the oval</p>
                        <p className="text-xs">• Use the zoom slider to resize</p>
                      </div>
                      <div className="absolute bottom-4 left-1/2 transform -translate-x-1/2 bg-black/70 px-6 py-3 rounded-lg z-20 pointer-events-auto">
                        <div className="flex items-center gap-4" onMouseDown={(e) => e.stopPropagation()}>
                          <span className="text-white text-sm font-medium">Zoom:</span>
                          <input
                            type="range"
                            min="0.1"
                            max="3"
                            step="0.05"
                            value={photoImageScale}
                            onChange={(e) => setPhotoImageScale(parseFloat(e.target.value))}
                            className="w-40"
                            onMouseDown={(e) => e.stopPropagation()}
                          />
                          <span className="text-white text-sm font-mono">{(photoImageScale * 100).toFixed(0)}%</span>
                        </div>
                      </div>
                    </div>
                  </div>
                  <div className="flex flex-col space-y-3 justify-start pt-2">
                    <button
                      type="button"
                      onClick={cropPhoto}
                      className="w-full bg-gradient-to-r from-purple-600 to-purple-700 hover:from-purple-700 hover:to-purple-800 text-white px-6 py-4 rounded-xl font-semibold transition-all shadow-lg flex items-center justify-center gap-2"
                    >
                      ✂️ Crop &amp; Preview
                    </button>
                    <button
                      type="button"
                      onClick={() => { if (photoFileInputRef.current) { photoFileInputRef.current.value = ''; photoFileInputRef.current.click(); } }}
                      className="w-full bg-gradient-to-r from-[#005b96] to-[#6497b1] hover:from-[#6497b1] hover:to-[#b3cde0] text-white px-6 py-3 rounded-xl font-semibold transition-all shadow-lg flex items-center justify-center gap-2"
                    >
                      <Upload className="w-4 h-4" />
                      Upload New
                    </button>
                    <button
                      type="button"
                      onClick={() => { setPhotoUploadStep('idle'); setUploadedImageUrl(null); setCroppedPhotoData(null); }}
                      className="w-full bg-gray-500 hover:bg-gray-600 text-white px-6 py-3 rounded-xl font-semibold transition-all flex items-center justify-center gap-2"
                    >
                      Cancel
                    </button>
                  </div>
                </div>
              )}

              {/* Step: cropped — show circular preview with action buttons */}
              {photoUploadStep === 'cropped' && (
                <div className="flex flex-col items-center space-y-5">
                  {croppedPhotoData && (
                    <img
                      src={croppedPhotoData}
                      alt="Cropped photo preview"
                      className="rounded-full object-cover border-4 border-[#6497b1] shadow-xl"
                      style={{ width: 160, height: 215 }}
                    />
                  )}
                  <p className="text-sm text-[#03396c]">Looking good? You can adjust or save the photo.</p>
                  <div className="flex flex-wrap gap-3 justify-center">
                    <button
                      type="button"
                      onClick={() => setPhotoUploadStep('position')}
                      className="px-5 py-2.5 bg-gradient-to-r from-purple-600 to-purple-700 hover:from-purple-700 hover:to-purple-800 text-white rounded-xl font-semibold transition-all shadow-md"
                    >
                      ✂️ Re-crop
                    </button>
                    <button
                      type="button"
                      onClick={() => { if (photoFileInputRef.current) { photoFileInputRef.current.value = ''; photoFileInputRef.current.click(); } }}
                      className="px-5 py-2.5 bg-gradient-to-r from-[#005b96] to-[#6497b1] hover:from-[#6497b1] hover:to-[#b3cde0] text-white rounded-xl font-semibold transition-all shadow-md flex items-center gap-2"
                    >
                      <Upload className="w-4 h-4" />
                      Upload New
                    </button>
                    <button
                      type="button"
                      onClick={() => setPhotoUploadStep('card-preview')}
                      className="px-5 py-2.5 bg-gradient-to-r from-green-600 to-green-700 hover:from-green-700 hover:to-green-800 text-white rounded-xl font-semibold transition-all shadow-md"
                    >
                      👁️ Check Final Preview in Card
                    </button>
                  </div>
                </div>
              )}

              {/* Step: card-preview — show ID card preview before saving */}
              {photoUploadStep === 'card-preview' && (
                <div className="flex flex-col items-center space-y-6">
                  <p className="text-sm font-semibold text-[#011f4b]">Card Preview</p>
                  <div
                    className="relative rotate-90"
                    style={{ width: '340px', height: '214px', border: '2px solid #e5e7eb', borderRadius: '8px', overflow: 'hidden', margin: '80px auto' }}
                  >
                    <iframe
                      srcDoc={(() => {
                        const firstName = formData.firstName
                        const middleName = formData.middleName ? formData.middleName + ' ' : ''
                        const lastName = formData.lastName
                        const fullName = `${firstName} ${middleName}${lastName}`.trim()
                        const regNo = formData.registrationNo
                        const expiry = formData.expiryDate
                        return `<!DOCTYPE html><html><head><style>* { margin: 0; padding: 0; box-sizing: border-box; } html, body { width: 86mm; height: 54mm; margin: 0; padding: 0; overflow: hidden; font-family: Arial, sans-serif; } .card-container { width: 86mm; height: 54mm; position: relative; } .card-side { width: 86mm; height: 54mm; position: relative; background-size: 100% 100%; background-position: center center; background-repeat: no-repeat; } .front-card { background-image: url('/background/student_card_front.png'); } .card-overlay { position: absolute; width: 100%; height: 100%; top: 0; left: 0; } .front-photo { position: absolute; top: 10.4mm; left: 24.5mm; width: 21.2mm; height: 21.2mm; border-radius: 90%; overflow: hidden; } .front-photo img { width: 100%; height: 100%; object-fit: cover; transform: rotate(-90deg); } .front-name { position: absolute; top: 40%; left: 26.8mm; transform: translateY(-50%) rotate(-90deg); transform-origin: center; width: 50mm; text-align: center; font-weight: bold; font-size: 8pt; color: #000; white-space: nowrap; } .front-id { position: absolute; top: 40%; left: 36.3mm; transform: translateY(-50%) rotate(-90deg); transform-origin: center; width: 50mm; text-align: center; font-size: 7pt; font-weight: bold; color: #000; white-space: nowrap; } .front-expiry { position: absolute; top: 40%; left: 40mm; transform: translateY(-50%) rotate(-90deg); transform-origin: center; width: 50mm; text-align: center; font-size: 6pt; font-weight: bold; color: #000; white-space: nowrap; }</style></head><body><div class="card-container"><div class="card-side front-card"><div class="card-overlay"><div class="front-photo"><img src="${croppedPhotoData}" alt="${fullName}" /></div><div class="front-name">${fullName}</div><div class="front-id">Student ID: ${regNo}</div><div class="front-expiry">EXP: ${expiry}</div></div></div></div></body></html>`
                      })()}
                      style={{ width: '100%', height: '100%', border: 'none' }}
                      title="Card Preview"
                    />
                  </div>
                  <div className="flex gap-3">
                    <button
                      type="button"
                      onClick={() => setPhotoUploadStep('cropped')}
                      className="px-5 py-2.5 bg-gray-500 hover:bg-gray-600 text-white rounded-xl font-semibold transition-all"
                    >
                      Back
                    </button>
                    <button
                      type="button"
                      onClick={handlePhotoUpload}
                      disabled={isUploadingPhoto}
                      className="px-6 py-2.5 bg-gradient-to-r from-green-600 to-green-700 hover:from-green-700 hover:to-green-800 disabled:opacity-50 disabled:cursor-not-allowed text-white rounded-xl font-semibold transition-all shadow-lg flex items-center gap-2"
                    >
                      <Save className="w-4 h-4" />
                      {isUploadingPhoto ? 'Saving...' : 'Done — Save Photo'}
                    </button>
                  </div>
                </div>
              )}

              {/* Hidden file input and crop canvas */}
              <input
                ref={photoFileInputRef}
                type="file"
                accept="image/*"
                onChange={handlePhotoFileUpload}
                className="hidden"
              />
              <canvas ref={cropCanvasRef} style={{ display: 'none' }} />
            </div>
          )}

          {/* Action Buttons */}
          <div className="flex justify-end space-x-4 pt-8 border-t border-[#b3cde0]/30">
            <button
              type="button"
              onClick={handleCancel}
              className="px-8 py-3 text-[#03396c] bg-[#b3cde0]/30 hover:bg-[#b3cde0]/50 rounded-xl font-semibold transition-all duration-200 border border-[#b3cde0]/50 flex items-center space-x-3"
            >
              <X className="w-5 h-5" />
              <span>Cancel</span>
            </button>

            <button
              type="submit"
              disabled={isSubmitting}
              className="px-8 py-3 bg-gradient-to-r from-[#005b96] to-[#6497b1] hover:from-[#6497b1] hover:to-[#b3cde0] disabled:from-gray-400 disabled:to-gray-500 text-white rounded-xl font-semibold transition-all duration-200 shadow-lg hover:shadow-xl transform hover:scale-105 disabled:transform-none flex items-center space-x-3"
            >
              <Save className="w-5 h-5" />
              <span>
                {isSubmitting 
                  ? 'Saving...' 
                  : viewMode === 'add' 
                    ? 'Add Student' 
                    : 'Update Student'
                }
              </span>
            </button>
          </div>
        </form>
      </div>

      {/* Login Instructions */}
      {viewMode === 'add' && (
        <div className="bg-white/80 backdrop-blur-sm rounded-2xl shadow-xl border border-[#b3cde0]/30 p-8">
          <div className="flex items-start space-x-6">
            <div className="w-12 h-12 bg-gradient-to-r from-[#6497b1] to-[#b3cde0] rounded-xl flex items-center justify-center">
              <User className="w-6 h-6 text-[#011f4b]" />
            </div>
            <div>
              <h4 className="text-lg font-bold text-[#011f4b] mb-3">Student Login Instructions</h4>
              <p className="text-sm text-[#03396c] leading-relaxed">
                After approval, the student can login using their <strong className="text-[#005b96]">email address</strong> as username 
                and their <strong className="text-[#005b96]">phone number</strong> as password. They should change their password after first login.
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}