'use client'

import { useState, useEffect, useCallback } from 'react'
import { Card } from '@/components/ui/Card'
import { apiClient } from '@/lib/api'
import { User, BookOpen, Users, Wrench, Users2, CreditCard, Building2, BookMarked, CheckCircle2, RefreshCw, Lock, FileText, Download, ChevronLeft, ChevronRight, Search, Filter, X } from 'lucide-react'

interface AuditLog {
  id: string
  eventName: string | null
  action: string
  entityType: string | null
  entityId: string | null
  actorId: string | null
  actorRole: string | null
  actorDepartment: string | null
  actor: {
    id: string
    uid: string
    email: string
    role: string
  } | null
  outcome: string | null
  errorMessage: string | null
  ipAddress: string | null
  userAgent: string | null
  requestId: string | null
  serviceName: string | null
  beforeState: any
  afterState: any
  metadata: any
  details: any
  createdAt: string
}

interface Pagination {
  currentPage: number
  totalPages: number
  totalItems: number
  itemsPerPage: number
}

interface AuditLogsProps {
  departmentType?: string
  title?: string
  description?: string
}

const ACTION_COLORS: Record<string, string> = {
  create: 'bg-green-100 text-green-800',
  update: 'bg-blue-100 text-blue-800',
  delete: 'bg-red-100 text-red-800',
  approve: 'bg-emerald-100 text-emerald-800',
  reject: 'bg-orange-100 text-orange-800',
  login: 'bg-purple-100 text-purple-800',
  logout: 'bg-gray-100 text-gray-800',
  password_change: 'bg-yellow-100 text-yellow-800',
  password_reset: 'bg-amber-100 text-amber-800',
  permission_grant: 'bg-indigo-100 text-indigo-800',
  permission_revoke: 'bg-rose-100 text-rose-800',
  upload: 'bg-cyan-100 text-cyan-800',
  issue: 'bg-teal-100 text-teal-800',
  print: 'bg-sky-100 text-sky-800',
}

const ACTION_NAMES: Record<string, string> = {
  // User actions
  'CREATE_USER': 'Create User',
  'UPDATE_USER': 'Update User',
  'DELETE_USER': 'Delete User',
  'LOGIN_USER': 'User Login',
  'LOGOUT_USER': 'User Logout',
  'CHANGE_PASSWORD': 'Change Password',
  'RESET_PASSWORD': 'Reset Password',
  
  // Student actions
  'CREATE_STUDENT': 'Create Student',
  'UPDATE_STUDENT': 'Update Student',
  'DELETE_STUDENT': 'Delete Student',
  'APPROVE_STUDENT': 'Approve Student',
  'REJECT_STUDENT': 'Reject Student',
  'UPLOAD_STUDENT': 'Upload Student Photo',
  
  // Faculty actions
  'CREATE_FACULTY': 'Create Faculty',
  'UPDATE_FACULTY': 'Update Faculty',
  'DELETE_FACULTY': 'Delete Faculty',
  'APPROVE_FACULTY': 'Approve Faculty',
  'REJECT_FACULTY': 'Reject Faculty',
  'UPLOAD_FACULTY': 'Upload Faculty Photo',
  
  // Staff actions
  'CREATE_STAFF': 'Create Staff',
  'UPDATE_STAFF': 'Update Staff',
  'DELETE_STAFF': 'Delete Staff',
  'APPROVE_STAFF': 'Approve Staff',
  'REJECT_STAFF': 'Reject Staff',
  'UPLOAD_STAFF': 'Upload Staff Photo',
  
  // Parent actions
  'CREATE_PARENT': 'Create Parent',
  'UPDATE_PARENT': 'Update Parent',
  'DELETE_PARENT': 'Delete Parent',
  
  // Card actions
  'ISSUE_CARD': 'Issue Card',
  'PRINT_CARD': 'Print Card',
  'UPDATE_CARD': 'Update Card',
  'CARD_ISSUE': 'Issue Card',
  
  // Department actions
  'CREATE_DEPARTMENT': 'Create Department',
  'UPDATE_DEPARTMENT': 'Update Department',
  'DELETE_DEPARTMENT': 'Delete Department',
  'ASSIGN_DEPARTMENTS': 'Assign Department Access',
  'GRANT_DEPARTMENT_ACCESS': 'Grant Department Access',
  'REVOKE_DEPARTMENT_ACCESS': 'Revoke Department Access',
  
  // Hierarchy actions
  'CREATE_FACULTYSCHOOL': 'Create Faculty/School',
  'UPDATE_FACULTYSCHOOL': 'Update Faculty/School',
  'DELETE_FACULTYSCHOOL': 'Delete Faculty/School',
  'CREATE_PROGRAM': 'Create Program',
  'UPDATE_PROGRAM': 'Update Program',
  'DELETE_PROGRAM': 'Delete Program',
  'CREATE_SECTION': 'Create Section',
  'UPDATE_SECTION': 'Update Section',
  'DELETE_SECTION': 'Delete Section',
  
  // Permission actions
  'GRANT_PERMISSION': 'Grant Permission',
  'REVOKE_PERMISSION': 'Revoke Permission',
  'UPDATE_PERMISSIONS': 'Update Permissions',
  
  // Request actions
  'CREATE_REISSUE': 'Create Reissue Request',
  'APPROVE_REISSUE': 'Approve Reissue',
  'REJECT_REISSUE': 'Reject Reissue',
}

