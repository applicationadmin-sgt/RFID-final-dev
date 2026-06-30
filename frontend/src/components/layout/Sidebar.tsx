'use client'

import { useState, useEffect } from 'react'
import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import { getBackendUrl } from '@/lib/config'
import { User, UserRole } from '@/types'
import { apiClient } from '@/lib/api'

interface SidebarProps {
  user: User
  isOpen: boolean
  onToggle: () => void
}

interface NavItem {
  title: string
  href: string
  icon: string
  roles?: UserRole[]
  permission?: string
}

interface DepartmentNavItem {
  title: string
  href: string
  icon: string
  requiredPermission: string
}

interface UserDepartment {
  department: string
  permissions: {[key: string]: boolean}
  assignedAt: string
}

const staticNavigationItems: NavItem[] = [
  {
    title: 'Dashboard',
    href: '/dashboard',
    icon: 'dashboard',
    roles: [UserRole.SUPER_ADMIN, UserRole.ADMIN],
  },
  {
    title: 'My Card',
    href: '/dashboard/my-card',
    icon: 'card',
    roles: [UserRole.STUDENT, UserRole.FACULTY, UserRole.STAFF],
  },
  {
    title: 'User Management',
    href: '/dashboard/user-management',
    icon: 'users',
    roles: [UserRole.SUPER_ADMIN],
  },
  {
    title: 'Academic Hierarchy',
    href: '/dashboard/hierarchy-management',
    icon: 'hierarchy',
    roles: [UserRole.SUPER_ADMIN, UserRole.ADMIN],
  },
  {
    title: 'Analytics',
    href: '/dashboard/analytics',
    icon: 'chart',
    roles: [UserRole.SUPER_ADMIN, UserRole.ADMIN],
  },
  {
    title: 'Audit Logs',
    href: '/dashboard/audit-logs',
    icon: 'clipboard',
    roles: [UserRole.SUPER_ADMIN],
  },
]

