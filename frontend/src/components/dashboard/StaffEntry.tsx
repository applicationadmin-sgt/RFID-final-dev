'use client'

import { useState, useEffect, useRef } from 'react'
import { getBackendUrl } from '@/lib/config'
import { Plus, Search, User, Edit, ArrowLeft, Save, X, Upload } from 'lucide-react'
import { Card } from '@/components/ui/Card'

interface Department {
  id: string
  departmentName: string
  departmentCode: string
}

interface StaffFormData {
  firstName: string
  middleName: string
  lastName: string
  employeeId: string
  phone: string
  email: string
  address: string
  bloodGroup: string
  designation: string
  joiningDate: string
}

type ViewMode = 'menu' | 'add' | 'edit' | 'search'

export default function StaffEntry() {
  const [viewMode, setViewMode] = useState<ViewMode>('menu')
  const [formData, setFormData] = useState<StaffFormData>({
    firstName: '',
    middleName: '',
    lastName: '',
    employeeId: '',
    phone: '',
    email: '',
    address: '',
    bloodGroup: '',
    designation: '',
    joiningDate: new Date().toISOString().split('T')[0],
  })
  
  const [departments, setDepartments] = useState<Department[]>([])
  const [isLoading, setIsLoading] = useState(false)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [searchEmpId, setSearchEmpId] = useState('')
  const [isSearching, setIsSearching] = useState(false)
  const [editingStaffId, setEditingStaffId] = useState<string | null>(null)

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

  useEffect(() => {
    const token = localStorage.getItem('token')
    if (!token) {
      setError('Please login to access the staff entry system')
      return
    }
    fetchDepartments()
  }, [])

  const fetchDepartments = async () => {
    try {
      const token = localStorage.getItem('token')
      const response = await fetch(`${getBackendUrl()}/api/hierarchy/departments/simple?limit=100&isActive=true`, {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
      })

      if (response.ok) {
        const result = await response.json()
        if (result.success) {
          setDepartments(result.data.departments || [])
        }
      }
    } catch (err) {
      console.error('Error fetching departments:', err)
    }
  }

  const handleSearchStaff = async () => {
    if (!searchEmpId.trim()) {
      setError('Please enter an employee ID')
      return
    }

    setIsSearching(true)
    setError('')

    try {
      const token = localStorage.getItem('token')
      const response = await fetch(`${getBackendUrl()}/api/staff/search?empId=${encodeURIComponent(searchEmpId)}`, {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
      })

      if (response.ok) {
        const result = await response.json()
        if (result.success && result.data) {
          const data = result.data
          setFormData({
            firstName: data.firstName || '',
            middleName: data.userLogin?.middleName || '',
            lastName: data.lastName || '',
            employeeId: data.empId || '',
            phone: data.userLogin?.phone || '',
            email: data.userLogin?.email || '',
            address: data.address || '',
            bloodGroup: data.bloodGroup || '',
            designation: data.designation || '',
            joiningDate: data.joinDate?.split('T')[0] || '',
          })
          setEditingStaffId(data.id)
          const staffPhotoPath = (data.hrNonTeachingStaffDetails?.[0]?.metadata as any)?.photoPath || data.photoS3Key
          const cleanStaffPhoto = staffPhotoPath?.startsWith('/') ? staffPhotoPath.substring(1) : staffPhotoPath
          setCurrentPhotoPath(cleanStaffPhoto ? `${getBackendUrl()}/${cleanStaffPhoto}` : null)
          setPhotoUploadStep('idle')
          setViewMode('edit')
        } else {
          setError('Staff not found with this employee ID')
        }
      } else {
        const errorData = await response.json()
        setError(errorData.error || 'Staff not found')
      }
    } catch (err: any) {
      setError(err.message || 'Failed to search staff')
    } finally {
      setIsSearching(false)
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setIsSubmitting(true)
    setError('')
    setSuccess('')

    // Validate required fields
    if (!formData.firstName.trim()) {
      setError('First Name is required')
      setIsSubmitting(false)
      return
    }

    if (!formData.employeeId.trim()) {
      setError('Employee ID is required')
      setIsSubmitting(false)
      return
    }

    if (formData.employeeId.trim().length > 12) {
      setError('Employee ID must not exceed 12 digits')
      setIsSubmitting(false)
      return
    }

    if (!formData.phone.trim()) {
      setError('Phone Number is required')
      setIsSubmitting(false)
      return
    }

    if (!formData.email.trim()) {
      setError('Email Address is required')
      setIsSubmitting(false)
      return
    }

    if (!formData.designation.trim()) {
      setError('Designation is required')
      setIsSubmitting(false)
      return
    }

    if (!formData.joiningDate.trim()) {
      setError('Joining Date is required')
      setIsSubmitting(false)
      return
    }

    // Validate phone format
    if (!/^\d{10}$/.test(formData.phone.trim())) {
      setError('Phone number must be exactly 10 digits')
      setIsSubmitting(false)
      return
    }

    // Validate email format
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email.trim())) {
      setError('Please enter a valid email address')
      setIsSubmitting(false)
      return
    }

    // Full name length validation (first + middle + last name combined)
    const fullNameLength = (formData.firstName + formData.middleName + formData.lastName).length
    if (fullNameLength > 24) {
      setError('Full name (first + middle + last names combined) must not exceed 24 characters total')
      setIsSubmitting(false)
      return
    }

    // Address length validation
    if (formData.address.trim().length > 100) {
      setError('Address must not exceed 100 characters')
      setIsSubmitting(false)
      return
    }

    try {
      const token = localStorage.getItem('token')
      const endpoint = editingStaffId 
        ? `${getBackendUrl()}/api/staff/${editingStaffId}`
        : `${getBackendUrl()}/api/staff`
      
      const method = editingStaffId ? 'PUT' : 'POST'

      // Transform data to match backend expectations
      const payload = {
        firstName: formData.firstName,
        middleName: formData.middleName,
        lastName: formData.lastName,
        empId: formData.employeeId,  // Backend expects empId
        email: formData.email,
        phone: formData.phone,
        address: formData.address,
        bloodGroup: formData.bloodGroup,
        designation: formData.designation,
        joiningDate: formData.joiningDate
      }

      const response = await fetch(endpoint, {
        method,
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(payload),
      })

      if (response.ok) {
        const result = await response.json()
        if (result.success) {
          setSuccess(
            editingStaffId 
              ? 'Staff data updated successfully! Changes are pending approval.'
              : 'Staff added successfully! Entry is pending approval.'
          )
          
          setTimeout(() => {
            resetForm()
            setViewMode('menu')
          }, 3000)
        } else {
          setError(result.error || 'Failed to save staff')
        }
      } else {
        const errorData = await response.json()
        setError(errorData.error || 'Failed to save staff')
      }
    } catch (err: any) {
      setError(err.message || 'Failed to save staff')
    } finally {
      setIsSubmitting(false)
    }
  }

  const resetForm = () => {
    setFormData({
      firstName: '',
      middleName: '',
      lastName: '',
      employeeId: '',
      phone: '',
      email: '',
      address: '',
      bloodGroup: '',
      designation: '',
      joiningDate: new Date().toISOString().split('T')[0],
    })
    setEditingStaffId(null)
    setSearchEmpId('')
    setError('')
    setSuccess('')
    setPhotoUploadStep('idle')
    setUploadedImageUrl(null)
    setCroppedPhotoData(null)
    setCurrentPhotoPath(null)
    setPhotoSuccess('')
  }

  const handleInputChange = (field: keyof StaffFormData, value: string) => {
    setFormData(prev => ({ ...prev, [field]: value }))
  }

  // --- Photo upload handlers ---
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
    if (!editingStaffId || !croppedPhotoData) return
    setIsUploadingPhoto(true)
    try {
      const token = localStorage.getItem('token')
      const r = await fetch(croppedPhotoData)
      const blob = await r.blob()
      const photoBlob = new Blob([blob], { type: 'image/jpeg' })
      const form = new FormData()
      form.append('photo', photoBlob, `${formData.employeeId}-photo.jpg`)
      const response = await fetch(`${getBackendUrl()}/api/staff/${editingStaffId}/photo`, {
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
            <h1 className="text-3xl font-bold mb-2">Staff Data Entry</h1>
            <p className="text-[#b3cde0] text-lg">Add new staff or edit existing staff data</p>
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
            <p className="text-[#03396c] font-semibold">Loading departments...</p>
          </div>
        )}

        {/* Action Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
          {/* Add New Staff Card */}
          <div 
            className="bg-white/80 backdrop-blur-sm rounded-2xl border border-[#b3cde0]/30 shadow-xl p-8 hover:shadow-2xl transition-all duration-300 cursor-pointer hover:bg-[#b3cde0]/5 hover:border-[#6497b1]/50 transform hover:scale-105"
            onClick={() => {
              setViewMode('add');
              if (departments.length === 0) {
                fetchDepartments();
              }
            }}
          >
            <div className="flex items-center space-x-6">
              <div className="w-16 h-16 bg-gradient-to-r from-[#011f4b] to-[#005b96] rounded-xl flex items-center justify-center shadow-lg">
                <Plus className="w-8 h-8 text-white" />
              </div>
              <div>
                <h3 className="text-xl font-bold text-[#011f4b] mb-2">Add New Staff</h3>
                <p className="text-[#03396c]/80 leading-relaxed">Register a new non-teaching staff member</p>
              </div>
            </div>
          </div>

          {/* Edit Existing Staff Card */}
          <div 
            className="bg-white/80 backdrop-blur-sm rounded-2xl border border-[#b3cde0]/30 shadow-xl p-8 hover:shadow-2xl transition-all duration-300 cursor-pointer hover:bg-[#b3cde0]/5 hover:border-[#6497b1]/50 transform hover:scale-105"
            onClick={() => setViewMode('search')}
          >
            <div className="flex items-center space-x-6">
              <div className="w-16 h-16 bg-gradient-to-r from-[#005b96] to-[#6497b1] rounded-xl flex items-center justify-center shadow-lg">
                <Edit className="w-8 h-8 text-white" />
              </div>
              <div>
                <h3 className="text-xl font-bold text-[#011f4b] mb-2">Edit Existing Staff</h3>
                <p className="text-[#03396c]/80 leading-relaxed">Search and update staff information</p>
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
                  <span>New staff entries require approval before becoming active</span>
                </li>
                <li className="flex items-start">
                  <span className="text-[#005b96] mr-2">•</span>
                  <span>All changes to existing staff data require re-approval</span>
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
              <h1 className="text-3xl font-bold mb-2">Search Staff</h1>
              <p className="text-[#b3cde0] text-lg">Enter employee ID to find and edit staff data</p>
            </div>
          </div>
        </div>

        {/* Search Form */}
        <div className="bg-white/80 backdrop-blur-sm rounded-2xl shadow-xl border border-[#b3cde0]/30 p-8">
          <div className="space-y-6">
            <div>
              <label className="block text-sm font-semibold text-[#011f4b] mb-3">
                Employee ID
              </label>
              <div className="flex space-x-4">
                <input
                  type="text"
                  value={searchEmpId}
                  onChange={(e) => setSearchEmpId(e.target.value.replace(/\D/g, '').slice(0, 12))}
                  maxLength={12}
                  placeholder="Enter employee ID"
                  className="flex-1 px-4 py-3 border border-[#b3cde0]/50 rounded-xl focus:ring-2 focus:ring-[#005b96] focus:border-[#005b96] transition-all duration-200 bg-white/50"
                  onKeyPress={(e) => e.key === 'Enter' && handleSearchStaff()}
                />
                <button
                  onClick={handleSearchStaff}
                  disabled={isSearching || !searchEmpId.trim()}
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

  return (
    <div className="min-h-screen bg-gradient-to-br from-[#b3cde0]/20 via-[#f8fafc] to-[#e2e8f0] space-y-8">
      {/* Header */}
      <div className="bg-gradient-to-r from-[#011f4b] to-[#005b96] rounded-2xl p-8 text-white shadow-2xl">
        <div className="flex items-center space-x-6">
          <button
            onClick={() => {resetForm(); setViewMode('menu')}}
            className="p-3 bg-white/20 hover:bg-white/30 rounded-xl transition-all duration-200 backdrop-blur-sm border border-white/30"
          >
            <ArrowLeft className="w-6 h-6" />
          </button>
          <div>
            <h1 className="text-3xl font-bold mb-2">
              {viewMode === 'add' ? 'Add New Staff' : 'Edit Staff Data'}
            </h1>
            <p className="text-[#b3cde0] text-lg">
              {viewMode === 'add' 
                ? 'Enter staff information to create a new entry' 
                : 'Update staff information - changes require approval'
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
                <label className="block text-sm font-semibold text-[#011f4b] mb-2">Middle Name</label>
                <input
                  type="text"
                  value={formData.middleName}
                  onChange={(e) => handleInputChange('middleName', e.target.value.replace(/[^a-zA-Z ]/g, ''))}
                  className="w-full px-4 py-3 border border-[#b3cde0]/50 rounded-xl focus:ring-2 focus:ring-[#005b96] focus:border-[#005b96] transition-all duration-200"
                  placeholder="Enter middle name (optional)"
                />
              </div>

              <div>
                <label className="block text-sm font-semibold text-[#011f4b] mb-2">Last Name</label>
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

          <div>
            <h3 className="text-xl font-bold text-[#011f4b] mb-6 pb-3 border-b border-[#b3cde0]/30">Contact Information</h3>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <div>
                <label className="block text-sm font-semibold text-[#011f4b] mb-2">
                  Employee ID <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  value={formData.employeeId}
                  onChange={(e) => handleInputChange('employeeId', e.target.value.replace(/\D/g, '').slice(0, 12))}
                  maxLength={12}
                  disabled={editingStaffId !== null}
                  className="w-full px-4 py-3 border border-[#b3cde0]/50 rounded-xl focus:ring-2 focus:ring-[#005b96] focus:border-[#005b96] transition-all duration-200 disabled:bg-gray-100 disabled:cursor-not-allowed"
                  placeholder="Enter employee ID"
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
                  placeholder="Enter 10-digit phone"
                  required
                />
              </div>

              <div>
                <label className="block text-sm font-semibold text-[#011f4b] mb-2">
                  Email Address <span className="text-red-500">*</span>
                </label>
                <input
                  type="email"
                  value={formData.email}
                  onChange={(e) => handleInputChange('email', e.target.value)}
                  className="w-full px-4 py-3 border border-[#b3cde0]/50 rounded-xl focus:ring-2 focus:ring-[#005b96] focus:border-[#005b96] transition-all duration-200"
                  placeholder="Enter email"
                  required
                />
              </div>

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
                  className="w-full px-4 py-3 border border-[#b3cde0]/50 rounded-xl focus:ring-2 focus:ring-[#005b96] focus:border-[#005b96] transition-all duration-200 bg-white"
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

          <div>
            <h3 className="text-xl font-bold text-[#011f4b] mb-6 pb-3 border-b border-[#b3cde0]/30">Employment Information</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <label className="block text-sm font-semibold text-[#011f4b] mb-2">Designation</label>
                <select
                  value={formData.designation}
                  onChange={(e) => handleInputChange('designation', e.target.value)}
                  className="w-full px-4 py-3 border border-[#b3cde0]/50 rounded-xl focus:ring-2 focus:ring-[#005b96] focus:border-[#005b96] transition-all duration-200 bg-white"
                  required
                >
                  <option value="">Select Designation</option>
                  <option value="AC Technician">AC Technician</option>
                  <option value="Academic Counsellor">Academic Counsellor</option>
                  <option value="Academic Reseacher">Academic Reseacher</option>
                  <option value="Accountant">Accountant</option>
                  <option value="Additional General Manager">Additional General Manager</option>
                  <option value="Admin Assistant">Admin Assistant</option>
                  <option value="Admin Officer">Admin Officer</option>
                  <option value="Administrator">Administrator</option>
                  <option value="ANM">ANM</option>
                  <option value="Application Manager">Application Manager</option>
                  <option value="Applied Geopolitical Researcher">Applied Geopolitical Researcher</option>
                  <option value="Architect">Architect</option>
                  <option value="Area Manager">Area Manager</option>
                  <option value="Assistant">Assistant</option>
                  <option value="Assistant - SEO">Assistant - SEO</option>
                  <option value="Assistant Chief Warden">Assistant Chief Warden</option>
                  <option value="Assistant Cook">Assistant Cook</option>
                  <option value="Assistant Coordinator">Assistant Coordinator</option>
                  <option value="Assistant Data Analyst">Assistant Data Analyst</option>
                  <option value="Assistant Director">Assistant Director</option>
                  <option value="Assistant Electrician">Assistant Electrician</option>
                  <option value="Assistant General Manager">Assistant General Manager</option>
                  <option value="Assistant Librarian">Assistant Librarian</option>
                  <option value="Assistant Manager">Assistant Manager</option>
                  <option value="Assistant Manager (Administration)">Assistant Manager (Administration)</option>
                  <option value="Assistant Manager (Data Management)">Assistant Manager (Data Management)</option>
                  <option value="Assistant Manager Facilities">Assistant Manager Facilities</option>
                  <option value="Assistant Nursing Superintendent">Assistant Nursing Superintendent</option>
                  <option value="Assistant Photographer">Assistant Photographer</option>
                  <option value="Assistant Registrar">Assistant Registrar</option>
                  <option value="Assistant Security Officer">Assistant Security Officer</option>
                  <option value="Assistant Store Keeper">Assistant Store Keeper</option>
                  <option value="Assistant Supervisor">Assistant Supervisor</option>
                  <option value="Assistant System Administrator">Assistant System Administrator</option>
                  <option value="Assistant Technician">Assistant Technician</option>
                  <option value="Assistant Warden">Assistant Warden</option>
                  <option value="Assistant Web Developer">Assistant Web Developer</option>
                  <option value="Associate Director">Associate Director</option>
                  <option value="Attendant">Attendant</option>
                  <option value="Audio & Video Engineer">Audio & Video Engineer</option>
                  <option value="Audiologist - Gr. I">Audiologist - Gr. I</option>
                  <option value="Audiologist Grade-II">Audiologist Grade-II</option>
                  <option value="Banquet Captain">Banquet Captain</option>
                  <option value="Billing Engineer">Billing Engineer</option>
                  <option value="Biomedical Engineer">Biomedical Engineer</option>
                  <option value="CAD Lab Instructor">CAD Lab Instructor</option>
                  <option value="Cameraman">Cameraman</option>
                  <option value="Caretaker">Caretaker</option>
                  <option value="Carpenter">Carpenter</option>
                  <option value="Cashier">Cashier</option>
                  <option value="Ceramic Technician">Ceramic Technician</option>
                  <option value="Chairperson">Chairperson</option>
                  <option value="Chief Nursing Superintendent">Chief Nursing Superintendent</option>
                  <option value="Civil Engineer">Civil Engineer</option>
                  <option value="Cleaner">Cleaner</option>
                  <option value="Clerk">Clerk</option>
                  <option value="Club Incharge (Film Making)">Club Incharge (Film Making)</option>
                  <option value="Club Incharge (Theatre)">Club Incharge (Theatre)</option>
                  <option value="Club Master">Club Master</option>
                  <option value="Club Master (Music)">Club Master (Music)</option>
                  <option value="Computer Operator">Computer Operator</option>
                  <option value="Conductor">Conductor</option>
                  <option value="Content Writer">Content Writer</option>
                  <option value="Controller of Examination">Controller of Examination</option>
                  <option value="Cook">Cook</option>
                  <option value="Coordinator">Coordinator</option>
                  <option value="Counseling Psychologist">Counseling Psychologist</option>
                  <option value="Creative Director">Creative Director</option>
                  <option value="CT Technician">CT Technician</option>
                  <option value="Data Analyst">Data Analyst</option>
                  <option value="Data Analyst Executive">Data Analyst Executive</option>
                  <option value="Data Entry Operator">Data Entry Operator</option>
                  <option value="Demonstrator cum Lab Technician">Demonstrator cum Lab Technician</option>
                  <option value="Dental Chair Mechanic">Dental Chair Mechanic</option>
                  <option value="Dental Technician">Dental Technician</option>
                  <option value="Deputy Chief Security Officer">Deputy Chief Security Officer</option>
                  <option value="Deputy COE">Deputy COE</option>
                  <option value="Deputy Director - Operations & Programs">Deputy Director - Operations & Programs</option>
                  <option value="Deputy Librarian">Deputy Librarian</option>
                  <option value="Deputy Manager">Deputy Manager</option>
                  <option value="Deputy Nursing Superintendent">Deputy Nursing Superintendent</option>
                  <option value="Deputy Registrar">Deputy Registrar</option>
                  <option value="DG Operator">DG Operator</option>
                  <option value="DG Supervisor">DG Supervisor</option>
                  <option value="Dietician">Dietician</option>
                  <option value="Director">Director</option>
                  <option value="Driver">Driver</option>
                  <option value="Drone Operator">Drone Operator</option>
                  <option value="Ear Mould Technician">Ear Mould Technician</option>
                  <option value="Electrician">Electrician</option>
                  <option value="Engineer">Engineer</option>
                  <option value="Executive">Executive</option>
                  <option value="Executive (Information Technology)">Executive (Information Technology)</option>
                  <option value="Executive Assistant">Executive Assistant</option>
                  <option value="Executive Director">Executive Director</option>
                  <option value="Executive Quality & Admin">Executive Quality & Admin</option>
                  <option value="Fire and Safety Officer">Fire and Safety Officer</option>
                  <option value="Fire Man">Fire Man</option>
                  <option value="Front Office Executive">Front Office Executive</option>
                  <option value="Frontend Developer">Frontend Developer</option>
                  <option value="Gaffer">Gaffer</option>
                  <option value="Gardener">Gardener</option>
                  <option value="Gas Line Operator">Gas Line Operator</option>
                  <option value="General Manager">General Manager</option>
                  <option value="Geopoltical Research Analyst">Geopoltical Research Analyst</option>
                  <option value="Graphic Designer">Graphic Designer</option>
                  <option value="Gunman">Gunman</option>
                  <option value="Head">Head</option>
                  <option value="Head Gardener">Head Gardener</option>
                  <option value="Head Operations">Head Operations</option>
                  <option value="Head-IT">Head-IT</option>
                  <option value="Health Inspector">Health Inspector</option>
                  <option value="Help Desk Executive">Help Desk Executive</option>
                  <option value="Helper">Helper</option>
                  <option value="HR Executive">HR Executive</option>
                  <option value="HVAC Engineer">HVAC Engineer</option>
                  <option value="Incharge">Incharge</option>
                  <option value="Incubation Manager">Incubation Manager</option>
                  <option value="Interior Decorator">Interior Decorator</option>
                  <option value="IPD Executive">IPD Executive</option>
                  <option value="JOINT C.E.O.">JOINT C.E.O.</option>
                  <option value="Joint Registrar">Joint Registrar</option>
                  <option value="Junior Executive">Junior Executive</option>
                  <option value="Kitchen boy">Kitchen boy</option>
                  <option value="Kitchen Supervisor">Kitchen Supervisor</option>
                  <option value="Lab Assistant">Lab Assistant</option>
                  <option value="Lab Attendant">Lab Attendant</option>
                  <option value="Lab Instructor">Lab Instructor</option>
                  <option value="Lab Technician">Lab Technician</option>
                  <option value="Law Officer">Law Officer</option>
                  <option value="Lead - Learning & Development">Lead - Learning & Development</option>
                  <option value="Lecture Theater In-charge">Lecture Theater In-charge</option>
                  <option value="Liaison Officer">Liaison Officer</option>
                  <option value="Librarian">Librarian</option>
                  <option value="Library Assistant">Library Assistant</option>
                  <option value="Lift Operator">Lift Operator</option>
                  <option value="Maintenance Engineer">Maintenance Engineer</option>
                  <option value="Manager">Manager</option>
                  <option value="Manager (Paid Marketing)">Manager (Paid Marketing)</option>
                  <option value="Manager Liaison & Publicity">Manager Liaison & Publicity</option>
                  <option value="Manager On Duty">Manager On Duty</option>
                  <option value="Mason">Mason</option>
                  <option value="Mason Helper">Mason Helper</option>
                  <option value="Medical Officer">Medical Officer</option>
                  <option value="Medical Record Officer">Medical Record Officer</option>
                  <option value="Medical Social Worker">Medical Social Worker</option>
                  <option value="Medical Transcriptionist">Medical Transcriptionist</option>
                  <option value="MEP Engineer">MEP Engineer</option>
                  <option value="MIS Executive">MIS Executive</option>
                  <option value="Motor Mechanic">Motor Mechanic</option>
                  <option value="Multi Skilled Technician">Multi Skilled Technician</option>
                  <option value="Naturopathy Therapist">Naturopathy Therapist</option>
                  <option value="Network Engineer">Network Engineer</option>
                  <option value="Nurse Practitioner (Critical Care)">Nurse Practitioner (Critical Care)</option>
                  <option value="Nursing Assistant">Nursing Assistant</option>
                  <option value="Nursing Educator">Nursing Educator</option>
                  <option value="Nursing Superintendent">Nursing Superintendent</option>
                  <option value="Office Assisant">Office Assisant</option>
                  <option value="Office Assistant">Office Assistant</option>
                  <option value="Office Boy">Office Boy</option>
                  <option value="Office Coordinator">Office Coordinator</option>
                  <option value="Office Executive">Office Executive</option>
                  <option value="Office Superintendent">Office Superintendent</option>
                  <option value="Online Editor">Online Editor</option>
                  <option value="OPD Executive">OPD Executive</option>
                  <option value="OPD Staff">OPD Staff</option>
                  <option value="Operation Manager">Operation Manager</option>
                  <option value="Organizational Psychologist-P&C Analyst">Organizational Psychologist-P&C Analyst</option>
                  <option value="P.A. to Dean">P.A. to Dean</option>
                  <option value="PA to Registrar">PA to Registrar</option>
                  <option value="Painter">Painter</option>
                  <option value="Panchkarma Technician">Panchkarma Technician</option>
                  <option value="Pantry Boy">Pantry Boy</option>
                  <option value="Peon">Peon</option>
                  <option value="Personal Assistant">Personal Assistant</option>
                  <option value="Pharmacist">Pharmacist</option>
                  <option value="Photographer">Photographer</option>
                  <option value="Physical Instructor">Physical Instructor</option>
                  <option value="Plaster Technician">Plaster Technician</option>
                  <option value="Plumber">Plumber</option>
                  <option value="Plumber Helper">Plumber Helper</option>
                  <option value="Pro Chancellor">Pro Chancellor</option>
                  <option value="Producer">Producer</option>
                  <option value="Production Executive">Production Executive</option>
                  <option value="Program Coordinator">Program Coordinator</option>
                  <option value="Program Officer">Program Officer</option>
                  <option value="Program Researcher">Program Researcher</option>
                  <option value="Project Assistant">Project Assistant</option>
                  <option value="Prosector">Prosector</option>
                  <option value="Psychologist">Psychologist</option>
                  <option value="Public Relation Officer">Public Relation Officer</option>
                  <option value="Public Relations Officer">Public Relations Officer</option>
                  <option value="Radiographer">Radiographer</option>
                  <option value="Receptionist">Receptionist</option>
                  <option value="Regional Manager">Regional Manager</option>
                  <option value="Registrar">Registrar</option>
                  <option value="Research Assistant">Research Assistant</option>
                  <option value="Research Associate">Research Associate</option>
                  <option value="Result Superintendent">Result Superintendent</option>
                  <option value="S.T.P Operator">S.T.P Operator</option>
                  <option value="Section Officer">Section Officer</option>
                  <option value="Security Guard">Security Guard</option>
                  <option value="Senior Academic Counsellor">Senior Academic Counsellor</option>
                  <option value="Senior Analyst">Senior Analyst</option>
                  <option value="Senior Biomedical Engineer">Senior Biomedical Engineer</option>
                  <option value="Senior Carpenter">Senior Carpenter</option>
                  <option value="Senior Communications Design Specialist">Senior Communications Design Specialist</option>
                  <option value="Senior Content Writer">Senior Content Writer</option>
                  <option value="Senior Data & Policy Manager">Senior Data & Policy Manager</option>
                  <option value="Senior Dietician">Senior Dietician</option>
                  <option value="Senior Electrician">Senior Electrician</option>
                  <option value="Senior Engineer">Senior Engineer</option>
                  <option value="Senior Executive">Senior Executive</option>
                  <option value="Senior Executive - Billing">Senior Executive - Billing</option>
                  <option value="Senior Gardener">Senior Gardener</option>
                  <option value="Senior Manager">Senior Manager</option>
                  <option value="Senior Manager Accounts">Senior Manager Accounts</option>
                  <option value="Senior Mason">Senior Mason</option>
                  <option value="Senior Pharmacist">Senior Pharmacist</option>
                  <option value="Senior Photographer">Senior Photographer</option>
                  <option value="Senior Plumber">Senior Plumber</option>
                  <option value="Senior Radiographer">Senior Radiographer</option>
                  <option value="Senior Research Communications Manager">Senior Research Communications Manager</option>
                  <option value="Senior Storekeeper">Senior Storekeeper</option>
                  <option value="Senior System Administrator">Senior System Administrator</option>
                  <option value="Senior Technician">Senior Technician</option>
                  <option value="Senior Video Editor">Senior Video Editor</option>
                  <option value="Senior Warden">Senior Warden</option>
                  <option value="Senior Welder">Senior Welder</option>
                  <option value="Site Engineer">Site Engineer</option>
                  <option value="Social Media Executive">Social Media Executive</option>
                  <option value="Soft Skill Trainer">Soft Skill Trainer</option>
                  <option value="Speech Pathologist Grade-1">Speech Pathologist Grade-1</option>
                  <option value="Speech Therapist">Speech Therapist</option>
                  <option value="Sr. Academic Counsellor">Sr. Academic Counsellor</option>
                  <option value="Sr. Manager">Sr. Manager</option>
                  <option value="Staff Nurse">Staff Nurse</option>
                  <option value="Steward (F&B)">Steward (F&B)</option>
                  <option value="Store Assistant">Store Assistant</option>
                  <option value="Store Executive">Store Executive</option>
                  <option value="Store Keeper">Store Keeper</option>
                  <option value="Superintendent">Superintendent</option>
                  <option value="Superintendent (Admin)">Superintendent (Admin)</option>
                  <option value="Supervisor">Supervisor</option>
                  <option value="Supervisor Operations">Supervisor Operations</option>
                  <option value="Supervisor- Services">Supervisor- Services</option>
                  <option value="System Administrator">System Administrator</option>
                  <option value="System Engineer">System Engineer</option>
                  <option value="Team Leader">Team Leader</option>
                  <option value="Technical Lead">Technical Lead</option>
                  <option value="Technical Supervisor">Technical Supervisor</option>
                  <option value="Technical Support Engg.">Technical Support Engg.</option>
                  <option value="Technician">Technician</option>
                  <option value="Technician (Blood Bank)">Technician (Blood Bank)</option>
                  <option value="Technician (Cardiology)">Technician (Cardiology)</option>
                  <option value="Technician (CSSD)">Technician (CSSD)</option>
                  <option value="Technician (CT)">Technician (CT)</option>
                  <option value="Technician (Dialysis)">Technician (Dialysis)</option>
                  <option value="Technician (Lab)">Technician (Lab)</option>
                  <option value="Technician (Neuro)">Technician (Neuro)</option>
                  <option value="Technician (Optometrist)">Technician (Optometrist)</option>
                  <option value="Technician (OT)">Technician (OT)</option>
                  <option value="Technician (X-Ray)">Technician (X-Ray)</option>
                  <option value="Technician-Panchkarma">Technician-Panchkarma</option>
                  <option value="Tele Counsellor">Tele Counsellor</option>
                  <option value="Trainee">Trainee</option>
                  <option value="Trainer">Trainer</option>
                  <option value="Tutor">Tutor</option>
                  <option value="Utility Helper">Utility Helper</option>
                  <option value="Vice President Business Solution">Vice President Business Solution</option>
                  <option value="Video Editor">Video Editor</option>
                  <option value="Videographer">Videographer</option>
                  <option value="Ward Aya">Ward Aya</option>
                  <option value="Ward Boy">Ward Boy</option>
                  <option value="Warden">Warden</option>
                  <option value="Web Developer">Web Developer</option>
                  <option value="Welder">Welder</option>
                  <option value="Wireman">Wireman</option>
                </select>
              </div>

              <div>
                <label className="block text-sm font-semibold text-[#011f4b] mb-2">Joining Date <span className="text-red-500">*</span></label>
                <input
                  type="date"
                  required
                  value={formData.joiningDate}
                  onChange={(e) => handleInputChange('joiningDate', e.target.value)}
                  className="w-full px-4 py-3 border border-[#b3cde0]/50 rounded-xl focus:ring-2 focus:ring-[#005b96] focus:border-[#005b96] transition-all duration-200"
                />
              </div>
            </div>
          </div>

          {/* Staff Photo — Edit Mode Only */}
          {editingStaffId && (
            <div>
              <h3 className="text-xl font-bold text-[#011f4b] mb-6 pb-3 border-b border-[#b3cde0]/30">Staff Photo</h3>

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
                        const empId = formData.employeeId
                        const designation = formData.designation
                        return `<!DOCTYPE html><html><head><style>* { margin: 0; padding: 0; box-sizing: border-box; } html, body { width: 86mm; height: 54mm; margin: 0; padding: 0; overflow: hidden; font-family: Arial, sans-serif; } .card-container { width: 86mm; height: 54mm; position: relative; } .card-side { width: 86mm; height: 54mm; position: relative; background-size: 100% 100%; background-position: center center; background-repeat: no-repeat; } .front-card { background-image: url('/background/staff_card_front.png'); } .card-overlay { position: absolute; width: 100%; height: 100%; top: 0; left: 0; } .front-photo { position: absolute; top: 10.4mm; left: 24.5mm; width: 21.2mm; height: 21.2mm; border-radius: 90%; overflow: hidden; } .front-photo img { width: 100%; height: 100%; object-fit: cover; transform: rotate(-90deg); } .front-name { position: absolute; top: 40%; left: 26.8mm; transform: translateY(-50%) rotate(-90deg); transform-origin: center; width: 50mm; text-align: center; font-weight: bold; font-size: 8pt; color: #000; white-space: nowrap; } .front-id { position: absolute; top: 40%; left: 36.3mm; transform: translateY(-50%) rotate(-90deg); transform-origin: center; width: 50mm; text-align: center; font-size: 7pt; font-weight: bold; color: #000; white-space: nowrap; } .front-designation { position: absolute; top: 40%; left: 40mm; transform: translateY(-50%) rotate(-90deg); transform-origin: center; width: 50mm; text-align: center; font-size: 6pt; font-weight: bold; color: #000; white-space: nowrap; }</style></head><body><div class="card-container"><div class="card-side front-card"><div class="card-overlay"><div class="front-photo"><img src="${croppedPhotoData}" alt="${fullName}" /></div><div class="front-name">${fullName}</div><div class="front-id">Emp ID: ${empId}</div><div class="front-designation">${designation}</div></div></div></div></body></html>`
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

          {/* Error Message */}
          {error && (
            <div className="bg-gradient-to-r from-red-50 to-red-100 border border-red-200 text-red-700 px-6 py-4 rounded-xl shadow-lg">
              <div className="flex items-center">
                <span className="mr-3 text-xl">⚠️</span>
                <span className="font-semibold">{error}</span>
              </div>
            </div>
          )}

          <div className="flex justify-end space-x-4 pt-6 border-t border-[#b3cde0]/30">
            <button
              type="button"
              onClick={() => {resetForm(); setViewMode('menu')}}
              className="px-8 py-3 border-2 border-[#b3cde0] text-[#03396c] rounded-xl hover:bg-[#b3cde0]/10 font-semibold transition-all duration-200 flex items-center space-x-3 shadow-md hover:shadow-lg transform hover:scale-105"
            >
              <X className="w-5 h-5" />
              <span>Cancel</span>
            </button>

            <button
              type="submit"
              disabled={isSubmitting}
              className="px-8 py-3 bg-gradient-to-r from-[#005b96] to-[#6497b1] hover:from-[#6497b1] hover:to-[#b3cde0] text-white rounded-xl font-semibold transition-all duration-300 disabled:opacity-50 disabled:cursor-not-allowed flex items-center space-x-3 shadow-lg hover:shadow-xl transform hover:scale-105 disabled:transform-none"
            >
              <Save className="w-5 h-5" />
              <span>{isSubmitting ? 'Saving...' : viewMode === 'add' ? 'Add Staff' : 'Update Staff'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
