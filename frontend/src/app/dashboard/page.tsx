'use client'

import { useState, useEffect } from 'react'
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/Card'
import { DashboardStats } from '@/types'
import { apiClient } from '@/lib/api'
import { getApiEndpoint } from '@/lib/config'
import StudentDashboard from '@/components/dashboard/StudentDashboard'
import { StudentManagement } from '@/components/dashboard/StudentManagement'
import { FacultyManagement } from '@/components/dashboard/FacultyManagement'
import { StaffManagement } from '@/components/dashboard/StaffManagement'

interface User {
  id: string;
  role: string;
  email: string;
  employeeDetails?: {
    firstName: string;
    lastName?: string;
  };
}

interface UserDepartment {
  department: string;
  permissions: { [key: string]: boolean };
  assignedAt: string;
}

export default function DashboardPage() {
  const [stats, setStats] = useState<DashboardStats | null>(null)
  const [user, setUser] = useState<User | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [activeTab, setActiveTab] = useState<'students' | 'faculty' | 'staff'>('students')
  const [userDepartments, setUserDepartments] = useState<UserDepartment[]>([])
  const [departmentsLoaded, setDepartmentsLoaded] = useState(false)
  const [isRedirecting, setIsRedirecting] = useState(false)

  useEffect(() => {
    const initDashboard = async () => {
      console.log('Dashboard: Starting initialization');
      await fetchUserData();
      await fetchUserDepartments();
      await fetchDashboardStats();
      console.log('Dashboard: Initialization complete');
    };
    initDashboard();
  }, [])

  // Check for redirect when both user and departments are loaded
  useEffect(() => {
    console.log('=== REDIRECT USEEFFECT ===', {
      user: user,
      userRole: user?.role,
      departmentsLoaded: departmentsLoaded,
      userDepartments: userDepartments,
      userDepartmentsLength: userDepartments.length,
      isRedirecting: isRedirecting
    })
    
    if (user && departmentsLoaded && !isRedirecting) {
      console.log('User loaded:', user.role, 'Departments:', userDepartments.length);
      
      // First check if user has department permissions
      if (userDepartments.length > 0 && user.role !== 'superadmin') {
        // User has departments, redirect to management pages
        console.log('User has departments, redirecting to management page');
        redirectToManagementPage(userDepartments)
        return
      }
      
      // No department permissions - redirect card holders to My Card
      if (user.role === 'student' || user.role === 'faculty' || user.role === 'staff') {
        console.log('Redirecting card holder (no departments) to My Card page')
        setIsRedirecting(true)
        window.location.href = '/dashboard/my-card'
        return
      }
    }
  }, [user, userDepartments, departmentsLoaded])

  const fetchUserData = async () => {
    console.log('Fetching user data...');
    try {
      const token = localStorage.getItem('token');
      console.log('Token exists:', !!token);
      
      if (!token) {
        console.log('No token found, redirecting to login');
        window.location.href = '/';
        return;
      }

      // Decode JWT to get user info
      const tokenPayload = JSON.parse(atob(token.split('.')[1]));
      console.log('Token payload:', tokenPayload);
      
      // Try to fetch user details from API, fallback to token data
      try {
        const response = await apiClient.getProfile();
        console.log('API response:', response);
        if (response.success && response.data) {
          console.log('API user data:', response.data);
          setUser(response.data);
        } else {
          console.log('API response invalid, using token data');
          throw new Error('API call failed or returned no data');
        }
      } catch (apiError) {
        console.log('API call failed, using token data');
        // Fallback to token data
        const userData = {
          id: tokenPayload.userId || tokenPayload.id,
          role: tokenPayload.role,
          email: tokenPayload.email || ''
        };
        console.log('Setting user from token:', userData);
        setUser(userData);
      }
    } catch (error) {
      console.error('Error fetching user data:', error);
      // Set user from token even if there's an error, don't redirect
      try {
        const token = localStorage.getItem('token');
        if (token) {
          const tokenPayload = JSON.parse(atob(token.split('.')[1]));
          const userData = {
            id: tokenPayload.userId || tokenPayload.id,
            role: tokenPayload.role,
            email: tokenPayload.email || ''
          };
          console.log('Error recovery: Setting user from token:', userData);
          setUser(userData);
        } else {
          console.log('No token in error recovery, redirecting');
          window.location.href = '/';
        }
      } catch (innerError) {
        console.error('Inner error:', innerError);
        window.location.href = '/';
      }
    } finally {
      console.log('Setting isLoading to false');
      setIsLoading(false);
    }
  };

  const fetchDashboardStats = async () => {
    try {
      const response = await apiClient.getDashboardStats()
      if (response.success) {
        setStats(response.data)
      }
    } catch (error) {
      console.error('Error fetching dashboard stats:', error)
      // Set default stats if API fails
      setStats({
        totalCards: 0,
        pendingApprovals: 0,
        reissueRequests: 0,
        activeUsers: 0
      })
    }
  }

  const fetchUserDepartments = async () => {
    try {
      const token = localStorage.getItem('token')
      const response = await fetch(getApiEndpoint('department-management/my-departments'), {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      })

      if (response.ok) {
        const data = await response.json()
        const departments = data.data || []
        console.log('Fetched departments:', departments)
        setUserDepartments(departments)
      }
    } catch (error) {
      console.error('Error fetching user departments:', error)
    } finally {
      setDepartmentsLoaded(true)
      console.log('Departments loaded flag set to true')
    }
  }

  const redirectToManagementPage = (departments: UserDepartment[]) => {
    if (isRedirecting) return
    
    console.log('redirectToManagementPage called with departments:', departments)
    setIsRedirecting(true)

    // Check departments in priority order
    const admissionDept = departments.find(d => d.department === 'ADMISSION')
    const registrarDept = departments.find(d => d.department === 'REGISTRAR')
    const hrTeachingDept = departments.find(d => d.department === 'HR_TEACHING')
    const hrNonTeachingDept = departments.find(d => d.department === 'HR_NON_TEACHING')

    console.log('Department checks:', {
      admission: !!admissionDept,
      registrar: !!registrarDept,
      hrTeaching: !!hrTeachingDept,
      hrNonTeaching: !!hrNonTeachingDept
    })

    // Redirect based on department
    if (admissionDept || registrarDept) {
      // Both Admission and Registrar manage students
      console.log('Redirecting to Student Management')
      window.location.href = '/dashboard/student-management'
    } else if (hrTeachingDept) {
      // HR Teaching manages faculty
      console.log('Redirecting to Faculty Management')
      window.location.href = '/dashboard/faculty-management'
    } else if (hrNonTeachingDept) {
      // HR Non-Teaching manages staff
      console.log('Redirecting to Staff Management')
      window.location.href = '/dashboard/staff-management'
    } else {
      // No matching department, allow to stay on dashboard
      setIsRedirecting(false)
    }
  }

  // Show loading state
  if (isLoading || !user || !departmentsLoaded || isRedirecting) {
    console.log('Showing loading state - isLoading:', isLoading, 'user:', user, 'departmentsLoaded:', departmentsLoaded);
    return (
      <div className="space-y-8 p-6">
        <div className="animate-pulse">
          <div className="h-12 bg-gradient-to-r from-[#b3cde0] to-[#6497b1] rounded-xl w-2/3 mb-8"></div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            {[...Array(4)].map((_, i) => (
              <div key={i} className="h-40 bg-white/50 backdrop-blur-sm rounded-2xl shadow-lg border border-[#b3cde0]/30"></div>
            ))}
          </div>
        </div>
      </div>
    )
  }

  console.log('Rendering dashboard for user role:', user.role);

  // Redirect card holders WITHOUT departments to My Card page (safety check - only after departments loaded)
  if ((user.role === 'student' || user.role === 'faculty' || user.role === 'staff') && departmentsLoaded && userDepartments.length === 0) {
    console.log('Card holder detected with no departments, should redirect to My Card');
    if (!isRedirecting) {
      setIsRedirecting(true)
      window.location.href = '/dashboard/my-card'
    }
    return (
      <div className="space-y-8 p-6">
        <div className="flex items-center justify-center h-96">
          <div className="text-center">
            <div className="inline-block animate-spin rounded-full h-16 w-16 border-4 border-[#6497b1] border-t-[#005b96] mb-4"></div>
            <p className="text-[#03396c] font-semibold text-lg">Redirecting to your card...</p>
          </div>
        </div>
      </div>
    )
  }

  console.log('Rendering admin dashboard');

  // Show admin dashboard for other roles
  return (
    <div className="space-y-8">
      {/* Welcome Section */}
      

     

      {/* ...existing code... (removed Recent Activity and Quick Actions sections) */}

      {/* Super Admin Management Section - Only visible for superadmin */}
      {user.role === 'superadmin' && (
        <div className="mt-8">
          <div className="bg-white/90 backdrop-blur-sm rounded-3xl shadow-2xl border border-[#b3cde0]/30 overflow-hidden">
            

            {/* Tabs */}
            <div className="bg-gradient-to-r from-[#b3cde0]/20 to-[#6497b1]/10 border-b border-[#b3cde0]/30">
              <div className="flex space-x-1 p-2">
                <button
                  onClick={() => setActiveTab('students')}
                  className={`flex-1 py-3 px-6 rounded-xl font-semibold transition-all duration-300 ${
                    activeTab === 'students'
                      ? 'bg-gradient-to-r from-[#011f4b] to-[#005b96] text-white shadow-lg transform scale-105'
                      : 'bg-white/50 text-[#03396c] hover:bg-white/80 hover:shadow-md'
                  }`}
                >
                  <div className="flex items-center justify-center space-x-2">
                    <span className="text-xl">🎓</span>
                    <span>Student Management</span>
                  </div>
                </button>
                <button
                  onClick={() => setActiveTab('faculty')}
                  className={`flex-1 py-3 px-6 rounded-xl font-semibold transition-all duration-300 ${
                    activeTab === 'faculty'
                      ? 'bg-gradient-to-r from-[#011f4b] to-[#005b96] text-white shadow-lg transform scale-105'
                      : 'bg-white/50 text-[#03396c] hover:bg-white/80 hover:shadow-md'
                  }`}
                >
                  <div className="flex items-center justify-center space-x-2">
                    <span className="text-xl">👨‍🏫</span>
                    <span>Faculty Management</span>
                  </div>
                </button>
                <button
                  onClick={() => setActiveTab('staff')}
                  className={`flex-1 py-3 px-6 rounded-xl font-semibold transition-all duration-300 ${
                    activeTab === 'staff'
                      ? 'bg-gradient-to-r from-[#011f4b] to-[#005b96] text-white shadow-lg transform scale-105'
                      : 'bg-white/50 text-[#03396c] hover:bg-white/80 hover:shadow-md'
                  }`}
                >
                  <div className="flex items-center justify-center space-x-2">
                    <span className="text-xl">👥</span>
                    <span>Staff Management</span>
                  </div>
                </button>
              </div>
            </div>

            {/* Tab Content */}
            <div className="bg-gradient-to-br from-[#f6fbff] to-white">
              {activeTab === 'students' && (
                <div className="animate-fade-in">
                  <StudentManagement />
                </div>
              )}
              {activeTab === 'faculty' && (
                <div className="animate-fade-in">
                  <FacultyManagement />
                </div>
              )}
              {activeTab === 'staff' && (
                <div className="animate-fade-in">
                  <StaffManagement />
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  )
}