const departmentFeatures: {[department: string]: DepartmentNavItem[]} = {
  'ADMISSION': [
    { title: 'Student Management', href: '/dashboard/student-management', icon: 'users', requiredPermission: 'student_data_entry_edit' },
    // { title: 'Parent Management', href: '/dashboard/parent-management', icon: 'user-group', requiredPermission: 'student_data_entry_edit' },
    { title: 'Student Data Entry', href: '/dashboard/admission/student-entry', icon: 'document-add', requiredPermission: 'student_data_entry_edit' },
    { title: 'Approve Student Data', href: '/dashboard/admission/approve-data', icon: 'check-circle', requiredPermission: 'approve_student_data' },
    { title: 'Rejected Students', href: '/dashboard/admission/rejected-students', icon: 'x-circle', requiredPermission: 'approve_student_data' },
    { title: 'Image Capture', href: '/dashboard/admission/image-capture', icon: 'camera', requiredPermission: 'image_capture' },
    { title: 'Card Printing', href: '/dashboard/admission/card-printing', icon: 'printer', requiredPermission: 'card_printing' },
    // { title: 'Reissue Management', href: '/dashboard/admission/reissue-management', icon: 'refresh', requiredPermission: 'reissue_management' },
    { title: 'Department Analytics', href: '/dashboard/admission/analytics', icon: 'chart', requiredPermission: 'department_analytics' },
    { title: 'Analytics', href: '/dashboard/analytics', icon: 'chart', requiredPermission: 'view_analytics' },
  ],
  'REGISTRAR': [
    { title: 'Student Management', href: '/dashboard/student-management', icon: 'users', requiredPermission: 'student_data_entry_edit' },
    // { title: 'Parent Management', href: '/dashboard/parent-management', icon: 'user-group', requiredPermission: 'student_data_entry_edit' },
    { title: 'Student Data Entry', href: '/dashboard/registrar/student-entry', icon: 'document-add', requiredPermission: 'student_data_entry_edit' },
    { title: 'Approve Student Data', href: '/dashboard/registrar/approve-data', icon: 'check-circle', requiredPermission: 'approve_student_data' },
    { title: 'Rejected Students', href: '/dashboard/registrar/rejected-students', icon: 'x-circle', requiredPermission: 'approve_student_data' },
    { title: 'Image Capture', href: '/dashboard/registrar/image-capture', icon: 'camera', requiredPermission: 'image_capture' },
    { title: 'Card Printing', href: '/dashboard/registrar/card-printing', icon: 'printer', requiredPermission: 'card_printing' },
    // { title: 'Reissue Management', href: '/dashboard/registrar/reissue-management', icon: 'refresh', requiredPermission: 'reissue_management' },
    { title: 'Department Analytics', href: '/dashboard/registrar/analytics', icon: 'chart', requiredPermission: 'department_analytics' },
    { title: 'Analytics', href: '/dashboard/analytics', icon: 'chart', requiredPermission: 'view_analytics' },
  ],
  'HR_TEACHING': [
    { title: 'Faculty Management', href: '/dashboard/faculty-management', icon: 'users', requiredPermission: 'staff_data_entry_edit' },
    { title: 'Faculty Data Entry', href: '/dashboard/hr-teaching/faculty-entry', icon: 'document-add', requiredPermission: 'staff_data_entry_edit' },
    { title: 'Approve Faculty Data', href: '/dashboard/hr-teaching/approve-data', icon: 'check-circle', requiredPermission: 'approve_staff_data' },
    { title: 'Rejected Faculty', href: '/dashboard/hr-teaching/rejected-faculty', icon: 'x-circle', requiredPermission: 'approve_staff_data' },
    { title: 'Image Capture', href: '/dashboard/hr-teaching/image-capture', icon: 'camera', requiredPermission: 'image_capture' },
    { title: 'Card Printing', href: '/dashboard/hr-teaching/card-printing', icon: 'printer', requiredPermission: 'card_printing' },
    // { title: 'Reissue Management', href: '/dashboard/hr-teaching/reissue-management', icon: 'refresh', requiredPermission: 'reissue_management' },
    { title: 'Department Analytics', href: '/dashboard/hr-teaching/analytics', icon: 'chart', requiredPermission: 'department_analytics' },
    { title: 'Analytics', href: '/dashboard/analytics', icon: 'chart', requiredPermission: 'view_analytics' },
  ],
  'HR_NON_TEACHING': [
    { title: 'Staff Management', href: '/dashboard/staff-management', icon: 'users', requiredPermission: 'staff_data_entry_edit' },
    { title: 'Staff Data Entry', href: '/dashboard/hr-staff/staff-entry', icon: 'document-add', requiredPermission: 'staff_data_entry_edit' },
    { title: 'Approve Staff Data', href: '/dashboard/hr-staff/approve-data', icon: 'check-circle', requiredPermission: 'approve_staff_data' },
    { title: 'Rejected Staff', href: '/dashboard/hr-non-teaching/rejected-staff', icon: 'x-circle', requiredPermission: 'approve_staff_data' },
    { title: 'Image Capture', href: '/dashboard/hr-staff/image-capture', icon: 'camera', requiredPermission: 'image_capture' },
    { title: 'Card Printing', href: '/dashboard/hr-staff/card-printing', icon: 'printer', requiredPermission: 'card_printing' },
    // { title: 'Reissue Management', href: '/dashboard/hr-staff/reissue-management', icon: 'refresh', requiredPermission: 'reissue_management' },
    { title: 'Department Analytics', href: '/dashboard/hr-staff/analytics', icon: 'chart', requiredPermission: 'department_analytics' },
    { title: 'Analytics', href: '/dashboard/analytics', icon: 'chart', requiredPermission: 'view_analytics' },
  ],
}

const departmentNames: {[key: string]: string} = {
  'ADMISSION': 'Admission Department',
  'REGISTRAR': 'Registrar Department',
  'HR_TEACHING': 'HR Teaching Staff',
  'HR_NON_TEACHING': 'HR Non-Teaching Staff',
}