const ENTITY_ICONS: Record<string, any> = {
  user: User,
  student: BookOpen,
  faculty: Users,
  staff: Wrench,
  parent: Users2,
  card: CreditCard,
  department: Building2,
  program: BookMarked,
  section: CheckCircle2,
  faculty_school: Building2,
  reissue_request: RefreshCw,
  detail_update_request: FileText,
  user_permission: Lock,
  permission: Lock,
}

const ENTITY_DISPLAY_NAMES: Record<string, string> = {
  user: 'User',
  student: 'Student',
  faculty: 'Faculty',
  staff: 'Staff',
  parent: 'Parent',
  card: 'ID Card',
  department: 'Department',
  program: 'Program',
  section: 'Section',
  faculty_school: 'Faculty/School',
  reissue_request: 'Reissue Request',
  detail_update_request: 'Detail Update',
  user_permission: 'User Permission',
  permission: 'Permission',
}

export default function AuditLogs({ departmentType, title, description }: AuditLogsProps) {
  const [logs, setLogs] = useState<AuditLog[]>([])
  const [pagination, setPagination] = useState<Pagination | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [selectedLog, setSelectedLog] = useState<AuditLog | null>(null)
  
  // Filters
  const [page, setPage] = useState(1)
  const [entityType, setEntityType] = useState('')
  const [action, setAction] = useState('')
  const [outcome, setOutcome] = useState('')
  const [startDate, setStartDate] = useState('')
  const [endDate, setEndDate] = useState('')
  const [search, setSearch] = useState('')

  const fetchLogs = useCallback(async () => {
    setLoading(true)
    setError(null)
    
    try {
      const params = new URLSearchParams()
      params.append('page', page.toString())
      params.append('limit', '25')
      if (entityType) params.append('entityType', entityType)
      if (action) params.append('action', action)
      if (outcome) params.append('outcome', outcome)
      if (startDate) params.append('startDate', startDate)
      if (endDate) params.append('endDate', endDate)
      if (search) params.append('search', search)

      const endpoint = departmentType 
        ? `/audit/department/${departmentType}?${params.toString()}`
        : `/audit/logs?${params.toString()}`
      
      const response = await apiClient.get(endpoint, {
        headers: {
          'Cache-Control': 'no-cache'
        }
      })
      
      // The response structure has success, data, and pagination at the top level
      if (response.success) {
        setLogs(response.data || [])
        setPagination(response.pagination)
        setError(null)
      } else {
        setError(response.error || 'Failed to fetch audit logs')
      }
    } catch (err: any) {
      console.error('Error fetching audit logs:', err)
      if (err.response?.status === 403) {
        setError('You do not have permission to view audit logs')
      } else {
        setError(err.response?.data?.error || err.message || 'Failed to fetch audit logs')
      }
    } finally {
      setLoading(false)
    }
  }, [page, entityType, action, outcome, startDate, endDate, search, departmentType])

  useEffect(() => {
    fetchLogs()
  }, [fetchLogs])

  const handleExport = async () => {
    try {
      const params = new URLSearchParams()
      if (startDate) params.append('startDate', startDate)
      if (endDate) params.append('endDate', endDate)
      if (entityType) params.append('entityType', entityType)
      if (action) params.append('action', action)

      // Use axios instance directly to get the blob response
      const response = await apiClient.axios.get(`/audit/export?${params.toString()}`, {
        responseType: 'blob'
      })

      // Create a blob from the response data
      const blob = new Blob([response.data], { type: 'text/csv' })
      const url = window.URL.createObjectURL(blob)
      const link = document.createElement('a')
      link.href = url
      link.setAttribute('download', `audit-logs-${new Date().toISOString().split('T')[0]}.csv`)
      document.body.appendChild(link)
      link.click()
      link.remove()
      window.URL.revokeObjectURL(url)
    } catch (err: any) {
      console.error('Error exporting audit logs:', err)
      const errorMessage = err.response?.data?.error || err.message || 'Failed to export audit logs'
      alert(errorMessage)
    }
  }

  const getActionColor = (action: string): string => {
    const lowerAction = action.toLowerCase()
    for (const [key, color] of Object.entries(ACTION_COLORS)) {
      if (lowerAction.includes(key)) return color
    }
    return 'bg-gray-100 text-gray-800'
  }

  const getEntityIcon = (entityType: string | null): any => {
    if (!entityType) return FileText
    return ENTITY_ICONS[entityType.toLowerCase()] || FileText
  }

  const formatDate = (dateString: string): string => {
    const date = new Date(dateString)
    return date.toLocaleString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit'
    })
  }

  const formatAction = (action: string): string => {
    // Check if we have a predefined name for this action
    if (ACTION_NAMES[action]) {
      return ACTION_NAMES[action]
    }
    // Fallback to formatted version
    return action.replace(/_/g, ' ').replace(/\b\w/g, c => c.toUpperCase())
  }
  
  const formatEntityType = (entityType: string | null): string => {
    if (!entityType) return 'Unknown'
    // Check for predefined display name
    if (ENTITY_DISPLAY_NAMES[entityType]) {
      return ENTITY_DISPLAY_NAMES[entityType]
    }
    // Fallback to formatted version
    return entityType.replace(/_/g, ' ').replace(/\b\w/g, c => c.toUpperCase())
  }
  
  const formatIpAddress = (ip: string | null): string => {
    if (!ip) return 'N/A'
    // Convert IPv6 localhost to readable format
    if (ip === '::1' || ip === '::ffff:127.0.0.1') {
      return 'localhost (127.0.0.1)'
    }
    return ip
  }

  const resetFilters = () => {
    setPage(1)
    setEntityType('')
    setAction('')
    setOutcome('')
    setStartDate('')
    setEndDate('')
    setSearch('')
  }

  return (
    <div className="pt-1 px-2 pb-2 space-y-6 bg-gradient-to-br from-[#f0f7ff] to-white min-h-screen">
      {/* Header */}
      <div className="bg-gradient-to-r from-[#011f4b] to-[#005b96] rounded-2xl p-6 shadow-2xl">
        <div className="flex items-center space-x-3">
          <div className="w-12 h-12 bg-white/20 rounded-xl flex items-center justify-center backdrop-blur-sm">
            <span className="text-2xl">📋</span>
          </div>
          <div>
            <h1 className="text-3xl font-bold text-white">{title || 'System Audit Logs'}</h1>
            <p className="text-[#b3cde0] text-sm mt-1">
              {description || 'Complete audit trail of all system activities and changes'}
            </p>
          </div>
        </div>
      </div>

      {/* Filters */}
      <div className="bg-white/90 backdrop-blur-sm rounded-2xl shadow-xl border border-[#b3cde0]/30 p-8">
        <div className="flex items-center gap-3 mb-8">
          <div className="w-2 h-8 bg-gradient-to-b from-[#005b96] to-[#6497b1] rounded-full"></div>
          <h2 className="text-2xl font-bold text-[#011f4b]">Filters</h2>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-6">
            {/* Search */}
            <div>
              <label className="text-sm font-semibold text-[#011f4b] mb-3 flex items-center gap-2\">
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" /></svg>
                Search
              </label>
              <input
                type="text"
                value={search}
                onChange={(e) => { setSearch(e.target.value); setPage(1) }}
                placeholder="Search by event, action, ID..."
                className="w-full px-4 py-3 bg-white/80 border border-[#b3cde0] rounded-lg focus:ring-2 focus:ring-[#005b96] focus:border-[#005b96] transition-all duration-200 text-[#011f4b] placeholder-[#6497b1]"
              />
            </div>

            {/* Entity Type */}
            <div>
              <label className="text-sm font-semibold text-[#011f4b] mb-3 flex items-center gap-2\">
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10\" /></svg>
                Entity Type
              </label>
              <select
                value={entityType}
                onChange={(e) => { setEntityType(e.target.value); setPage(1) }}
                className="w-full px-4 py-3 bg-white/80 border border-[#b3cde0] rounded-lg focus:ring-2 focus:ring-[#005b96] focus:border-[#005b96] transition-all duration-200 text-[#011f4b]"
              >
                <option value="">All</option>
                <option value="user">User</option>
                <option value="student">Student</option>
                <option value="faculty">Faculty</option>
                <option value="staff">Staff</option>
                <option value="parent">Parent</option>
                <option value="card">Card</option>
                <option value="department">Department</option>
                <option value="faculty_school">Faculty/School</option>
                <option value="program">Program</option>
                <option value="section">Section</option>
                <option value="permission">Permission</option>
                <option value="reissue_request">Reissue Request</option>
                <option value="detail_update_request">Detail Update</option>
              </select>
            </div>

            {/* Outcome */}
            {/* Outcome */}
            <div>
              <label className="text-sm font-semibold text-[#011f4b] mb-3 flex items-center gap-2">
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
                Outcome
              </label>
              <select
                value={outcome}
                onChange={(e) => { setOutcome(e.target.value); setPage(1) }}
                className="w-full px-4 py-3 bg-white/80 border border-[#b3cde0] rounded-lg focus:ring-2 focus:ring-[#005b96] focus:border-[#005b96] transition-all duration-200 text-[#011f4b]"
              >
                <option value="">All</option>
                <option value="success">Success</option>
                <option value="failure">Failure</option>
              </select>
            </div>

            {/* Start Date */}
            <div>
              <label className="text-sm font-semibold text-[#011f4b] mb-3 flex items-center gap-2\">
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" /></svg>
                Start Date
              </label>
              <input
                type="date"
                value={startDate}
                onChange={(e) => { setStartDate(e.target.value); setPage(1) }}
                className="w-full px-4 py-3 bg-white/80 border border-[#b3cde0] rounded-lg focus:ring-2 focus:ring-[#005b96] focus:border-[#005b96] transition-all duration-200 text-[#011f4b]"
              />
            </div>

            {/* End Date */}
            <div>
              <label className="text-sm font-semibold text-[#011f4b] mb-3 flex items-center gap-2\">
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" /></svg>
                End Date
              </label>
              <input
                type="date"
                value={endDate}
                onChange={(e) => { setEndDate(e.target.value); setPage(1) }}
                className="w-full px-4 py-3 bg-white/80 border border-[#b3cde0] rounded-lg focus:ring-2 focus:ring-[#005b96] focus:border-[#005b96] transition-all duration-200 text-[#011f4b]"
              />
            </div>
          </div>

          <div className="flex justify-between items-center mt-8 pt-6 border-t border-[#b3cde0]/30\">
            <button
              onClick={resetFilters}
              className="px-6 py-3 text-sm font-semibold text-[#03396c] bg-[#b3cde0]/20 hover:bg-[#b3cde0]/40 rounded-xl transition-all duration-200 transform hover:scale-105 border border-[#b3cde0]/50 flex items-center gap-2"
            >
              <RefreshCw className="h-4 w-4" />
              Reset Filters
            </button>
            {!departmentType && (
              <button
                onClick={handleExport}
                className="px-6 py-3 bg-gradient-to-r from-green-600 to-green-700 hover:from-green-700 hover:to-green-800 text-white text-sm font-semibold rounded-xl transition-all duration-200 transform hover:scale-105 shadow-lg flex items-center gap-2"
              >
                <Download className="h-4 w-4" /> Export CSV
              </button>
            )}
          </div>
      </div>

      {/* Error Message */}
      {error && (
        <div className="bg-gradient-to-r from-red-50 to-red-100 border border-red-200/50 text-red-700 px-6 py-4 rounded-xl shadow-lg backdrop-blur-sm">
          <div className="flex items-center gap-3">
            <div className="w-2 h-8 bg-red-500 rounded-full"></div>
            <span className="font-medium">{error}</span>
          </div>
        </div>
      )}

      {/* Loading */}
      {loading && (
        <div className="flex justify-center items-center py-12">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-[#005b96]"></div>
        </div>
      )}

      {/* Logs Table */}
      {!loading && logs.length > 0 && (
        <div className="bg-white/90 backdrop-blur-sm rounded-2xl overflow-hidden border border-[#b3cde0]/30 shadow-xl">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-gradient-to-r from-[#011f4b] to-[#03396c]">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-bold text-white uppercase tracking-wider">Timestamp</th>
                  <th className="px-6 py-3 text-left text-xs font-bold text-white uppercase tracking-wider">Entity</th>
                  <th className="px-6 py-3 text-left text-xs font-bold text-white uppercase tracking-wider">Action</th>
                  <th className="px-6 py-3 text-left text-xs font-bold text-white uppercase tracking-wider">Actor</th>
                  <th className="px-6 py-3 text-left text-xs font-bold text-white uppercase tracking-wider">Outcome</th>
                  <th className="px-6 py-3 text-left text-xs font-bold text-white uppercase tracking-wider">IP Address</th>
                  <th className="px-6 py-3 text-left text-xs font-bold text-white uppercase tracking-wider">Details</th>
                </tr>
              </thead>
              <tbody className="bg-white/90 divide-y divide-[#b3cde0]/20">
                {logs.map((log) => (
                  <tr key={log.id} className="hover:bg-[#b3cde0]/10 transition-colors duration-150">
                    <td className="px-6 py-4 text-sm text-[#03396c] whitespace-nowrap font-medium">
                      {formatDate(log.createdAt)}
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-2">
                        {(() => {
                          const IconComponent = getEntityIcon(log.entityType)
                          return <IconComponent className="h-5 w-5 text-[#005b96]" />
                        })()}
                        <div>
                          <div className="text-sm font-semibold text-[#011f4b]">
                            {formatEntityType(log.entityType)}
                          </div>
                          {log.entityId && (
                            <div className="text-xs text-[#6497b1] font-mono truncate max-w-[120px]" title={log.entityId}>
                              {log.entityId.substring(0, 8)}...
                            </div>
                          )}
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold ${getActionColor(log.action)}`}>
                        {formatAction(log.action)}
                      </span>
                      {log.eventName && (
                        <div className="text-xs text-[#6497b1] mt-1">{log.eventName}</div>
                      )}
                    </td>
                    <td className="px-6 py-4">
                      <div className="text-sm font-medium text-[#011f4b]">
                        {log.actor?.email || log.actor?.uid || 'System'}
                      </div>
                      <div className="text-xs text-[#6497b1]">
                        {log.actorRole || 'N/A'}
                        {log.actorDepartment && ` • ${log.actorDepartment}`}
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold ${
                        log.outcome === 'success' 
                          ? 'bg-green-100 text-green-800' 
                          : log.outcome === 'failure'
                          ? 'bg-red-100 text-red-800'
                          : 'bg-gray-100 text-gray-800'
                      }`}>
                        {log.outcome === 'success' ? '✓' : log.outcome === 'failure' ? '✗' : '?'} {log.outcome || 'Unknown'}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-sm text-[#03396c]">
                      <span className="font-mono text-xs">{formatIpAddress(log.ipAddress)}</span>
                    </td>
                    <td className="px-6 py-4">
                      <button
                        onClick={() => setSelectedLog(log)}
                        className="text-[#005b96] hover:text-[#6497b1] text-sm font-semibold transition-colors duration-200"
                      >
                        View
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Pagination */}
          {pagination && (
            <div className="px-6 py-4 bg-gradient-to-r from-[#b3cde0]/20 to-[#6497b1]/10 border-t border-[#b3cde0]/30 flex items-center justify-between">
              <div className="text-sm text-[#03396c] font-medium">
                Showing {((pagination.currentPage - 1) * pagination.itemsPerPage) + 1} to{' '}
                {Math.min(pagination.currentPage * pagination.itemsPerPage, pagination.totalItems)} of{' '}
                {pagination.totalItems} entries
              </div>
              <div className="flex gap-2">
                <button
                  onClick={() => setPage(p => Math.max(1, p - 1))}
                  disabled={pagination.currentPage === 1}
                  className="px-4 py-2 bg-white border border-[#b3cde0]/50 rounded-lg text-sm font-semibold text-[#011f4b] hover:bg-gradient-to-r hover:from-[#011f4b] hover:to-[#005b96] hover:text-white transition-all duration-300 shadow-md hover:shadow-lg disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:bg-white disabled:hover:text-[#011f4b]"
                >
                  Previous
                </button>
                <span className="px-4 py-2 text-sm font-medium text-[#03396c] flex items-center">
                  Page {pagination.currentPage} of {pagination.totalPages}
                </span>
                <button
                  onClick={() => setPage(p => Math.min(pagination.totalPages, p + 1))}
                  disabled={pagination.currentPage === pagination.totalPages}
                  className="px-4 py-2 bg-gradient-to-r from-[#011f4b] to-[#005b96] border border-[#005b96] rounded-lg text-sm font-semibold text-white hover:from-[#005b96] hover:to-[#03396c] transition-all duration-300 shadow-md hover:shadow-lg disabled:opacity-50 disabled:cursor-not-allowed disabled:from-gray-300 disabled:to-gray-400"
                >
                  Next
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* No Results */}
      {!loading && logs.length === 0 && !error && (
        <div className="bg-white/90 backdrop-blur-sm rounded-2xl border border-[#b3cde0]/30 shadow-xl">
          <div className="p-12 text-center text-[#6497b1]">
            <span className="text-4xl mb-4 block">📭</span>
            <p className="text-lg font-semibold text-[#011f4b]">No audit logs found</p>
            <p className="text-sm mt-2">Try adjusting your filters or check back later</p>
          </div>
        </div>
      )}

      {/* Detail Modal */}
      {selectedLog && (
        <div className="fixed inset-0 bg-black/40 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-white/95 backdrop-blur-lg rounded-2xl shadow-2xl max-w-2xl w-full max-h-[80vh] overflow-hidden border border-[#b3cde0]/50">
            <div className="px-6 py-4 bg-gradient-to-r from-[#011f4b] to-[#005b96] flex items-center justify-between">
              <h3 className="text-xl font-bold text-white flex items-center gap-3">
                <div className="w-2 h-8 bg-white/50 rounded-full"></div>
                Audit Log Details
              </h3>
              <button
                onClick={() => setSelectedLog(null)}
                className="text-white/80 hover:text-white transition-colors"
              >
                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>
            <div className="p-6 overflow-y-auto max-h-[60vh]">
              <dl className="grid grid-cols-2 gap-4">
                <div>
                  <dt className="text-sm font-semibold text-[#03396c]">Event ID</dt>
                  <dd className="mt-1 text-sm text-[#011f4b] font-mono">{selectedLog.id}</dd>
                </div>
                <div>
                  <dt className="text-sm font-semibold text-[#03396c]">Timestamp</dt>
                  <dd className="mt-1 text-sm text-[#011f4b]">{formatDate(selectedLog.createdAt)}</dd>
                </div>
                <div>
                  <dt className="text-sm font-semibold text-[#03396c]">Event Name</dt>
                  <dd className="mt-1 text-sm text-[#011f4b]">{selectedLog.eventName || 'N/A'}</dd>
                </div>
                <div>
                  <dt className="text-sm font-semibold text-[#03396c]">Action</dt>
                  <dd className="mt-1">
                    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold ${getActionColor(selectedLog.action)}`}>
                      {formatAction(selectedLog.action)}
                    </span>
                  </dd>
                </div>
                <div>
                  <dt className="text-sm font-semibold text-[#03396c]">Entity Type</dt>
                  <dd className="mt-1 text-sm text-[#011f4b] flex items-center gap-2">
                    {(() => {
                      const IconComponent = getEntityIcon(selectedLog.entityType)
                      return <IconComponent className="h-4 w-4 text-[#005b96]" />
                    })()}
                    {formatEntityType(selectedLog.entityType)}
                  </dd>
                </div>
                <div>
                  <dt className="text-sm font-semibold text-[#03396c]">Entity ID</dt>
                  <dd className="mt-1 text-sm text-[#011f4b] font-mono break-all">{selectedLog.entityId || 'N/A'}</dd>
                </div>
                <div>
                  <dt className="text-sm font-semibold text-[#03396c]">Actor</dt>
                  <dd className="mt-1 text-sm text-[#011f4b]">
                    {selectedLog.actor?.email || selectedLog.actor?.uid || 'System'}
                  </dd>
                </div>
                <div>
                  <dt className="text-sm font-semibold text-[#03396c]">Actor Role</dt>
                  <dd className="mt-1 text-sm text-[#011f4b]">{selectedLog.actorRole || 'N/A'}</dd>
                </div>
                <div>
                  <dt className="text-sm font-semibold text-[#03396c]">Department</dt>
                  <dd className="mt-1 text-sm text-[#011f4b]">{selectedLog.actorDepartment || 'N/A'}</dd>
                </div>
                <div>
                  <dt className="text-sm font-semibold text-[#03396c]">Outcome</dt>
                  <dd className="mt-1">
                    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold ${
                      selectedLog.outcome === 'success' 
                        ? 'bg-green-100 text-green-800' 
                        : 'bg-red-100 text-red-800'
                    }`}>
                      {selectedLog.outcome}
                    </span>
                  </dd>
                </div>
                <div>
                  <dt className="text-sm font-semibold text-[#03396c]">IP Address</dt>
                  <dd className="mt-1 text-sm text-[#011f4b]">
                    <span className="font-mono">{formatIpAddress(selectedLog.ipAddress)}</span>
                  </dd>
                </div>
                <div>
                  <dt className="text-sm font-semibold text-[#03396c]">Request ID</dt>
                  <dd className="mt-1 text-sm text-[#011f4b] font-mono">{selectedLog.requestId || 'N/A'}</dd>
                </div>
              </dl>

              {selectedLog.errorMessage && (
                <div className="mt-4">
                  <dt className="text-sm font-semibold text-[#03396c]">Error Message</dt>
                  <dd className="mt-1 p-3 bg-red-50 border border-red-200/50 rounded-lg text-sm text-red-800">
                    {selectedLog.errorMessage}
                  </dd>
                </div>
              )}

              {selectedLog.beforeState && Object.keys(selectedLog.beforeState).length > 0 && (
                <div className="mt-4">
                  <dt className="text-sm font-semibold text-[#03396c] mb-2">Before State</dt>
                  <dd className="p-3 bg-gradient-to-br from-[#f8fafc] to-[#f1f5f9] border border-[#b3cde0]/30 rounded-lg">
                    <pre className="text-xs text-[#011f4b] overflow-x-auto">
                      {JSON.stringify(selectedLog.beforeState, null, 2)}
                    </pre>
                  </dd>
                </div>
              )}

              {selectedLog.afterState && Object.keys(selectedLog.afterState).length > 0 && (
                <div className="mt-4">
                  <dt className="text-sm font-semibold text-[#03396c] mb-2">After State</dt>
                  <dd className="p-3 bg-gradient-to-br from-[#f8fafc] to-[#f1f5f9] border border-[#b3cde0]/30 rounded-lg">
                    <pre className="text-xs text-[#011f4b] overflow-x-auto">
                      {JSON.stringify(selectedLog.afterState, null, 2)}
                    </pre>
                  </dd>
                </div>
              )}

              {(selectedLog.details || selectedLog.metadata) && (
                <div className="mt-4">
                  <dt className="text-sm font-semibold text-[#03396c] mb-2">Additional Details</dt>
                  <dd className="p-3 bg-gradient-to-br from-[#f8fafc] to-[#f1f5f9] border border-[#b3cde0]/30 rounded-lg">
                    <pre className="text-xs text-[#011f4b] overflow-x-auto">
                      {JSON.stringify(selectedLog.details || selectedLog.metadata, null, 2)}
                    </pre>
                  </dd>
                </div>
              )}
            </div>
            <div className="px-6 py-4 bg-gradient-to-r from-[#b3cde0]/10 to-[#f8fafc] border-t border-[#b3cde0]/30 flex justify-end">
              <button
                onClick={() => setSelectedLog(null)}
                className="px-6 py-2.5 bg-gradient-to-r from-[#011f4b] to-[#005b96] text-white rounded-xl font-semibold hover:from-[#005b96] hover:to-[#03396c] transition-all duration-200 transform hover:scale-105 shadow-lg"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
