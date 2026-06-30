'use client'

import { useState, useEffect } from 'react'
import { getBackendUrl } from '@/lib/config'
import { ArrowLeft, Download, Upload, FileSpreadsheet, AlertCircle, CheckCircle, ChevronLeft, ChevronRight } from 'lucide-react'
import * as XLSX from 'xlsx'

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

interface BulkUploadProps {
  onCancel: () => void
  onSuccess: (count: number) => void
  faculties: Faculty[]
  departments: Department[]
  programs: Program[]
}

interface StudentRow {
  firstName: string
  middleName?: string
  lastName?: string
  registrationNo: string
  phone: string
  email: string
  address: string
  bloodGroup: string
  facultyCode: string
  departmentCode: string
  programCode: string
  batchStartDate?: string
  expiryDate?: string
  // Resolved IDs
  facultyId?: string
  departmentId?: string
  programId?: string
  // Validation
  errors?: string[]
  isValid?: boolean
}

export function BulkUpload({ onCancel, onSuccess, faculties, departments, programs }: BulkUploadProps) {
  const [file, setFile] = useState<File | null>(null)
  const [students, setStudents] = useState<StudentRow[]>([])
  const [isProcessing, setIsProcessing] = useState(false)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [currentPage, setCurrentPage] = useState(1)
  const [allDepartments, setAllDepartments] = useState<Department[]>([])
  const [allPrograms, setAllPrograms] = useState<Program[]>([])
  const recordsPerPage = 10

  // Load all departments and programs on mount
  useEffect(() => {
    const loadHierarchyData = async () => {
      const token = localStorage.getItem('token')
      if (!token) return

      try {
        // Load all departments (no faculty filter)
        const deptResponse = await fetch(`${getBackendUrl()}/api/hierarchy/departments/simple?limit=500&isActive=true`, {
          headers: {
            'Authorization': `Bearer ${token}`,
            'Content-Type': 'application/json',
          },
        })
        if (deptResponse.ok) {
          const deptResult = await deptResponse.json()
          if (deptResult.success) {
            setAllDepartments(deptResult.data.departments)
          }
        }

        // Load all programs (no department filter)
        const progResponse = await fetch(`${getBackendUrl()}/api/hierarchy/programs?limit=500&isActive=true`, {
          headers: {
            'Authorization': `Bearer ${token}`,
            'Content-Type': 'application/json',
          },
        })
        if (progResponse.ok) {
          const progResult = await progResponse.json()
          if (progResult.success) {
            setAllPrograms(progResult.data.programs)
          }
        }
      } catch (err) {
        console.error('Error loading hierarchy data:', err)
      }
    }

    loadHierarchyData()
  }, [])

  // Calculate pagination
  const totalPages = Math.ceil(students.length / recordsPerPage)
  const startIndex = (currentPage - 1) * recordsPerPage
  const endIndex = startIndex + recordsPerPage
  const currentStudents = students.slice(startIndex, endIndex)

  const downloadTemplate = () => {
    // Create template data with examples
    const templateData = [
      {
        'First Name': 'John',
        'Middle Name': 'Kumar',
        'Last Name': 'Sharma',
        'Registration No': '2024001234',
        'Phone': '9876543210',
        'Email': 'john.sharma@gmail.com',
        'Address': '123 Main Street, City - 123456',
        'Blood Group': 'A+',
        'Faculty/School Code': 'ENG',
        'Department Code': 'CSE',
        'Program Code': 'BTECH',
        'Batch Start Date (DD/MM/YYYY)': '31/08/2026'
      },
      {
        'First Name': 'Priya',
        'Middle Name': '',
        'Last Name': 'Patel',
        'Registration No': '2024001235',
        'Phone': '9876543211',
        'Email': 'priya.patel@gmail.com',
        'Address': '456 Park Avenue, City - 654321',
        'Blood Group': 'B+',
        'Faculty/School Code': 'SCI',
        'Department Code': 'PHY',
        'Program Code': 'BSC',
        'Batch Start Date (DD/MM/YYYY)': '15/09/2026'
      }
    ]

    // Create information sheet
    const infoData = [
      { 'Field': 'First Name', 'Type': 'Required', 'Description': 'Student first name', 'Example': 'John' },
      { 'Field': 'Middle Name', 'Type': 'Optional', 'Description': 'Student middle name', 'Example': 'Kumar' },
      { 'Field': 'Last Name', 'Type': 'Optional', 'Description': 'Student last name', 'Example': 'Sharma' },
      { 'Field': 'Registration No', 'Type': 'Required', 'Description': '9-10 digit registration number', 'Example': '2024001234' },
      { 'Field': 'Phone', 'Type': 'Required', 'Description': '10-digit phone number', 'Example': '9876543210' },
      { 'Field': 'Email', 'Type': 'Required', 'Description': 'Gmail address', 'Example': 'student@gmail.com' },
      { 'Field': 'Address', 'Type': 'Required', 'Description': 'Complete address', 'Example': '123 Main St, City' },
      { 'Field': 'Blood Group', 'Type': 'Required', 'Description': 'A+, A-, B+, B-, AB+, AB-, O+, O-', 'Example': 'A+' },
      { 'Field': 'Faculty/School Code', 'Type': 'Required', 'Description': 'Use codes from Faculty Codes sheet', 'Example': 'ENG' },
      { 'Field': 'Department Code', 'Type': 'Required', 'Description': 'Use codes from Department Codes sheet', 'Example': 'CSE' },
      { 'Field': 'Program Code', 'Type': 'Required', 'Description': 'Use codes from Program Codes sheet', 'Example': 'BTECH' },
      { 'Field': 'Batch Start Date (DD/MM/YYYY)', 'Type': 'Required', 'Description': 'Batch start date in DD/MM/YYYY format. Expiry auto-calculated = start year + program duration, same day/month.', 'Example': '31/08/2026' }
    ]

    // Create faculty codes sheet
    const facultyCodesData = faculties.map(f => ({
      'Faculty/School Code': f.facultyCode,
      'Faculty Name': f.facultyName
    }))

    // Create department codes sheet
    const deptCodesData = (allDepartments.length > 0 ? allDepartments : departments).map(d => {
      const faculty = faculties.find(f => f.id === d.facultyId)
      return {
        'Department Code': d.departmentCode,
        'Department Name': d.departmentName,
        'Faculty/School Code': faculty?.facultyCode || 'N/A',
        'Faculty Name': faculty?.facultyName || 'N/A'
      }
    })

    // Create program codes sheet
    const programCodesData = allPrograms.length > 0 ? allPrograms.map(p => {
      const deptList = allDepartments.length > 0 ? allDepartments : departments
      const dept = deptList.find(d => d.id === p.departmentId)
      const faculty = faculties.find(f => f.id === dept?.facultyId)
      return {
        'Program Code': p.programCode,
        'Program Name': p.programName,
        'Department Code': dept?.departmentCode || 'N/A',
        'Department Name': dept?.departmentName || 'N/A',
        'Faculty/School Code': faculty?.facultyCode || 'N/A',
        'Program Duration (years)': p.durationYears ?? 'N/A'
      }
    }) : programs.map(p => {
      const dept = departments.find(d => d.id === p.departmentId)
      const faculty = faculties.find(f => f.id === dept?.facultyId)
      return {
        'Program Code': p.programCode,
        'Program Name': p.programName,
        'Department Code': dept?.departmentCode || 'N/A',
        'Department Name': dept?.departmentName || 'N/A',
        'Faculty/School Code': faculty?.facultyCode || 'N/A',
        'Program Duration (years)': p.durationYears ?? 'N/A'
      }
    })

    // Create workbook with multiple sheets
    const wb = XLSX.utils.book_new()
    
    // Add sheets
    const wsTemplate = XLSX.utils.json_to_sheet(templateData)
    const wsInfo = XLSX.utils.json_to_sheet(infoData)
    const wsFaculty = XLSX.utils.json_to_sheet(facultyCodesData)
    const wsDept = XLSX.utils.json_to_sheet(deptCodesData)
    const wsProgram = XLSX.utils.json_to_sheet(programCodesData)

    XLSX.utils.book_append_sheet(wb, wsTemplate, 'Student Data')
    XLSX.utils.book_append_sheet(wb, wsInfo, 'Instructions')
    XLSX.utils.book_append_sheet(wb, wsFaculty, 'Faculty Codes')
    XLSX.utils.book_append_sheet(wb, wsDept, 'Department Codes')
    XLSX.utils.book_append_sheet(wb, wsProgram, 'Program Codes')

    // Generate and download
    XLSX.writeFile(wb, 'Student_Bulk_Upload_Template.xlsx')
  }

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFile = e.target.files?.[0]
    if (!selectedFile) return

    // Validate file type
    const validTypes = [
      'application/vnd.ms-excel',
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      'text/csv'
    ]
    
    if (!validTypes.includes(selectedFile.type) && !selectedFile.name.match(/\.(xlsx|xls|csv)$/i)) {
      setError('Please upload a valid Excel (.xlsx, .xls) or CSV file')
      return
    }

    setFile(selectedFile)
    setError('')
    setSuccess('')
  }

  const checkDatabaseUniqueness = async (registrationNo: string, phone: string, email: string) => {
    try {
      const token = localStorage.getItem('token')
      
      // Check registrationNo
      const regResponse = await fetch(`${getBackendUrl()}/api/students/check-registration?registrationNo=${encodeURIComponent(registrationNo)}`, {
        headers: { 'Authorization': `Bearer ${token}`, 'Content-Type': 'application/json' }
      })
      if (regResponse.ok) {
        const regResult = await regResponse.json()
        if (regResult.exists) return { field: 'Registration No', exists: true }
      }

      // Check phone
      const phoneResponse = await fetch(`${getBackendUrl()}/api/students/check-phone?phone=${encodeURIComponent(phone)}`, {
        headers: { 'Authorization': `Bearer ${token}`, 'Content-Type': 'application/json' }
      })
      if (phoneResponse.ok) {
        const phoneResult = await phoneResponse.json()
        if (phoneResult.exists) return { field: 'Phone', exists: true }
      }

      // Check email
      const emailResponse = await fetch(`${getBackendUrl()}/api/students/check-email?email=${encodeURIComponent(email)}`, {
        headers: { 'Authorization': `Bearer ${token}`, 'Content-Type': 'application/json' }
      })
      if (emailResponse.ok) {
        const emailResult = await emailResponse.json()
        if (emailResult.exists) return { field: 'Email', exists: true }
      }

      return { exists: false }
    } catch (err) {
      console.error('Error checking database uniqueness:', err)
      return { exists: false }
    }
  }

  const checkFileUniqueness = (students: StudentRow[], currentIndex: number): string[] => {
    const errors: string[] = []
    const currentStudent = students[currentIndex]

    // Check for duplicate Reg No in file (before current row)
    for (let i = 0; i < currentIndex; i++) {
      if (students[i].registrationNo === currentStudent.registrationNo) {
        errors.push(`Registration No '${currentStudent.registrationNo}' is duplicated in row ${i + 1}`)
        break
      }
    }

    // Check for duplicate Phone in file (before current row)
    for (let i = 0; i < currentIndex; i++) {
      if (students[i].phone === currentStudent.phone) {
        errors.push(`Phone '${currentStudent.phone}' is duplicated in row ${i + 1}`)
        break
      }
    }

    // Check for duplicate Email in file (before current row)
    for (let i = 0; i < currentIndex; i++) {
      if (students[i].email === currentStudent.email) {
        errors.push(`Email '${currentStudent.email}' is duplicated in row ${i + 1}`)
        break
      }
    }

    return errors
  }

  const processFile = async () => {
    if (!file) {
      setError('Please select a file first')
      return
    }

    setIsProcessing(true)
    setError('')
    setSuccess('')

    try {
      const data = await file.arrayBuffer()
      const workbook = XLSX.read(data, { type: 'array' })
      
      // Get first sheet
      const sheetName = workbook.SheetNames[0]
      const sheet = workbook.Sheets[sheetName]
      
      // Convert to JSON
      const rawData = XLSX.utils.sheet_to_json(sheet, { defval: '' }) as any[]

      if (rawData.length === 0) {
        setError('The file is empty. Please add student data.')
        setIsProcessing(false)
        return
      }

      // Parse and validate each row
      const parsedStudents: StudentRow[] = rawData.map((row, index) => {
        const student: StudentRow = {
          firstName: String(row['First Name'] || '').trim(),
          middleName: String(row['Middle Name'] || '').trim(),
          lastName: String(row['Last Name'] || '').trim(),
          registrationNo: String(row['Registration No'] || '').trim(),
          phone: String(row['Phone'] || '').replace(/\D/g, '').slice(0, 10),
          email: String(row['Email'] || '').trim(),
          address: String(row['Address'] || '').trim(),
          bloodGroup: String(row['Blood Group'] || '').trim(),
          facultyCode: String(row['Faculty/School Code'] || row['Faculty Code'] || '').trim().toUpperCase(),
          departmentCode: String(row['Department Code'] || '').trim().toUpperCase(),
          programCode: String(row['Program Code'] || '').trim().toUpperCase(),
          batchStartDate: String(row['Batch Start Date (DD/MM/YYYY)'] || row['Batch Start Date'] || '').trim(),
          errors: []
        }

        // Validate and resolve codes to IDs
        const errors: string[] = []

        // Required field validation
        if (!student.firstName) errors.push('First Name is required')
        if (!student.registrationNo) errors.push('Registration No is required')
        if (!student.phone) errors.push('Phone is required')
        if (!student.email) errors.push('Email is required')
        if (!student.address) errors.push('Address is required')
        if (!student.bloodGroup) errors.push('Blood Group is required')
        if (!student.facultyCode) errors.push('Faculty/School Code is required')
        if (!student.departmentCode) errors.push('Department Code is required')
        if (!student.programCode) errors.push('Program Code is required')
        if (!student.batchStartDate) errors.push('Batch Start Date is required')

        // Registration number validation
        if (student.registrationNo && (student.registrationNo.length < 9 || student.registrationNo.length > 10)) {
          errors.push('Registration No must be 9-10 digits')
        }

        // Phone validation
        if (student.phone && student.phone.length !== 10) {
          errors.push('Phone must be 10 digits')
        }

        // Email validation
        if (student.email && (!student.email.includes('@') || !student.email.toLowerCase().includes('gmail'))) {
          errors.push('Email must be a valid Gmail address')
        }

        // Blood group validation
        const validBloodGroups = ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-']
        if (student.bloodGroup && !validBloodGroups.includes(student.bloodGroup)) {
          errors.push('Invalid Blood Group. Must be one of: ' + validBloodGroups.join(', '))
        }

        // Check file uniqueness (register student in parsedStudents array first)
        const fileUniqueErrors = checkFileUniqueness(rawData.map((r, i) => ({
          ...({
            firstName: String(r['First Name'] || '').trim(),
            middleName: String(r['Middle Name'] || '').trim(),
            lastName: String(r['Last Name'] || '').trim(),
            registrationNo: String(r['Registration No'] || '').trim(),
            phone: String(r['Phone'] || '').replace(/\D/g, '').slice(0, 10),
            email: String(r['Email'] || '').trim(),
            address: String(r['Address'] || '').trim(),
            bloodGroup: String(r['Blood Group'] || '').trim(),
            facultyCode: String(r['Faculty/School Code'] || r['Faculty Code'] || '').trim().toUpperCase(),
            departmentCode: String(r['Department Code'] || '').trim().toUpperCase(),
            programCode: String(r['Program Code'] || '').trim().toUpperCase(),
            batchStartDate: String(r['Batch Start Date (DD/MM/YYYY)'] || r['Batch Start Date'] || '').trim(),
          } as StudentRow)
        })), index)
        errors.push(...fileUniqueErrors)

        // Resolve faculty code
        if (student.facultyCode) {
          const faculty = faculties.find(f => f.facultyCode === student.facultyCode)
          if (faculty) {
            student.facultyId = faculty.id
          } else {
            errors.push(`Faculty Code '${student.facultyCode}' not found`)
          }
        }

        // Resolve department code
        if (student.departmentCode && student.facultyId) {
          const deptList = allDepartments.length > 0 ? allDepartments : departments
          const dept = deptList.find(d => 
            d.departmentCode === student.departmentCode && 
            d.facultyId === student.facultyId
          )
          if (dept) {
            student.departmentId = dept.id
          } else {
            errors.push(`Department Code '${student.departmentCode}' not found in selected faculty`)
          }
        }

        // Resolve program code
        if (student.programCode && student.departmentId) {
          const progList = allPrograms.length > 0 ? allPrograms : programs
          const program = progList.find(p => 
            p.programCode === student.programCode && 
            p.departmentId === student.departmentId
          )
          if (program) {
            student.programId = program.id
            // Compute expiry using batch start date + duration
            if (student.batchStartDate && program.durationYears) {
              const parts = student.batchStartDate.split('/')
              if (parts.length === 3) {
                const [dd, mm, yyyy] = parts
                const startYear = parseInt(yyyy, 10)
                if (startYear) {
                  const expiryYear = startYear + program.durationYears
                  student.expiryDate = `${dd.padStart(2, '0')}/${mm.padStart(2, '0')}/${expiryYear}`
                }
              }
            }
          } else {
            errors.push(`Program Code '${student.programCode}' not found in selected department`)
          }
        }

        // Validate batch start date format
        if (student.batchStartDate) {
          const parts = student.batchStartDate.split('/')
          if (parts.length !== 3) {
            errors.push('Batch Start Date must be DD/MM/YYYY')
          } else {
            const [dd, mm, yyyy] = parts
            const parsed = new Date(`${yyyy}-${mm}-${dd}`)
            if (Number.isNaN(parsed.getTime())) {
              errors.push('Batch Start Date is invalid')
            }
          }
        }

        if (!student.expiryDate && student.batchStartDate) {
          errors.push('Could not compute expiry; check program duration and batch start date')
        }

        student.errors = errors
        student.isValid = errors.length === 0

        return student
      })

      // Now validate database uniqueness asynchronously
      const validatedStudents: StudentRow[] = await Promise.all(
        parsedStudents.map(async (student) => {
          if (!student.isValid) return student // Skip if already invalid

          // Only check DB if all format validations passed
          if (student.registrationNo && student.phone && student.email) {
            const dbCheck = await checkDatabaseUniqueness(student.registrationNo, student.phone, student.email)
            if (dbCheck.exists) {
              student.errors = student.errors || []
              student.errors.push(`${dbCheck.field} already exists in database`)
              student.isValid = false
            }
          }

          return student
        })
      )

      setStudents(validatedStudents)
      setCurrentPage(1)
      
      const validCount = validatedStudents.filter(s => s.isValid).length
      const invalidCount = validatedStudents.length - validCount
      
      if (invalidCount > 0) {
        setError(`Found ${invalidCount} record(s) with errors. Please review and fix them.`)
      } else {
        setSuccess(`Successfully loaded ${validCount} valid record(s). Review and submit.`)
      }
    } catch (err: any) {
      console.error('Error processing file:', err)
      setError('Failed to process file. Please ensure it matches the template format.')
    } finally {
      setIsProcessing(false)
    }
  }

  const handleSubmit = async () => {
    const validStudents = students.filter(s => s.isValid)
    
    if (validStudents.length === 0) {
      setError('No valid students to submit')
      return
    }

    setIsSubmitting(true)
    setError('')
    setSuccess('')

    try {
      const token = localStorage.getItem('token')

      // Submit ALL students in a single bulk request (all-or-nothing)
      const response = await fetch(`${getBackendUrl()}/api/students/bulk`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          students: validStudents.map(student => ({
            firstName: student.firstName,
            middleName: student.middleName || '',
            lastName: student.lastName || '',
            registrationNo: student.registrationNo,
            phone: student.phone,
            email: student.email,
            address: student.address,
            bloodGroup: student.bloodGroup,
            facultyId: student.facultyId,
            departmentId: student.departmentId,
            programId: student.programId,
            batchStartDate: student.batchStartDate,
            expiryDate: student.expiryDate,
          }))
        }),
      })

      const result = await response.json()

      if (response.ok && result.success) {
        // All students created successfully
        const count = result.data?.successful || validStudents.length
        alert(`🎉 Success! ${count} student(s) have been successfully uploaded to the system.`)
        onSuccess(count)
      } else {
        // All-or-nothing: none were created
        const errorMessages = result.errors 
          ? result.errors.join('\n') 
          : result.error || 'Failed to create students'
        setError(`❌ Bulk upload failed — no students were created.\n\n${errorMessages}`)
      }
    } catch (err: any) {
      console.error('Error submitting students:', err)
      setError('Failed to submit students: ' + err.message)
    } finally {
      setIsSubmitting(false)
    }
  }

  const validCount = students.filter(s => s.isValid).length
  const invalidCount = students.length - validCount

  return (
    <div className="min-h-screen bg-gradient-to-br from-[#b3cde0]/20 via-[#f8fafc] to-[#e2e8f0] space-y-8">
      {/* Header */}
      <div className="mt-6 bg-gradient-to-r from-[#011f4b] to-[#005b96] rounded-2xl p-8 text-white shadow-2xl">
        <div className="flex items-center space-x-6">
          <button
            onClick={onCancel}
            className="p-3 bg-white/20 hover:bg-white/30 rounded-xl transition-all duration-200 backdrop-blur-sm border border-white/30"
          >
            <ArrowLeft className="w-6 h-6" />
          </button>
          <div>
            <h1 className="text-3xl font-bold mb-2">Bulk Student Upload</h1>
            <p className="text-[#b3cde0] text-lg">Upload multiple students using Excel or CSV file</p>
          </div>
        </div>
      </div>

      {/* Success/Error Messages */}
      {success && (
        <div className="bg-gradient-to-r from-green-50 to-green-100 border border-green-200 text-green-700 px-6 py-4 rounded-xl shadow-lg">
          <div className="flex items-center">
            <CheckCircle className="w-5 h-5 mr-3" />
            <span className="font-semibold">{success}</span>
          </div>
        </div>
      )}

      {error && (
        <div className="bg-gradient-to-r from-red-50 to-red-100 border border-red-200 text-red-700 px-6 py-4 rounded-xl shadow-lg">
          <div className="flex items-center">
            <AlertCircle className="w-5 h-5 mr-3" />
            <span className="font-semibold whitespace-pre-line">{error}</span>
          </div>
        </div>
      )}

      {/* Upload Section */}
      {students.length === 0 && (
        <div className="bg-white/80 backdrop-blur-sm rounded-2xl shadow-xl border border-[#b3cde0]/30 p-8">
          <div className="space-y-6">
            {/* Step 1: Download Template */}
            <div>
              <h3 className="text-xl font-bold text-[#011f4b] mb-4">Step 1: Download Template</h3>
              <p className="text-[#03396c] mb-4">Download the Excel template with all required fields and reference codes.</p>
              <button
                onClick={downloadTemplate}
                className="px-6 py-3 bg-gradient-to-r from-[#005b96] to-[#6497b1] hover:from-[#6497b1] hover:to-[#b3cde0] text-white rounded-xl font-semibold transition-all duration-200 shadow-lg hover:shadow-xl transform hover:scale-105 flex items-center space-x-3"
              >
                <Download className="w-5 h-5" />
                <span>Download Template</span>
              </button>
            </div>

            <div className="border-t border-[#b3cde0]/30 my-6"></div>

            {/* Step 2: Upload File */}
            <div>
              <h3 className="text-xl font-bold text-[#011f4b] mb-4">Step 2: Upload Filled Template</h3>
              <p className="text-[#03396c] mb-4">Fill the template with student data and upload it here.</p>
              
              <div className="space-y-4">
                <label className="block">
                  <input
                    type="file"
                    accept=".xlsx,.xls,.csv"
                    onChange={handleFileSelect}
                    className="hidden"
                    id="file-upload"
                  />
                  <label
                    htmlFor="file-upload"
                    className="cursor-pointer flex items-center justify-center w-full px-6 py-8 border-2 border-dashed border-[#b3cde0] rounded-xl hover:border-[#005b96] hover:bg-[#b3cde0]/5 transition-all duration-200"
                  >
                    <div className="text-center">
                      <FileSpreadsheet className="w-12 h-12 text-[#005b96] mx-auto mb-3" />
                      <p className="text-[#011f4b] font-semibold mb-1">
                        {file ? file.name : 'Click to select file or drag and drop'}
                      </p>
                      <p className="text-[#03396c]/70 text-sm">Excel (.xlsx, .xls) or CSV files</p>
                    </div>
                  </label>
                </label>

                {file && (
                  <button
                    onClick={processFile}
                    disabled={isProcessing}
                    className="w-full px-6 py-3 bg-gradient-to-r from-[#005b96] to-[#6497b1] hover:from-[#6497b1] hover:to-[#b3cde0] disabled:from-gray-400 disabled:to-gray-500 text-white rounded-xl font-semibold transition-all duration-200 shadow-lg hover:shadow-xl transform hover:scale-105 disabled:transform-none flex items-center justify-center space-x-3"
                  >
                    <Upload className="w-5 h-5" />
                    <span>{isProcessing ? 'Processing...' : 'Process File'}</span>
                  </button>
                )}
              </div>
            </div>

            {/* Instructions */}
            <div className="mt-8 bg-[#b3cde0]/10 rounded-xl p-6">
              <h4 className="text-lg font-bold text-[#011f4b] mb-3">Important Instructions</h4>
              <ul className="text-sm text-[#03396c] space-y-2">
                <li className="flex items-start">
                  <span className="text-[#005b96] mr-2">•</span>
                  <span>Use the exact column names from the template</span>
                </li>
                <li className="flex items-start">
                  <span className="text-[#005b96] mr-2">•</span>
                  <span>Use Faculty Code, Department Code, and Program Code (not IDs)</span>
                </li>
                <li className="flex items-start">
                  <span className="text-[#005b96] mr-2">•</span>
                  <span>Refer to the "Faculty Codes", "Department Codes", and "Program Codes" sheets in the template</span>
                </li>
                <li className="flex items-start">
                  <span className="text-[#005b96] mr-2">•</span>
                  <span>Registration numbers must be 9-10 digits</span>
                </li>
                <li className="flex items-start">
                  <span className="text-[#005b96] mr-2">•</span>
                  <span>Phone numbers must be exactly 10 digits</span>
                </li>
                <li className="flex items-start">
                  <span className="text-[#005b96] mr-2">•</span>
                  <span>Email must be a valid Gmail address</span>
                </li>
                <li className="flex items-start">
                  <span className="text-[#005b96] mr-2">•</span>
                  <span>Blood Group must be one of: A+, A-, B+, B-, AB+, AB-, O+, O-</span>
                </li>
              </ul>
            </div>
          </div>
        </div>
      )}

      {/* Preview Section */}
      {students.length > 0 && (
        <div className="bg-white/80 backdrop-blur-sm rounded-2xl shadow-xl border border-[#b3cde0]/30 p-8">
          <div className="space-y-6">
            {/* Summary */}
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-xl font-bold text-[#011f4b]">Preview & Review</h3>
                <p className="text-[#03396c] mt-1">
                  Total: {students.length} | Valid: <span className="text-green-600 font-semibold">{validCount}</span> | 
                  Errors: <span className="text-red-600 font-semibold">{invalidCount}</span>
                </p>
              </div>
              <button
                onClick={() => {
                  setStudents([])
                  setFile(null)
                  setCurrentPage(1)
                }}
                className="px-4 py-2 text-[#03396c] bg-[#b3cde0]/30 hover:bg-[#b3cde0]/50 rounded-lg font-semibold transition-all duration-200"
              >
                Upload New File
              </button>
            </div>

            {/* Table */}
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-gradient-to-r from-[#011f4b] to-[#005b96] text-white">
                  <tr>
                    <th className="px-4 py-3 text-left rounded-tl-lg">#</th>
                    <th className="px-4 py-3 text-left">Name</th>
                    <th className="px-4 py-3 text-left">Reg No</th>
                    <th className="px-4 py-3 text-left">Phone</th>
                    <th className="px-4 py-3 text-left">Email</th>
                    <th className="px-4 py-3 text-left">Faculty/School Code</th>
                    <th className="px-4 py-3 text-left">Department Code</th>
                    <th className="px-4 py-3 text-left">Program Code</th>
                    <th className="px-4 py-3 text-left">Batch Start</th>
                    <th className="px-4 py-3 text-left">Expiry</th>
                    <th className="px-4 py-3 text-left rounded-tr-lg">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#b3cde0]/30">
                  {currentStudents.map((student, index) => {
                    const globalIndex = startIndex + index
                    return (
                      <tr 
                        key={globalIndex}
                        className={student.isValid ? 'bg-green-50/30 hover:bg-green-50/50' : 'bg-red-50/30 hover:bg-red-50/50'}
                      >
                        <td className="px-4 py-3 font-semibold">{globalIndex + 1}</td>
                        <td className="px-4 py-3">
                          {student.firstName} {student.middleName} {student.lastName}
                        </td>
                        <td className="px-4 py-3">{student.registrationNo}</td>
                        <td className="px-4 py-3">{student.phone}</td>
                        <td className="px-4 py-3 text-xs">{student.email}</td>
                        <td className="px-4 py-3">{student.facultyCode}</td>
                        <td className="px-4 py-3">{student.departmentCode}</td>
                        <td className="px-4 py-3">{student.programCode}</td>
                        <td className="px-4 py-3">{student.batchStartDate || '-'}</td>
                        <td className="px-4 py-3">{student.expiryDate || '-'}</td>
                        <td className="px-4 py-3">
                          {student.isValid ? (
                            <span className="inline-flex items-center text-green-700 font-semibold">
                              <CheckCircle className="w-4 h-4 mr-1" />
                              Valid
                            </span>
                          ) : (
                            <details className="cursor-pointer">
                              <summary className="inline-flex items-center text-red-700 font-semibold">
                                <AlertCircle className="w-4 h-4 mr-1" />
                                {student.errors?.length || 0} Error(s)
                              </summary>
                              <ul className="mt-2 text-xs text-red-600 space-y-1 pl-5">
                                {student.errors?.map((err, i) => (
                                  <li key={i}>• {err}</li>
                                ))}
                              </ul>
                            </details>
                          )}
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>

            {/* Pagination */}
            {totalPages > 1 && (
              <div className="flex items-center justify-between pt-4 border-t border-[#b3cde0]/30">
                <div className="text-sm text-[#03396c]">
                  Showing {startIndex + 1} to {Math.min(endIndex, students.length)} of {students.length} records
                </div>
                <div className="flex items-center space-x-2">
                  <button
                    onClick={() => setCurrentPage(prev => Math.max(1, prev - 1))}
                    disabled={currentPage === 1}
                    className="px-3 py-2 rounded-lg bg-[#b3cde0]/30 hover:bg-[#b3cde0]/50 disabled:opacity-50 disabled:cursor-not-allowed transition-all duration-200"
                  >
                    <ChevronLeft className="w-5 h-5" />
                  </button>
                  
                  <span className="px-4 py-2 font-semibold text-[#011f4b]">
                    Page {currentPage} of {totalPages}
                  </span>
                  
                  <button
                    onClick={() => setCurrentPage(prev => Math.min(totalPages, prev + 1))}
                    disabled={currentPage === totalPages}
                    className="px-3 py-2 rounded-lg bg-[#b3cde0]/30 hover:bg-[#b3cde0]/50 disabled:opacity-50 disabled:cursor-not-allowed transition-all duration-200"
                  >
                    <ChevronRight className="w-5 h-5" />
                  </button>
                </div>
              </div>
            )}

            {/* Submit Button */}
            <div className="flex justify-end space-x-4 pt-6 border-t border-[#b3cde0]/30">
              <button
                onClick={onCancel}
                className="px-8 py-3 text-[#03396c] bg-[#b3cde0]/30 hover:bg-[#b3cde0]/50 rounded-xl font-semibold transition-all duration-200 border border-[#b3cde0]/50"
              >
                Cancel
              </button>
              <button
                onClick={handleSubmit}
                disabled={isSubmitting || invalidCount > 0}
                className="px-8 py-3 bg-gradient-to-r from-[#005b96] to-[#6497b1] hover:from-[#6497b1] hover:to-[#b3cde0] disabled:from-gray-400 disabled:to-gray-500 text-white rounded-xl font-semibold transition-all duration-200 shadow-lg hover:shadow-xl transform hover:scale-105 disabled:transform-none"
              >
                {isSubmitting ? 'Submitting...' : `Submit ${validCount} Valid Student(s)`}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