export function Sidebar({ user, isOpen, onToggle }: SidebarProps) {
  const pathname = usePathname()
  const router = useRouter()
  const [isLoggingOut, setIsLoggingOut] = useState(false)
  const [userDepartments, setUserDepartments] = useState<UserDepartment[]>([])
  const [expandedDepartments, setExpandedDepartments] = useState<{[key: string]: boolean}>({})
  const [loadingDepartments, setLoadingDepartments] = useState(true)

  // Icon component for rendering SVG icons
  const Icon = ({ name, className = "w-6 h-6" }: { name: string; className?: string }) => {
    const icons: { [key: string]: JSX.Element } = {
      'dashboard': (
        <svg className={className} fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6" />
        </svg>
      ),
      'card': (
        <svg className={className} fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 6H5a2 2 0 00-2 2v9a2 2 0 002 2h14a2 2 0 002-2V8a2 2 0 00-2-2h-5m-4 0V5a2 2 0 114 0v1m-4 0a2 2 0 104 0m-5 8a2 2 0 100-4 2 2 0 000 4zm0 0c1.306 0 2.417.835 2.83 2M9 14a3.001 3.001 0 00-2.83 2M15 11h3m-3 4h2" />
        </svg>
      ),
      'users': (
        <svg className={className} fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197M13 7a4 4 0 11-8 0 4 4 0 018 0z" />
        </svg>
      ),
      'hierarchy': (
        <svg className={className} fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10" />
        </svg>
      ),
      'settings': (
        <svg className={className} fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" />
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
        </svg>
      ),
      'user-group': (
        <svg className={className} fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" />
        </svg>
      ),
      'document-add': (
        <svg className={className} fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 13h6m-3-3v6m5 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
        </svg>
      ),
      'check-circle': (
        <svg className={className} fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
        </svg>
      ),
      'x-circle': (
        <svg className={className} fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 14l2-2m0 0l2-2m-2 2l-2-2m2 2l2 2m7-2a9 9 0 11-18 0 9 9 0 0118 0z" />
        </svg>
      ),
      'camera': (
        <svg className={className} fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 9a2 2 0 012-2h.93a2 2 0 001.664-.89l.812-1.22A2 2 0 0110.07 4h3.86a2 2 0 011.664.89l.812 1.22A2 2 0 0018.07 7H19a2 2 0 012 2v9a2 2 0 01-2 2H5a2 2 0 01-2-2V9z" />
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 13a3 3 0 11-6 0 3 3 0 016 0z" />
        </svg>
      ),
      'printer': (
        <svg className={className} fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 17h2a2 2 0 002-2v-4a2 2 0 00-2-2H5a2 2 0 00-2 2v4a2 2 0 002 2h2m2 4h6a2 2 0 002-2v-4a2 2 0 00-2-2H9a2 2 0 00-2 2v4a2 2 0 002 2zm8-12V5a2 2 0 00-2-2H9a2 2 0 00-2 2v4h10z" />
        </svg>
      ),
      'refresh': (
        <svg className={className} fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
        </svg>
      ),
      'chart': (
        <svg className={className} fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
        </svg>
      ),
      'clipboard': (
        <svg className={className} fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-3 7h3m-3 4h3m-6-4h.01M9 16h.01" />
        </svg>
      ),
      'logout': (
        <svg className={className} fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
        </svg>
      ),
      'graduation': (
        <svg className={className} fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 14l9-5-9-5-9 5 9 5z" />
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 14l6.16-3.422a12.083 12.083 0 01.665 6.479A11.952 11.952 0 0012 20.055a11.952 11.952 0 00-6.824-2.998 12.078 12.078 0 01.665-6.479L12 14z" />
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 14l9-5-9-5-9 5 9 5zm0 0l6.16-3.422a12.083 12.083 0 01.665 6.479A11.952 11.952 0 0012 20.055a11.952 11.952 0 00-6.824-2.998 12.078 12.078 0 01.665-6.479L12 14zm-4 6v-7.5l4-2.222" />
        </svg>
      ),
    }
    return icons[name] || icons['dashboard']
  }

  useEffect(() => {
    fetchUserDepartments()
  }, [])

  const fetchUserDepartments = async () => {
    try {
      const token = localStorage.getItem('token')
      const response = await fetch(`${getBackendUrl()}/api/department-management/my-departments`, {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      })

      if (response.ok) {
        const data = await response.json()
        setUserDepartments(data.data || [])
        
        // If user has only one department, expand it by default
        if (data.data && data.data.length === 1) {
          setExpandedDepartments({ [data.data[0].department]: true })
        }
      }
    } catch (error) {
      console.error('Error fetching user departments:', error)
    } finally {
      setLoadingDepartments(false)
    }
  }

  const toggleDepartment = (department: string) => {
    setExpandedDepartments(prev => ({
      ...prev,
      [department]: !prev[department]
    }))
  }

  const hasPermission = (department: UserDepartment, permission: string): boolean => {
    return department.permissions[permission] === true
  }

  const handleLogout = async () => {
    setIsLoggingOut(true)
    try {
      await apiClient.logout()
      router.push('/')
    } catch (error) {
      console.error('Logout error:', error)
      // Force logout even if API call fails
      localStorage.clear()
      router.push('/')
    }
  }

  const hasAccess = (item: NavItem): boolean => {
    if (!item.roles) return true;
    const userHasAccess = item.roles.includes(user.role);
    
    // Debug logging for User Management
    if (item.title === 'User Management') {
      console.log('User Management access check:', {
        userRole: user.role,
        requiredRoles: item.roles,
        hasAccess: userHasAccess,
        userRoleType: typeof user.role,
        superAdminEnum: UserRole.SUPER_ADMIN
      });
    }
    
    return userHasAccess;
  }

  const filteredStaticNavItems = staticNavigationItems.filter(hasAccess)

  // Render department-specific navigation
  const renderDepartmentNavigation = () => {
    if (loadingDepartments) {
      return (
        <div className="px-3 py-2 text-sm text-gray-500">
          Loading departments...
        </div>
      )
    }

    if (userDepartments.length === 0) {
      return (
        <div className="px-3 py-2 text-sm text-[#b3cde0]">
          No departments assigned
        </div>
      )
    }

    // If user has only one department, show features directly
    if (userDepartments.length === 1) {
      const department = userDepartments[0]
      const features = departmentFeatures[department.department] || []
      
      return (
        <>
          {isOpen && (
            <div className="px-3 py-2 text-xs font-semibold text-[#b3cde0] uppercase tracking-wider">
              {departmentNames[department.department]}
            </div>
          )}
          {features.map((feature) => {
            if (!hasPermission(department, feature.requiredPermission)) return null
            
            const isActive = pathname === feature.href
            return (
              <Link
                key={feature.href}
                href={feature.href}
                className={`
                  group flex items-center py-3 mx-2 text-sm font-medium rounded-xl transition-all duration-200 hover:scale-105 relative
                  ${isOpen ? 'px-4' : 'px-0 justify-center'}
                  ${isActive 
                    ? 'bg-gradient-to-r from-white/20 to-[#6497b1]/30 text-white shadow-lg border-l-4 border-[#b3cde0]' 
                    : 'text-[#b3cde0] hover:bg-white/10 hover:text-white'
                  }
                `}
              >
                <div className={`${isOpen ? 'mr-3' : ''} flex-shrink-0`}>
                  <Icon name={feature.icon} />
                </div>
                {isOpen && <span className="whitespace-nowrap overflow-hidden">{feature.title}</span>}
                {/* Tooltip appears above the sidebar with 1.5s delay */}
                <span className="tooltip-delayed absolute left-1/2 -translate-x-1/2 bottom-full mb-2 px-3 py-2 bg-[#011f4b] text-white text-sm rounded-lg whitespace-nowrap z-50 shadow-xl border border-[#6497b1]">
                  {feature.title}
                </span>
              </Link>
            )
          })}
        </>
      )
    }

    // If user has multiple departments, show collapsible sections
    return (
      <>
        {isOpen && (
          <div className="px-3 py-2 text-xs font-semibold text-[#b3cde0] uppercase tracking-wider">
            My Departments
          </div>
        )}
        {userDepartments.map((department, deptIndex) => {
          const features = departmentFeatures[department.department] || []
          const isExpanded = expandedDepartments[department.department]
          
          if (!isOpen) {
            // In collapsed mode, show all features as icons with department separator
            return (
              <div key={department.department}>
                {deptIndex > 0 && (
                  <>
                  <div className="my-2 mx-4 border-t border-white/50"></div>
                  <div className="my-2 mx-4 border-t border-white/50"></div>
                  </>
                )}
                {features.map((feature) => {
                  if (!hasPermission(department, feature.requiredPermission)) return null
                  
                  const isActive = pathname === feature.href
                  return (
                    <Link
                      key={feature.href}
                      href={feature.href}
                      title={`${departmentNames[department.department]} - ${feature.title}`}
                      className={`
                        group flex items-center py-3 mx-2 text-sm font-medium rounded-xl transition-all duration-200 hover:scale-105 relative px-0 justify-center
                        ${isActive 
                          ? 'bg-gradient-to-r from-white/20 to-[#6497b1]/30 text-white shadow-lg border-l-4 border-[#b3cde0]' 
                          : 'text-[#b3cde0] hover:bg-white/10 hover:text-white'
                        }
                      `}
                    >
                      <Icon name={feature.icon} />
                      <span className="tooltip-delayed absolute left-1/2 -translate-x-1/2 bottom-full mb-2 px-3 py-2 bg-[#011f4b] text-white text-xs rounded-lg whitespace-nowrap z-50 shadow-xl border border-[#6497b1]">
                        <div className="font-semibold text-[10px] text-[#b3cde0] mb-0.5">{departmentNames[department.department]}</div>
                        {feature.title}
                      </span>
                    </Link>
                  )
                })}
              </div>
            )
          }
          
          return (
            <div key={department.department}>
              <button
                onClick={() => toggleDepartment(department.department)}
                className="w-full group flex items-center justify-between px-4 py-3 mx-2 text-sm font-medium text-[#b3cde0] hover:bg-white/10 hover:text-white rounded-xl transition-all duration-200"
              >
                <div className="flex items-center">
                  {/* <span className="mr-3 text-lg">📁</span> */}
                  {departmentNames[department.department]}
                </div>
                <span className={`transform transition-transform text-[#6497b1] ${isExpanded ? 'rotate-90' : ''}`}>
                  ▶
                </span>
              </button>
              
              {isExpanded && (
                <div className="ml-6 space-y-1">
                  {features.map((feature) => {
                    if (!hasPermission(department, feature.requiredPermission)) return null
                    
                    const isActive = pathname === feature.href
                    return (
                      <Link
                        key={feature.href}
                        href={feature.href}
                        className={`
                          group flex items-center px-4 py-3 mx-2 text-sm font-medium rounded-xl transition-all duration-200 relative
                          ${isActive 
                            ? 'bg-gradient-to-r from-white/20 to-[#6497b1]/30 text-white shadow-lg border-l-4 border-[#b3cde0]' 
                            : 'text-[#b3cde0] hover:bg-white/10 hover:text-white'
                          }
                        `}
                      >
                        <div className="mr-3 flex-shrink-0">
                          <Icon name={feature.icon} />
                        </div>
                        <span className="whitespace-nowrap overflow-hidden">{feature.title}</span>
                        {/* Tooltip appears above the sidebar with 1.5s delay */}
                        <span className="tooltip-delayed absolute left-1/2 -translate-x-1/2 bottom-full mb-2 px-3 py-2 bg-[#011f4b] text-white text-sm rounded-lg whitespace-nowrap z-50 shadow-xl border border-[#6497b1]">
                          {feature.title}
                        </span>
                      </Link>
                    )
                  })}
                </div>
              )}
            </div>
          )
        })}
      </>
    )
  }

  return (
    <>
      {/* Mobile overlay */}
      {isOpen && (
        <div 
          className="fixed inset-0 bg-black bg-opacity-50 z-20 lg:hidden"
          onClick={onToggle}
        />
      )}

      {/* Sidebar */}
      <div className={`
        fixed left-0 bg-gradient-to-b from-[#011f4b] to-[#03396c] shadow-2xl transition-all duration-300 z-30 flex flex-col
        ${isOpen ? 'w-64' : 'w-20'}
      `} style={{ top: '56px', bottom: 0 }}>
        
        {/* Toggle Button - Right side of sidebar */}
        <button
          onClick={onToggle}
          className="absolute -right-3 top-6 w-6 h-6 bg-gradient-to-r from-[#005b96] to-[#6497b1] rounded-full shadow-lg flex items-center justify-center hover:shadow-xl transition-all duration-200 hover:scale-110 z-50 border-2 border-white"
          aria-label={isOpen ? 'Collapse sidebar' : 'Expand sidebar'}
        >
          <svg 
            className={`w-3 h-3 text-white transition-transform duration-300 ${isOpen ? '' : 'rotate-180'}`}
            fill="none" 
            stroke="currentColor" 
            viewBox="0 0 24 24"
          >
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M15 19l-7-7 7-7" />
          </svg>
        </button>

        {/* Navigation */}
        <nav className="flex-1 px-2 py-4 space-y-1 overflow-y-auto overflow-x-hidden">
          {/* Static navigation items */}
          {filteredStaticNavItems.map((item) => {
            const isActive = pathname === item.href
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`
                  group flex items-center py-3 mx-2 text-sm font-medium rounded-xl transition-all duration-200 hover:scale-105 relative
                  ${isOpen ? 'px-4' : 'px-0 justify-center'}
                  ${isActive 
                    ? 'bg-gradient-to-r from-white/20 to-[#6497b1]/30 text-white shadow-lg border-l-4 border-[#b3cde0]' 
                    : 'text-[#b3cde0] hover:bg-white/10 hover:text-white'
                  }
                `}
              >
                <div className={`${isOpen ? 'mr-3' : ''} flex-shrink-0`}>
                  <Icon name={item.icon} />
                </div>
                {isOpen && <span className="whitespace-nowrap overflow-hidden">{item.title}</span>}
                {/* Tooltip appears above the sidebar with 1.5s delay */}
                <span className="tooltip-delayed absolute left-1/2 -translate-x-1/2 bottom-full mb-2 px-3 py-2 bg-[#011f4b] text-white text-sm rounded-lg whitespace-nowrap z-50 shadow-xl border border-[#6497b1]">
                  {item.title}
                </span>
              </Link>
            )
          })}
          
          {/* Department-specific navigation */}
          {(user.role !== 'superadmin') && (
            <>
              <div className="border-t border-white/20 my-4"></div>
              {renderDepartmentNavigation()}
            </>
          )}
        </nav>
      </div>
    </>
  )
}
