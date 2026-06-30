'use client'

import { useState, useEffect } from 'react'
import { getApiEndpoint, getBackendUrl } from '@/lib/config'
import { 
  School, 
  Building2, 
  GraduationCap, 
  Plus, 
  Search, 
  Filter, 
  Edit, 
  Trash2, 
  Eye,
  Users,
  Building,
  BookOpen
} from 'lucide-react'
import { Card } from '@/components/ui/Card'

interface Faculty {
  id: string
  facultyCode: string
  facultyName: string
  facultyType: string
  shortName?: string
  description?: string
  establishedYear?: number
  contactEmail?: string
  contactPhone?: string
  officeLocation?: string
  websiteUrl?: string
  isActive: boolean
  createdAt: string
  headOfFaculty?: {
    id: string
    uid: string
    email: string
    employeeDetails?: {
      firstName: string
      lastName?: string
      displayName?: string
    }
  }
  departments: Array<{
    id: string
    departmentName: string
    isActive: boolean
    _count: {
      programs: number
    }
  }>
  _count: {
    departments: number
  }
}

interface Department {
  id: string
  departmentCode: string
  departmentName: string
  shortName?: string
  description?: string
  establishedYear?: number
  contactEmail?: string
  contactPhone?: string
  officeLocation?: string
  budgetAllocation?: number
  isActive: boolean
  faculty: {
    id: string
    facultyName: string
    facultyCode: string
    shortName?: string
  }
  headOfDepartment?: {
    id: string
    uid: string
    email: string
    employeeDetails?: {
      firstName: string
      lastName?: string
      displayName?: string
    }
  }
  _count: {
    programs: number
    employees: number
  }
}

interface Program {
  id: string
  programCode: string
  programName: string
  programType: string
  shortName?: string
  description?: string
  durationYears: number
  durationSemesters: number
  totalCredits?: number
  admissionCapacity: number
  currentEnrollment: number
  accreditationBody?: string
  accreditationStatus?: string
  isActive: boolean
  department: {
    id: string
    departmentName: string
    departmentCode: string
    shortName?: string
    faculty: {
      id: string
      facultyName: string
      facultyCode: string
      shortName?: string
    }
  }
  programCoordinator?: {
    id: string
    uid: string
    email: string
    employeeDetails?: {
      firstName: string
      lastName?: string
      displayName?: string
    }
  }
  _count: {
    sections: number
  }
}

interface PotentialHead {
  id: string
  uid: string
  email: string
  role: string
  employeeDetails?: {
    firstName: string
    lastName?: string
    displayName?: string
    designation?: string
    empId?: string
  }
}

interface Stats {
  faculties: {
    total: number
    active: number
    inactive: number
  }
  departments: {
    total: number
    active: number
    inactive: number
  }
  programs: {
    total: number
    active: number
    inactive: number
  }
  sections: {
    total: number
  }
  students: {
    total: number
  }
}

type ViewMode = 'faculties' | 'departments' | 'programs'

export function HierarchyManagement() {
  const [viewMode, setViewMode] = useState<ViewMode>('faculties')
  const [faculties, setFaculties] = useState<Faculty[]>([])
  const [departments, setDepartments] = useState<Department[]>([])
  const [programs, setPrograms] = useState<Program[]>([])
  const [potentialHeads, setPotentialHeads] = useState<PotentialHead[]>([])
  const [stats, setStats] = useState<Stats | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState('')
  
  // Search and filter states
  const [searchQuery, setSearchQuery] = useState('')
  const [selectedFacultyType, setSelectedFacultyType] = useState('')
  const [selectedProgramType, setSelectedProgramType] = useState('')
  const [statusFilter, setStatusFilter] = useState('all')
  const [selectedFacultyFilter, setSelectedFacultyFilter] = useState('')
  const [selectedDepartmentFilter, setSelectedDepartmentFilter] = useState('')
  
  // Modal states
  const [showCreateModal, setShowCreateModal] = useState(false)
  const [showEditModal, setShowEditModal] = useState(false)
  const [showViewModal, setShowViewModal] = useState(false)
  const [selectedItem, setSelectedItem] = useState<Faculty | Department | Program | null>(null)
  
  // Form states
  const [formData, setFormData] = useState<any>({})
  const [isSubmitting, setIsSubmitting] = useState(false)

  // Search states for head dropdowns
  const [headOfFacultySearch, setHeadOfFacultySearch] = useState('')
  const [headOfDepartmentSearch, setHeadOfDepartmentSearch] = useState('')
  const [programCoordinatorSearch, setProgramCoordinatorSearch] = useState('')

  // Pagination
  const [currentPage, setCurrentPage] = useState(1)
  const [totalPages, setTotalPages] = useState(1)
  const [totalCount, setTotalCount] = useState(0)

  // Faculty types and program types
  const facultyTypes = [
    { value: 'medical', label: 'Medical' },
    { value: 'non_medical', label: 'Non-Medical' }
  ]

  const programTypes = [
    { value: 'ug', label: 'UG' },
    { value: 'pg', label: 'PG' },
    { value: 'phd', label: 'PhD' },
    { value: 'diploma', label: 'Diploma' },
    { value: 'pg_diploma', label: 'PG Diploma' },
    { value: 'integrated_phd', label: 'Integrated PhD' },
    { value: 'mphil', label: 'MPhil' }
  ]

  useEffect(() => {
    fetchData()
    fetchStats()
    fetchPotentialHeads()
  }, [viewMode, currentPage, searchQuery, selectedFacultyType, selectedProgramType, statusFilter, selectedFacultyFilter, selectedDepartmentFilter])

  const fetchData = async () => {
    try {
      setIsLoading(true)
      setError('')
      
      const token = localStorage.getItem('token')
      if (!token) {
        throw new Error('No authentication token found')
      }

      let endpoint = ''
      let params = new URLSearchParams({
        page: currentPage.toString(),
        limit: '10',
      })

      if (searchQuery) params.append('search', searchQuery)
      if (statusFilter !== 'all') params.append('isActive', (statusFilter === 'active').toString())

      switch (viewMode) {
        case 'faculties':
          endpoint = '/api/hierarchy/faculties'
          if (selectedFacultyType) params.append('facultyType', selectedFacultyType)
          break
        case 'departments':
          endpoint = '/api/hierarchy/departments'
          if (selectedFacultyFilter) params.append('facultyId', selectedFacultyFilter)
          break
        case 'programs':
          endpoint = '/api/hierarchy/programs'
          if (selectedProgramType) params.append('programType', selectedProgramType)
          if (selectedDepartmentFilter) params.append('departmentId', selectedDepartmentFilter)
          break
      }

      const response = await fetch(`${getBackendUrl()}${endpoint}?${params}`, {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
      })

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`)
      }

      const result = await response.json()
      
      if (result.success) {
        switch (viewMode) {
          case 'faculties':
            setFaculties(result.data.faculties)
            break
          case 'departments':
            setDepartments(result.data.departments)
            break
          case 'programs':
            setPrograms(result.data.programs)
            break
        }
        
        setTotalPages(result.data.pagination.total)
        setTotalCount(result.data.pagination.count)
      } else {
        throw new Error(result.error || 'Failed to fetch data')
      }
    } catch (err: any) {
      console.error('Error fetching data:', err)
      setError(err.message || 'Failed to fetch data')
    } finally {
      setIsLoading(false)
    }
  }

  const fetchStats = async () => {
    try {
      const token = localStorage.getItem('token')
      if (!token) return

      const response = await fetch(`${getBackendUrl()}/api/hierarchy/stats`, {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
      })

      if (response.ok) {
        const result = await response.json()
        if (result.success) {
          setStats(result.data)
        }
      }
    } catch (err) {
      console.error('Error fetching stats:', err)
    }
  }

  const fetchPotentialHeads = async () => {
    try {
      const token = localStorage.getItem('token')
      if (!token) return

      const response = await fetch(`${getBackendUrl()}/api/hierarchy/potential-heads`, {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
      })

      if (response.ok) {
        const result = await response.json()
        if (result.success) {
          setPotentialHeads(result.data)
        }
      }
    } catch (err) {
      console.error('Error fetching potential heads:', err)
    }
  }

  const handleCreate = () => {
    setFormData({})
    setHeadOfFacultySearch('')
    setHeadOfDepartmentSearch('')
    setProgramCoordinatorSearch('')
    setShowCreateModal(true)
  }

  const handleEdit = (item: Faculty | Department | Program) => {
    setSelectedItem(item)
    setFormData(item)
    setHeadOfFacultySearch('')
    setHeadOfDepartmentSearch('')
    setProgramCoordinatorSearch('')
    setShowEditModal(true)
  }

  const handleView = (item: Faculty | Department | Program) => {
    setSelectedItem(item)
    setShowViewModal(true)
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setIsSubmitting(true)
    setError('')

    try {
      const token = localStorage.getItem('token')
      if (!token) {
        throw new Error('No authentication token found')
      }

      let endpoint = ''
      let method = 'POST'

      if (showEditModal && selectedItem) {
        method = 'PUT'
        switch (viewMode) {
          case 'faculties':
            endpoint = `/api/hierarchy/faculties/${selectedItem.id}`
            break
          case 'departments':
            endpoint = `/api/hierarchy/departments/${selectedItem.id}`
            break
          case 'programs':
            endpoint = `/api/hierarchy/programs/${selectedItem.id}`
            break
        }
      } else {
        switch (viewMode) {
          case 'faculties':
            endpoint = '/api/hierarchy/faculties'
            break
          case 'departments':
            endpoint = '/api/hierarchy/departments'
            break
          case 'programs':
            endpoint = '/api/hierarchy/programs'
            break
        }
      }

      const response = await fetch(`${getBackendUrl()}${endpoint}`, {
        method,
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(formData),
      })

      if (!response.ok) {
        const errorData = await response.json()
        throw new Error(errorData.error || 'Failed to save item')
      }

      const result = await response.json()
      
      if (result.success) {
        setShowCreateModal(false)
        setShowEditModal(false)
        setSelectedItem(null)
        setFormData({})
        fetchData()
        fetchStats()
      } else {
        throw new Error(result.error || 'Failed to save item')
      }
    } catch (err: any) {
      console.error('Error saving item:', err)
      setError(err.message || 'Failed to save item')
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleDelete = async (item: Faculty | Department | Program) => {
    if (!confirm(`Are you sure you want to delete this ${viewMode.slice(0, -1)}?`)) {
      return
    }

    try {
      const token = localStorage.getItem('token')
      if (!token) {
        throw new Error('No authentication token found')
      }

      let endpoint = ''
      switch (viewMode) {
        case 'faculties':
          endpoint = `/api/hierarchy/faculties/${item.id}`
          break
        case 'departments':
          endpoint = `/api/hierarchy/departments/${item.id}`
          break
        case 'programs':
          endpoint = `/api/hierarchy/programs/${item.id}`
          break
      }

      const response = await fetch(`${getBackendUrl()}${endpoint}`, {
        method: 'DELETE',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
      })

      if (!response.ok) {
        const errorData = await response.json()
        throw new Error(errorData.error || 'Failed to delete item')
      }

      const result = await response.json()
      
      if (result.success) {
        fetchData()
        fetchStats()
      } else {
        throw new Error(result.error || 'Failed to delete item')
      }
    } catch (err: any) {
      console.error('Error deleting item:', err)
      setError(err.message || 'Failed to delete item')
    }
  }

  const resetFilters = () => {
    setSearchQuery('')
    setSelectedFacultyType('')
    setSelectedProgramType('')
    setStatusFilter('all')
    setSelectedFacultyFilter('')
    setSelectedDepartmentFilter('')
    setCurrentPage(1)
  }

  const getDisplayName = (person?: { employeeDetails?: { displayName?: string; firstName: string; lastName?: string } }) => {
    if (!person?.employeeDetails) return 'N/A'
    return person.employeeDetails.displayName || 
           `${person.employeeDetails.firstName} ${person.employeeDetails.lastName || ''}`.trim()
  }

  // Filter functions for searchable dropdowns
  const filterHeads = (searchTerm: string) => {
    if (!searchTerm) return potentialHeads
    const lowerSearch = searchTerm.toLowerCase()
    return potentialHeads.filter(head => {
      const displayName = getDisplayName(head).toLowerCase()
      const email = (head.email || '').toLowerCase()
      return displayName.includes(lowerSearch) || email.includes(lowerSearch)
    })
  }

  const renderFormFields = () => {
    switch (viewMode) {
      case 'faculties':
        return (
          <>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-semibold text-[#011f4b] mb-2">Faculty Code *</label>
                <input
                  type="text"
                  value={formData.facultyCode || ''}
                  onChange={(e) => setFormData({ ...formData, facultyCode: e.target.value })}
                  className="w-full px-4 py-3 border border-[#b3cde0]/50 rounded-xl focus:ring-2 focus:ring-[#005b96] focus:border-[#005b96] transition-all duration-200"
                  placeholder="e.g., SOE"
                  required
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Faculty Name *</label>
                <input
                  type="text"
                  value={formData.facultyName || ''}
                  onChange={(e) => setFormData({ ...formData, facultyName: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                  placeholder="e.g., School of Engineering"
                  required
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Faculty Type *</label>
                <select
                  value={formData.facultyType || ''}
                  onChange={(e) => setFormData({ ...formData, facultyType: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                  required
                >
                  <option value="">Select Type</option>
                  {facultyTypes.map(type => (
                    <option key={type.value} value={type.value}>{type.label}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Short Name</label>
                <input
                  type="text"
                  value={formData.shortName || ''}
                  onChange={(e) => setFormData({ ...formData, shortName: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                  placeholder="e.g., SOE"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Established Year</label>
                <input
                  type="number"
                  value={formData.establishedYear || ''}
                  onChange={(e) => setFormData({ ...formData, establishedYear: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                  placeholder="e.g., 2020"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Head of Faculty</label>
                <div className="relative">
                  <input
                    type="text"
                    value={headOfFacultySearch}
                    onChange={(e) => setHeadOfFacultySearch(e.target.value)}
                    placeholder="Search for head..."
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                  />
                  <select
                    value={formData.headOfFacultyId || ''}
                    onChange={(e) => {
                      setFormData({ ...formData, headOfFacultyId: e.target.value })
                      const selected = potentialHeads.find(h => h.id === e.target.value)
                      if (selected) setHeadOfFacultySearch(getDisplayName(selected))
                    }}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-blue-500 mt-1"
                    size={Math.min(filterHeads(headOfFacultySearch).length + 1, 5)}
                  >
                    <option value="">Select Head</option>
                    {filterHeads(headOfFacultySearch).map(head => (
                      <option key={head.id} value={head.id}>
                        {getDisplayName(head)} ({head.email})
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Description</label>
              <textarea
                value={formData.description || ''}
                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                rows={3}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                placeholder="Faculty description..."
              />
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Contact Email</label>
                <input
                  type="email"
                  value={formData.contactEmail || ''}
                  onChange={(e) => setFormData({ ...formData, contactEmail: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                  placeholder="faculty@university.edu"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Contact Phone</label>
                <input
                  type="tel"
                  value={formData.contactPhone || ''}
                  onChange={(e) => setFormData({ ...formData, contactPhone: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                  placeholder="+1234567890"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Block Name</label>
                <input
                  type="text"
                  value={formData.officeLocation || ''}
                  onChange={(e) => setFormData({ ...formData, officeLocation: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                  placeholder="Building A, Room 101"
                />
              </div>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Website URL</label>
              <input
                type="url"
                value={formData.websiteUrl || ''}
                onChange={(e) => setFormData({ ...formData, websiteUrl: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                placeholder="https://faculty.university.edu"
              />
            </div>
            {showEditModal && (
              <div className="flex items-center">
                <input
                  type="checkbox"
                  id="isActive"
                  checked={formData.isActive !== false}
                  onChange={(e) => setFormData({ ...formData, isActive: e.target.checked })}
                  className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded"
                />
                <label htmlFor="isActive" className="ml-2 block text-sm text-gray-700">
                  Active
                </label>
              </div>
            )}
          </>
        )
      
      case 'departments':
        return (
          <>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Faculty *</label>
                <select
                  value={formData.facultyId || ''}
                  onChange={(e) => setFormData({ ...formData, facultyId: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                  required
                >
                  <option value="">Select Faculty</option>
                  {faculties.map(faculty => (
                    <option key={faculty.id} value={faculty.id}>{faculty.facultyName}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Department Code *</label>
                <input
                  type="text"
                  value={formData.departmentCode || ''}
                  onChange={(e) => setFormData({ ...formData, departmentCode: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                  placeholder="e.g., CSE"
                  required
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Department Name *</label>
                <input
                  type="text"
                  value={formData.departmentName || ''}
                  onChange={(e) => setFormData({ ...formData, departmentName: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                  placeholder="e.g., Computer Science & Engineering"
                  required
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Short Name</label>
                <input
                  type="text"
                  value={formData.shortName || ''}
                  onChange={(e) => setFormData({ ...formData, shortName: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                  placeholder="e.g., CSE"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Established Year</label>
                <input
                  type="number"
                  value={formData.establishedYear || ''}
                  onChange={(e) => setFormData({ ...formData, establishedYear: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                  placeholder="e.g., 2020"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Head of Department</label>
                <div className="relative">
                  <input
                    type="text"
                    value={headOfDepartmentSearch}
                    onChange={(e) => setHeadOfDepartmentSearch(e.target.value)}
                    placeholder="Search for head..."
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                  />
                  <select
                    value={formData.headOfDepartmentId || ''}
                    onChange={(e) => {
                      setFormData({ ...formData, headOfDepartmentId: e.target.value })
                      const selected = potentialHeads.find(h => h.id === e.target.value)
                      if (selected) setHeadOfDepartmentSearch(getDisplayName(selected))
                    }}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-blue-500 mt-1"
                    size={Math.min(filterHeads(headOfDepartmentSearch).length + 1, 5)}
                  >
                    <option value="">Select Head</option>
                    {filterHeads(headOfDepartmentSearch).map(head => (
                      <option key={head.id} value={head.id}>
                        {getDisplayName(head)} ({head.email})
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Description</label>
              <textarea
                value={formData.description || ''}
                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                rows={3}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                placeholder="Department description..."
              />
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Contact Email</label>
                <input
                  type="email"
                  value={formData.contactEmail || ''}
                  onChange={(e) => setFormData({ ...formData, contactEmail: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                  placeholder="dept@university.edu"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Contact Phone</label>
                <input
                  type="tel"
                  value={formData.contactPhone || ''}
                  onChange={(e) => setFormData({ ...formData, contactPhone: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                  placeholder="+1234567890"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Block Name</label>
                <input
                  type="text"
                  value={formData.officeLocation || ''}
                  onChange={(e) => setFormData({ ...formData, officeLocation: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                  placeholder="Building A, Floor 2"
                />
              </div>
            </div>
            {showEditModal && (
              <div className="flex items-center">
                <input
                  type="checkbox"
                  id="isActive"
                  checked={formData.isActive !== false}
                  onChange={(e) => setFormData({ ...formData, isActive: e.target.checked })}
                  className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded"
                />
                <label htmlFor="isActive" className="ml-2 block text-sm text-gray-700">
                  Active
                </label>
              </div>
            )}
          </>
        )
      
      case 'programs':
        return (
          <>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Department *</label>
                <select
                  value={formData.departmentId || ''}
                  onChange={(e) => setFormData({ ...formData, departmentId: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                  required
                >
                  <option value="">Select Department</option>
                  {departments.map(dept => (
                    <option key={dept.id} value={dept.id}>{dept.departmentName}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Program Code *</label>
                <input
                  type="text"
                  value={formData.programCode || ''}
                  onChange={(e) => setFormData({ ...formData, programCode: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                  placeholder="e.g., BSC-CS"
                  required
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Program Name *</label>
                <input
                  type="text"
                  value={formData.programName || ''}
                  onChange={(e) => setFormData({ ...formData, programName: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                  placeholder="e.g., Bachelor of Science in Computer Science"
                  required
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Program Type *</label>
                <select
                  value={formData.programType || ''}
                  onChange={(e) => setFormData({ ...formData, programType: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                  required
                >
                  <option value="">Select Type</option>
                  {programTypes.map(type => (
                    <option key={type.value} value={type.value}>{type.label}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Short Name</label>
                <input
                  type="text"
                  value={formData.shortName || ''}
                  onChange={(e) => setFormData({ ...formData, shortName: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                  placeholder="e.g., BSC-CS"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Program Coordinator</label>
                <div className="relative">
                  <input
                    type="text"
                    value={programCoordinatorSearch}
                    onChange={(e) => setProgramCoordinatorSearch(e.target.value)}
                    placeholder="Search for coordinator..."
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                  />
                  <select
                    value={formData.programCoordinatorId || ''}
                    onChange={(e) => {
                      setFormData({ ...formData, programCoordinatorId: e.target.value })
                      const selected = potentialHeads.find(h => h.id === e.target.value)
                      if (selected) setProgramCoordinatorSearch(getDisplayName(selected))
                    }}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-blue-500 mt-1"
                    size={Math.min(filterHeads(programCoordinatorSearch).length + 1, 5)}
                  >
                    <option value="">Select Coordinator</option>
                    {filterHeads(programCoordinatorSearch).map(head => (
                      <option key={head.id} value={head.id}>
                        {getDisplayName(head)} ({head.email})
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Description</label>
              <textarea
                value={formData.description || ''}
                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                rows={3}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                placeholder="Program description..."
              />
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Duration (Years)</label>
                <input
                  type="text"
                  value={formData.durationYears === null || formData.durationYears === undefined ? '' : formData.durationYears}
                  onChange={(e) => {
                    const inputValue = e.target.value
                    const years = parseInt(inputValue) || 0
                    const autoSemesters = inputValue === '' ? '' : years * 2
                    setFormData({ 
                      ...formData, 
                      durationYears: inputValue,
                      durationSemesters: autoSemesters
                    })
                  }}
                  placeholder="e.g., 4"
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Duration (Semesters) 
                  <span className="text-xs text-gray-500 ml-1">(auto-calculated, editable)</span>
                </label>
                <input
                  type="text"
                  value={formData.durationSemesters === null || formData.durationSemesters === undefined ? '' : formData.durationSemesters}
                  onChange={(e) => setFormData({ ...formData, durationSemesters: e.target.value })}
                  placeholder="e.g., 8"
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                />
              </div>
            </div>
            {showEditModal && (
              <div className="flex items-center">
                <input
                  type="checkbox"
                  id="isActive"
                  checked={formData.isActive !== false}
                  onChange={(e) => setFormData({ ...formData, isActive: e.target.checked })}
                  className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded"
                />
                <label htmlFor="isActive" className="ml-2 block text-sm text-gray-700">
                  Active
                </label>
              </div>
            )}
          </>
        )
      
      default:
        return null
    }
  }

  const renderViewContent = () => {
    if (!selectedItem) return null
    
    switch (viewMode) {
      case 'faculties':
        const faculty = selectedItem as Faculty
        return (
          <div className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="space-y-4">
                <h3 className="text-lg font-semibold text-gray-900 border-b pb-2">Basic Information</h3>
                <div className="space-y-3">
                  <div>
                    <span className="text-sm font-medium text-gray-500">Faculty Code:</span>
                    <p className="text-gray-900">{faculty.facultyCode}</p>
                  </div>
                  <div>
                    <span className="text-sm font-medium text-gray-500">Faculty Name:</span>
                    <p className="text-gray-900">{faculty.facultyName}</p>
                  </div>
                  <div>
                    <span className="text-sm font-medium text-gray-500">Type:</span>
                    <span className="inline-flex px-2 py-1 text-xs font-medium bg-blue-100 text-blue-800 rounded-full ml-2">
                      {faculty.facultyType}
                    </span>
                  </div>
                  <div>
                    <span className="text-sm font-medium text-gray-500">Short Name:</span>
                    <p className="text-gray-900">{faculty.shortName || 'N/A'}</p>
                  </div>
                  <div>
                    <span className="text-sm font-medium text-gray-500">Established:</span>
                    <p className="text-gray-900">{faculty.establishedYear || 'N/A'}</p>
                  </div>
                  <div>
                    <span className="text-sm font-medium text-gray-500">Status:</span>
                    <span className={`inline-flex px-2 py-1 text-xs font-medium rounded-full ml-2 ${
                      faculty.isActive ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'
                    }`}>
                      {faculty.isActive ? 'Active' : 'Inactive'}
                    </span>
                  </div>
                </div>
              </div>
              
              <div className="space-y-4">
                <h3 className="text-lg font-semibold text-gray-900 border-b pb-2">Contact & Administration</h3>
                <div className="space-y-3">
                  <div>
                    <span className="text-sm font-medium text-gray-500">Head of Faculty:</span>
                    <p className="text-gray-900">{getDisplayName(faculty.headOfFaculty)}</p>
                  </div>
                  <div>
                    <span className="text-sm font-medium text-gray-500">Contact Email:</span>
                    <p className="text-gray-900">{faculty.contactEmail || 'N/A'}</p>
                  </div>
                  <div>
                    <span className="text-sm font-medium text-gray-500">Contact Phone:</span>
                    <p className="text-gray-900">{faculty.contactPhone || 'N/A'}</p>
                  </div>
                  <div>
                    <span className="text-sm font-medium text-gray-500">Block Name:</span>
                    <p className="text-gray-900">{faculty.officeLocation || 'N/A'}</p>
                  </div>
                  <div>
                    <span className="text-sm font-medium text-gray-500">Website:</span>
                    {faculty.websiteUrl ? (
                      <a href={faculty.websiteUrl} target="_blank" rel="noopener noreferrer" className="text-blue-600 hover:text-blue-800">
                        {faculty.websiteUrl}
                      </a>
                    ) : (
                      <p className="text-gray-900">N/A</p>
                    )}
                  </div>
                </div>
              </div>
            </div>
            
            {faculty.description && (
              <div>
                <h3 className="text-lg font-semibold text-gray-900 border-b pb-2 mb-3">Description</h3>
                <p className="text-gray-700">{faculty.description}</p>
              </div>
            )}
            
            <div>
              <h3 className="text-lg font-semibold text-gray-900 border-b pb-2 mb-3">Departments ({faculty._count.departments})</h3>
              {faculty.departments.length > 0 ? (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {faculty.departments.map((dept) => (
                    <div key={dept.id} className="p-3 bg-gray-50 rounded-lg">
                      <div className="flex justify-between items-center">
                        <span className="font-medium text-gray-900">{dept.departmentName}</span>
                        <span className={`px-2 py-1 text-xs rounded-full ${
                          dept.isActive ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'
                        }`}>
                          {dept.isActive ? 'Active' : 'Inactive'}
                        </span>
                      </div>
                      <p className="text-sm text-gray-600">{dept._count.programs} programs</p>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-gray-500">No departments found</p>
              )}
            </div>
          </div>
        )
      
      case 'departments':
        const department = selectedItem as Department
        return (
          <div className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="space-y-4">
                <h3 className="text-lg font-semibold text-gray-900 border-b pb-2">Basic Information</h3>
                <div className="space-y-3">
                  <div>
                    <span className="text-sm font-medium text-gray-500">Department Code:</span>
                    <p className="text-gray-900">{department.departmentCode}</p>
                  </div>
                  <div>
                    <span className="text-sm font-medium text-gray-500">Department Name:</span>
                    <p className="text-gray-900">{department.departmentName}</p>
                  </div>
                  <div>
                    <span className="text-sm font-medium text-gray-500">Faculty:</span>
                    <p className="text-gray-900">{department.faculty.facultyName}</p>
                  </div>
                  <div>
                    <span className="text-sm font-medium text-gray-500">Short Name:</span>
                    <p className="text-gray-900">{department.shortName || 'N/A'}</p>
                  </div>
                  <div>
                    <span className="text-sm font-medium text-gray-500">Established:</span>
                    <p className="text-gray-900">{department.establishedYear || 'N/A'}</p>
                  </div>
                  <div>
                    <span className="text-sm font-medium text-gray-500">Status:</span>
                    <span className={`inline-flex px-2 py-1 text-xs font-medium rounded-full ml-2 ${
                      department.isActive ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'
                    }`}>
                      {department.isActive ? 'Active' : 'Inactive'}
                    </span>
                  </div>
                </div>
              </div>
              
              <div className="space-y-4">
                <h3 className="text-lg font-semibold text-gray-900 border-b pb-2">Contact & Administration</h3>
                <div className="space-y-3">
                  <div>
                    <span className="text-sm font-medium text-gray-500">Head of Department:</span>
                    <p className="text-gray-900">{getDisplayName(department.headOfDepartment)}</p>
                  </div>
                  <div>
                    <span className="text-sm font-medium text-gray-500">Contact Email:</span>
                    <p className="text-gray-900">{department.contactEmail || 'N/A'}</p>
                  </div>
                  <div>
                    <span className="text-sm font-medium text-gray-500">Contact Phone:</span>
                    <p className="text-gray-900">{department.contactPhone || 'N/A'}</p>
                  </div>
                  <div>
                    <span className="text-sm font-medium text-gray-500">Block Name:</span>
                    <p className="text-gray-900">{department.officeLocation || 'N/A'}</p>
                  </div>
                  <div>
                    <span className="text-sm font-medium text-gray-500">Statistics:</span>
                    <p className="text-gray-900">{department._count.programs} programs, {department._count.employees} employees</p>
                  </div>
                </div>
              </div>
            </div>
            
            {department.description && (
              <div>
                <h3 className="text-lg font-semibold text-gray-900 border-b pb-2 mb-3">Description</h3>
                <p className="text-gray-700">{department.description}</p>
              </div>
            )}
          </div>
        )
      
      case 'programs':
        const program = selectedItem as Program
        return (
          <div className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="space-y-4">
                <h3 className="text-lg font-semibold text-gray-900 border-b pb-2">Basic Information</h3>
                <div className="space-y-3">
                  <div>
                    <span className="text-sm font-medium text-gray-500">Program Code:</span>
                    <p className="text-gray-900">{program.programCode}</p>
                  </div>
                  <div>
                    <span className="text-sm font-medium text-gray-500">Program Name:</span>
                    <p className="text-gray-900">{program.programName}</p>
                  </div>
                  <div>
                    <span className="text-sm font-medium text-gray-500">Type:</span>
                    <span className="inline-flex px-2 py-1 text-xs font-medium bg-purple-100 text-purple-800 rounded-full ml-2">
                      {program.programType}
                    </span>
                  </div>
                  <div>
                    <span className="text-sm font-medium text-gray-500">Department:</span>
                    <p className="text-gray-900">{program.department.departmentName}</p>
                  </div>
                  <div>
                    <span className="text-sm font-medium text-gray-500">Faculty:</span>
                    <p className="text-gray-900">{program.department.faculty.facultyName}</p>
                  </div>
                  <div>
                    <span className="text-sm font-medium text-gray-500">Short Name:</span>
                    <p className="text-gray-900">{program.shortName || 'N/A'}</p>
                  </div>
                  <div>
                    <span className="text-sm font-medium text-gray-500">Status:</span>
                    <span className={`inline-flex px-2 py-1 text-xs font-medium rounded-full ml-2 ${
                      program.isActive ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'
                    }`}>
                      {program.isActive ? 'Active' : 'Inactive'}
                    </span>
                  </div>
                </div>
              </div>
              
              <div className="space-y-4">
                <h3 className="text-lg font-semibold text-gray-900 border-b pb-2">Program Details</h3>
                <div className="space-y-3">
                  <div>
                    <span className="text-sm font-medium text-gray-500">Program Coordinator:</span>
                    <p className="text-gray-900">{getDisplayName(program.programCoordinator)}</p>
                  </div>
                  <div>
                    <span className="text-sm font-medium text-gray-500">Duration:</span>
                    <p className="text-gray-900">{program.durationYears} years ({program.durationSemesters} semesters)</p>
                  </div>
                  <div>
                    <span className="text-sm font-medium text-gray-500">Current Enrollment:</span>
                    <p className="text-gray-900">{program.currentEnrollment}</p>
                  </div>
                  <div>
                    <span className="text-sm font-medium text-gray-500">Sections:</span>
                    <p className="text-gray-900">{program._count.sections}</p>
                  </div>
                </div>
              </div>
            </div>
            
            {program.description && (
              <div>
                <h3 className="text-lg font-semibold text-gray-900 border-b pb-2 mb-3">Description</h3>
                <p className="text-gray-700">{program.description}</p>
              </div>
            )}
          </div>
        )
      
      default:
        return null
    }
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-[#b3cde0]/20 via-[#f8fafc] to-[#e2e8f0] space-y-8">
      {/* Header */}
      <div className="bg-gradient-to-r from-[#011f4b] to-[#005b96] rounded-2xl p-8 text-white shadow-2xl mt-6">
        <div className="flex justify-between items-center">
          <div>
            
            <h1 className="text-3xl font-bold mb-2">Academic Hierarchy Management</h1>
            <p className="text-[#b3cde0] text-lg">Manage faculties, departments, and programs efficiently</p>
          </div>
          <div className="hidden md:block">
            <button
              onClick={handleCreate}
              className="bg-white/20 hover:bg-white/30 text-white px-6 py-3 rounded-xl flex items-center gap-3 transition-all duration-300 border border-white/30 backdrop-blur-sm shadow-lg hover:shadow-xl transform hover:scale-105"
            >
              <Plus className="w-5 h-5" />
              Add 
              {/* Add {viewMode.slice(0, -1).replace(/^\w/, c => c.toUpperCase())} */}

            </button>
          </div>
        </div>
      </div>

      {/* Stats Cards */}
      {stats && (
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
          <div className="bg-white/80 backdrop-blur-sm rounded-2xl p-6 shadow-xl border border-[#b3cde0]/30 hover:shadow-2xl transition-all duration-300 hover:scale-105">
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 bg-gradient-to-r from-[#011f4b] to-[#005b96] rounded-xl flex items-center justify-center">
                <School className="w-6 h-6 text-white" />
              </div>
              <div>
                <p className="text-sm font-semibold text-[#03396c]">Faculties</p>
                <p className="text-2xl font-bold text-[#011f4b]">{stats?.faculties?.active || 0}<span className="text-[#6497b1] text-lg">/{stats?.faculties?.total || 0}</span></p>
              </div>
            </div>
          </div>
          
          <div className="bg-white/80 backdrop-blur-sm rounded-2xl p-6 shadow-xl border border-[#b3cde0]/30 hover:shadow-2xl transition-all duration-300 hover:scale-105">
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 bg-gradient-to-r from-[#005b96] to-[#6497b1] rounded-xl flex items-center justify-center">
                <Building2 className="w-6 h-6 text-white" />
              </div>
              <div>
                <p className="text-sm font-semibold text-[#03396c]">Departments</p>
                <p className="text-2xl font-bold text-[#011f4b]">{stats?.departments?.active || 0}<span className="text-[#6497b1] text-lg">/{stats?.departments?.total || 0}</span></p>
              </div>
            </div>
          </div>
          
          <div className="bg-white/80 backdrop-blur-sm rounded-2xl p-6 shadow-xl border border-[#b3cde0]/30 hover:shadow-2xl transition-all duration-300 hover:scale-105">
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 bg-gradient-to-r from-[#6497b1] to-[#b3cde0] rounded-xl flex items-center justify-center">
                <GraduationCap className="w-6 h-6 text-[#011f4b]" />
              </div>
              <div>
                <p className="text-sm font-semibold text-[#03396c]">Programs</p>
                <p className="text-2xl font-bold text-[#011f4b]">{stats?.programs?.active || 0}<span className="text-[#6497b1] text-lg">/{stats?.programs?.total || 0}</span></p>
              </div>
            </div>
          </div>
          
          
          
          <div className="bg-white/80 backdrop-blur-sm rounded-2xl p-6 shadow-xl border border-[#b3cde0]/30 hover:shadow-2xl transition-all duration-300 hover:scale-105">
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 bg-gradient-to-r from-[#03396c] to-[#005b96] rounded-xl flex items-center justify-center">
                <Users className="w-6 h-6 text-white" />
              </div>
              <div>
                <p className="text-sm font-semibold text-[#03396c]">Students</p>
                <p className="text-2xl font-bold text-[#011f4b]">{stats?.students?.total || 0}</p>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* View Mode Tabs */}
      <div className="bg-white/80 backdrop-blur-sm rounded-2xl shadow-xl border border-[#b3cde0]/30 p-2">
        <div className="flex space-x-2">
          {[
            { key: 'faculties', label: 'Faculties', icon: School },
            { key: 'departments', label: 'Departments', icon: Building2 },
            { key: 'programs', label: 'Programs', icon: GraduationCap }
          ].map(({ key, label, icon: Icon }) => (
            <button
              key={key}
              onClick={() => {
                setViewMode(key as ViewMode)
                setCurrentPage(1)
                resetFilters()
              }}
              className={`flex items-center gap-3 px-6 py-3 rounded-xl font-semibold text-sm transition-all duration-200 ${viewMode === key
                  ? 'bg-gradient-to-r from-[#011f4b] to-[#005b96] text-white shadow-lg transform scale-105'
                  : 'text-[#03396c] hover:bg-[#b3cde0]/20 hover:text-[#011f4b]'
              }`}
            >
              <Icon className="w-5 h-5" />
              {label}
            </button>
          ))}
        </div>
      </div>

      {/* Search and Filters */}
      <div className="bg-white/80 backdrop-blur-sm rounded-2xl shadow-xl border border-[#b3cde0]/30 p-6">
        <div className="flex items-center mb-4">
          <Filter className="w-5 h-5 text-[#005b96] mr-2" />
          <h3 className="text-lg font-semibold text-[#011f4b]">Search & Filters</h3>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          {/* Search */}
          <div className="relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-[#6497b1] w-5 h-5" />
            <input
              type="text"
              placeholder={`Search ${viewMode}...`}
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-10 pr-4 py-3 w-full border border-[#b3cde0]/50 rounded-xl focus:ring-2 focus:ring-[#005b96] focus:border-[#005b96] transition-all duration-200 bg-white/50"
            />
          </div>

          {viewMode === 'faculties' && (
            <select
              value={selectedFacultyType}
              onChange={(e) => setSelectedFacultyType(e.target.value)}
              className="px-4 py-3 border border-[#b3cde0]/50 rounded-xl focus:ring-2 focus:ring-[#005b96] focus:border-[#005b96] transition-all duration-200 bg-white/50"
            >
              <option value="">All Faculty Types</option>
              {facultyTypes.map(type => (
                <option key={type.value} value={type.value}>{type.label}</option>
              ))}
            </select>
          )}

          {viewMode === 'programs' && (
            <select
              value={selectedProgramType}
              onChange={(e) => setSelectedProgramType(e.target.value)}
              className="px-4 py-3 border border-[#b3cde0]/50 rounded-xl focus:ring-2 focus:ring-[#005b96] focus:border-[#005b96] transition-all duration-200 bg-white/50"
            >
              <option value="">All Program Types</option>
              {programTypes.map(type => (
                <option key={type.value} value={type.value}>{type.label}</option>
              ))}
            </select>
          )}

          {viewMode === 'departments' && (
            <select
              value={selectedFacultyFilter}
              onChange={(e) => setSelectedFacultyFilter(e.target.value)}
              className="px-4 py-3 border border-[#b3cde0]/50 rounded-xl focus:ring-2 focus:ring-[#005b96] focus:border-[#005b96] transition-all duration-200 bg-white/50"
            >
              <option value="">All Faculties</option>
              {faculties.map(faculty => (
                <option key={faculty.id} value={faculty.id}>{faculty.facultyName}</option>
              ))}
            </select>
          )}

          {viewMode === 'programs' && (
            <select
              value={selectedDepartmentFilter}
              onChange={(e) => setSelectedDepartmentFilter(e.target.value)}
              className="px-4 py-3 border border-[#b3cde0]/50 rounded-xl focus:ring-2 focus:ring-[#005b96] focus:border-[#005b96] transition-all duration-200 bg-white/50"
            >
              <option value="">All Departments</option>
              {departments.map(dept => (
                <option key={dept.id} value={dept.id}>{dept.departmentName}</option>
              ))}
            </select>
          )}

          {/* Status Filter */}
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="px-4 py-3 border border-[#b3cde0]/50 rounded-xl focus:ring-2 focus:ring-[#005b96] focus:border-[#005b96] transition-all duration-200 bg-white/50"
          >
            <option value="all">All Status</option>
            <option value="active">Active</option>
            <option value="inactive">Inactive</option>
          </select>

          {/* Reset Filters */}
          <button
            onClick={resetFilters}
            className="px-4 py-3 bg-gradient-to-r from-[#b3cde0] to-[#6497b1] hover:from-[#6497b1] hover:to-[#005b96] text-white rounded-xl font-semibold transition-all duration-300 transform hover:scale-105 shadow-lg"
          >
            Reset Filters
          </button>
        </div>
      </div>

      {/* Content */}
      <div className="bg-white/80 backdrop-blur-sm rounded-2xl shadow-xl border border-[#b3cde0]/30 overflow-hidden">
        {error && (
          <div className="bg-gradient-to-r from-red-50 to-red-100 border border-red-200 text-red-700 px-6 py-4 m-6 rounded-xl shadow-lg">
            <div className="flex items-center">
              <span className="mr-2 text-xl">⚠️</span>
              <span className="font-semibold">{error}</span>
            </div>
          </div>
        )}

        {isLoading ? (
          <div className="flex items-center justify-center py-12">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
          </div>
        ) : (
          <>
            {/* Table */}
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-gradient-to-r from-[#011f4b] to-[#005b96]">
                  <tr>
                    {viewMode === 'faculties' && (
                      <>
                        <th className="px-6 py-4 text-left text-xs font-bold text-white uppercase tracking-wider">Faculty</th>
                        <th className="px-6 py-4 text-left text-xs font-bold text-white uppercase tracking-wider">Type</th>
                        <th className="px-6 py-4 text-left text-xs font-bold text-white uppercase tracking-wider">Head</th>
                        <th className="px-6 py-4 text-left text-xs font-bold text-white uppercase tracking-wider">Departments</th>
                        <th className="px-6 py-4 text-left text-xs font-bold text-white uppercase tracking-wider">Status</th>
                        <th className="px-6 py-4 text-left text-xs font-bold text-white uppercase tracking-wider">Actions</th>
                      </>
                    )}
                    
                    {viewMode === 'departments' && (
                      <>
                        <th className="px-6 py-4 text-left text-xs font-bold text-white uppercase tracking-wider">Department</th>
                        <th className="px-6 py-4 text-left text-xs font-bold text-white uppercase tracking-wider">Faculty</th>
                        <th className="px-6 py-4 text-left text-xs font-bold text-white uppercase tracking-wider">Head</th>
                        <th className="px-6 py-4 text-left text-xs font-bold text-white uppercase tracking-wider">Programs</th>
                        <th className="px-6 py-4 text-left text-xs font-bold text-white uppercase tracking-wider">Status</th>
                        <th className="px-6 py-4 text-left text-xs font-bold text-white uppercase tracking-wider">Actions</th>
                      </>
                    )}
                    
                    {viewMode === 'programs' && (
                      <>
                        <th className="px-6 py-4 text-left text-xs font-bold text-white uppercase tracking-wider">Program</th>
                        <th className="px-6 py-4 text-left text-xs font-bold text-white uppercase tracking-wider">Department</th>
                        <th className="px-6 py-4 text-left text-xs font-bold text-white uppercase tracking-wider">Type</th>
                        <th className="px-6 py-4 text-left text-xs font-bold text-white uppercase tracking-wider">Coordinator</th>
                        <th className="px-6 py-4 text-left text-xs font-bold text-white uppercase tracking-wider">Status</th>
                        <th className="px-6 py-4 text-left text-xs font-bold text-white uppercase tracking-wider">Actions</th>
                      </>
                    )}
                  </tr>
                </thead>
                <tbody className="bg-white/50 divide-y divide-[#b3cde0]/30">
                  {viewMode === 'faculties' && faculties.map((faculty) => (
                    <tr key={faculty.id} className="hover:bg-[#b3cde0]/10 transition-colors duration-200">
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div>
                          <div className="text-sm font-medium text-gray-900">{faculty.facultyName}</div>
                          <div className="text-sm text-gray-500">{faculty.facultyCode}</div>
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <span className="px-2 py-1 text-xs font-medium bg-blue-100 text-blue-800 rounded-full">
                          {faculty.facultyType}
                        </span>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                        {getDisplayName(faculty.headOfFaculty)}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                        {faculty._count.departments}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <span className={`px-2 py-1 text-xs font-medium rounded-full ${
                          faculty.isActive 
                            ? 'bg-green-100 text-green-800' 
                            : 'bg-red-100 text-red-800'
                        }`}>
                          {faculty.isActive ? 'Active' : 'Inactive'}
                        </span>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                        <div className="flex space-x-2">
                          <button
                            onClick={() => handleView(faculty)}
                            className="bg-blue-100 hover:bg-blue-200 text-blue-700 p-2 rounded-lg transition-colors"
                          >
                            <Eye className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => handleEdit(faculty)}
                            className="bg-yellow-100 hover:bg-yellow-200 text-yellow-700 p-2 rounded-lg transition-colors"
                          >
                            <Edit className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => handleDelete(faculty)}
                            className="bg-red-100 hover:bg-red-200 text-red-700 p-2 rounded-lg transition-colors"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}

                  {viewMode === 'departments' && departments.map((department) => (
                    <tr key={department.id} className="hover:bg-gray-50">
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div>
                          <div className="text-sm font-medium text-gray-900">{department.departmentName}</div>
                          <div className="text-sm text-gray-500">{department.departmentCode}</div>
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="text-sm text-gray-900">{department.faculty.facultyName}</div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                        {getDisplayName(department.headOfDepartment)}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                        {department._count.programs}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <span className={`px-2 py-1 text-xs font-medium rounded-full ${
                          department.isActive 
                            ? 'bg-green-100 text-green-800' 
                            : 'bg-red-100 text-red-800'
                        }`}>
                          {department.isActive ? 'Active' : 'Inactive'}
                        </span>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                        <div className="flex space-x-2">
                          <button
                            onClick={() => handleView(department)}
                            className="text-blue-600 hover:text-blue-900"
                          >
                            <Eye className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => handleEdit(department)}
                            className="text-yellow-600 hover:text-yellow-900"
                          >
                            <Edit className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => handleDelete(department)}
                            className="text-red-600 hover:text-red-900"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}

                  {viewMode === 'programs' && programs.map((program) => (
                    <tr key={program.id} className="hover:bg-[#b3cde0]/10 transition-colors duration-200">
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div>
                          <div className="text-sm font-medium text-gray-900">{program.programName}</div>
                          <div className="text-sm text-gray-500">{program.programCode}</div>
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="text-sm text-gray-900">{program.department.departmentName}</div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <span className="px-3 py-1 text-xs font-semibold bg-purple-100 text-purple-800 rounded-full">
                          {program.programType}
                        </span>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                        {getDisplayName(program.programCoordinator)}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <span className={`px-3 py-1 text-xs font-semibold rounded-full ${
                          program.isActive 
                            ? 'bg-green-100 text-green-800' 
                            : 'bg-red-100 text-red-800'
                        }`}>
                          {program.isActive ? 'Active' : 'Inactive'}
                        </span>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                        <div className="flex space-x-2">
                          <button
                            onClick={() => handleView(program)}
                            className="bg-blue-100 hover:bg-blue-200 text-blue-700 p-2 rounded-lg transition-colors"
                          >
                            <Eye className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => handleEdit(program)}
                            className="bg-yellow-100 hover:bg-yellow-200 text-yellow-700 p-2 rounded-lg transition-colors"
                          >
                            <Edit className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => handleDelete(program)}
                            className="bg-red-100 hover:bg-red-200 text-red-700 p-2 rounded-lg transition-colors"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Pagination */}
            {totalPages > 1 && (
              <div className="px-6 py-4 flex items-center justify-between border-t border-[#b3cde0]/30 bg-gradient-to-r from-[#b3cde0]/10 to-[#6497b1]/10">
                <div className="text-sm font-semibold text-[#011f4b]">
                  Showing page {currentPage} of {totalPages} ({totalCount} total items)
                </div>
                <div className="flex space-x-3">
                  <button
                    onClick={() => setCurrentPage(prev => Math.max(prev - 1, 1))}
                    disabled={currentPage === 1}
                    className="px-4 py-2 bg-white/80 border border-[#b3cde0]/50 rounded-xl text-sm font-medium text-[#011f4b] disabled:opacity-50 disabled:cursor-not-allowed hover:bg-[#b3cde0]/20 transition-all duration-200"
                  >
                    Previous
                  </button>
                  <button
                    onClick={() => setCurrentPage(prev => Math.min(prev + 1, totalPages))}
                    disabled={currentPage === totalPages}
                    className="px-4 py-2 bg-white/80 border border-[#b3cde0]/50 rounded-xl text-sm font-medium text-[#011f4b] disabled:opacity-50 disabled:cursor-not-allowed hover:bg-[#b3cde0]/20 transition-all duration-200"
                  >
                    Next
                  </button>
                </div>
              </div>
            )}
          </>
        )}
      </div>

      {/* Create Modal */}
      {showCreateModal && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 z-50">
          <div className="bg-white/95 backdrop-blur-sm rounded-2xl w-full max-w-2xl max-h-[90vh] overflow-y-auto shadow-2xl border border-[#b3cde0]/30">
            <div className="sticky top-0 bg-gradient-to-r from-[#011f4b] to-[#005b96] rounded-t-2xl px-6 py-4">
              <div className="flex justify-between items-center">
                <h2 className="text-xl font-bold text-white flex items-center">
                  <Plus className="w-6 h-6 mr-3" />
                  Add {viewMode.slice(0, -1).replace(/^\w/, c => c.toUpperCase())}
                </h2>
                <button
                  onClick={() => {
                    setShowCreateModal(false)
                    setFormData({})
                    setError('')
                  }}
                  className="text-white/80 hover:text-white transition-colors"
                >
                  <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </button>
              </div>
            </div>
            
            <form onSubmit={handleSubmit} className="p-6 space-y-4">
              {error && (
                <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-md">
                  {error}
                </div>
              )}
              
              {renderFormFields()}
              
              <div className="flex justify-end space-x-4 pt-6">
                <button
                  type="button"
                  onClick={() => {
                    setShowCreateModal(false)
                    setFormData({})
                    setError('')
                  }}
                  className="px-6 py-3 text-[#03396c] bg-[#b3cde0]/30 hover:bg-[#b3cde0]/50 rounded-xl font-semibold transition-all duration-200 border border-[#b3cde0]/50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="px-6 py-3 bg-gradient-to-r from-[#005b96] to-[#6497b1] hover:from-[#6497b1] hover:to-[#b3cde0] disabled:from-gray-400 disabled:to-gray-500 text-white rounded-xl font-semibold transition-all duration-200 shadow-lg hover:shadow-xl transform hover:scale-105 disabled:transform-none"
                >
                  {isSubmitting ? 'Creating...' : 'Create'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
      
      {/* Edit Modal */}
      {showEditModal && selectedItem && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-lg w-full max-w-2xl max-h-[90vh] overflow-y-auto">
            <div className="sticky top-0 bg-white border-b px-6 py-4">
              <div className="flex justify-between items-center">
                <h2 className="text-xl font-semibold text-gray-900">
                  Edit {viewMode.slice(0, -1).replace(/^\w/, c => c.toUpperCase())}
                </h2>
                <button
                  onClick={() => {
                    setShowEditModal(false)
                    setSelectedItem(null)
                    setFormData({})
                    setError('')
                  }}
                  className="text-gray-400 hover:text-gray-600"
                >
                  <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </button>
              </div>
            </div>
            
            <form onSubmit={handleSubmit} className="p-6 space-y-4">
              {error && (
                <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-md">
                  {error}
                </div>
              )}
              
              {renderFormFields()}
              
              <div className="flex justify-end space-x-3 pt-4">
                <button
                  type="button"
                  onClick={() => {
                    setShowEditModal(false)
                    setSelectedItem(null)
                    setFormData({})
                    setError('')
                  }}
                  className="px-4 py-2 border border-gray-300 rounded-md text-sm font-medium text-gray-700 bg-white hover:bg-gray-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="px-4 py-2 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {isSubmitting ? 'Updating...' : 'Update'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
      
      {/* View Modal */}
      {showViewModal && selectedItem && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-lg w-full max-w-3xl max-h-[90vh] overflow-y-auto">
            <div className="sticky top-0 bg-white border-b px-6 py-4">
              <div className="flex justify-between items-center">
                <h2 className="text-xl font-semibold text-gray-900">
                  View {viewMode.slice(0, -1).replace(/^\w/, c => c.toUpperCase())}
                </h2>
                <button
                  onClick={() => {
                    setShowViewModal(false)
                    setSelectedItem(null)
                  }}
                  className="text-gray-400 hover:text-gray-600"
                >
                  <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </button>
              </div>
            </div>
            
            <div className="p-6">
              {renderViewContent()}
            </div>
          </div>
        </div>
      )}
    </div>
  )
}