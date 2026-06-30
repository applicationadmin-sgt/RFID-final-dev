'use client';

import React, { useState, useEffect } from 'react';
import { getApiEndpoint, getBackendUrl } from '@/lib/config';

interface Faculty {
  id: string;
  facultyName: string;
  facultyCode: string;
}

interface Department {
  id: string;
  departmentName: string;
  departmentCode: string;
  facultyId: string;
}

interface Program {
  id: string;
  programName: string;
  programCode: string;
  departmentId: string;
}

interface CreateUserFormData {
  uid: string;
  email: string;
  password?: string;
  confirmPassword?: string;
  role: string;
  firstName: string;
  middleName: string;
  lastName: string;
  phone: string;
  // Student-specific fields
  registrationNo: string;
  facultyId: string;
  departmentId: string;
  programId: string;
  // Faculty/Staff-specific fields
  employeeId: string;
  designation: string;
  address: string;
  bloodGroup: string;
  joiningDate: string;
}

const initialFormData: CreateUserFormData = {
  uid: '',
  email: '',
  // password and confirmPassword removed for student
  role: '',
  firstName: '',
  middleName: '',
  lastName: '',
  phone: '',
  // Student-specific fields
  registrationNo: '',
  facultyId: '',
  departmentId: '',
  programId: '',
  // Faculty/Staff-specific fields
  employeeId: '',
  designation: '',
  address: '',
  bloodGroup: '',
  joiningDate: new Date().toISOString().split('T')[0]
};

export default function UserManagement() {
  const [formData, setFormData] = useState<CreateUserFormData>(initialFormData);
  const [loading, setLoading] = useState(false);
  const [formVisible, setFormVisible] = useState(false);
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [generatingUid, setGeneratingUid] = useState(false);
  const [generatingPassword, setGeneratingPassword] = useState(false);
  const [currentUserRole, setCurrentUserRole] = useState<string>('');
  const [currentUserId, setCurrentUserId] = useState<string>('');
  const [showingUsers, setShowingUsers] = useState(false);
  
  // Student-specific states
  const [faculties, setFaculties] = useState<Faculty[]>([]);
  const [departments, setDepartments] = useState<Department[]>([]);
  const [programs, setPrograms] = useState<Program[]>([]);

  useEffect(() => {
    // Debug: Check current user role
    const userData = localStorage.getItem('user');
    if (userData) {
      const user = JSON.parse(userData);
      console.log('Current user role:', user.role);
      setCurrentUserRole(user.role);
      setCurrentUserId(user.id || user.uid || '');
    }
  }, []);

  // Fetch faculties when role is student
  useEffect(() => {
    if (formData.role === 'student') {
      fetchFaculties();
    }
  }, [formData.role]);

  // Fetch departments when faculty changes
  useEffect(() => {
    if (formData.role === 'student' && formData.facultyId) {
      fetchDepartments(formData.facultyId);
    }
  }, [formData.role, formData.facultyId]);

  // Fetch programs when department changes
  useEffect(() => {
    if (formData.role === 'student' && formData.departmentId) {
      fetchPrograms(formData.departmentId);
    }
  }, [formData.role, formData.departmentId]);

  const fetchFaculties = async () => {
    try {
      const token = localStorage.getItem('token');
      const response = await fetch(getApiEndpoint('/hierarchy/faculties/simple?limit=100&isActive=true'), {
        headers: { 
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });
      if (response.ok) {
        const result = await response.json();
        if (result.success) {
          setFaculties(result.data.faculties || []);
        }
      }
    } catch (error) {
      console.error('Error fetching faculties:', error);
    }
  };

  const fetchDepartments = async (facultyId: string) => {
    try {
      const token = localStorage.getItem('token');
      const response = await fetch(getApiEndpoint(`/hierarchy/departments/simple?facultyId=${facultyId}&limit=100&isActive=true`), {
        headers: { 
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });
      if (response.ok) {
        const result = await response.json();
        if (result.success) {
          setDepartments(result.data.departments || []);
        }
      }
    } catch (error) {
      console.error('Error fetching departments:', error);
    }
  };

  const fetchPrograms = async (departmentId: string) => {
    try {
      const token = localStorage.getItem('token');
      const response = await fetch(getApiEndpoint(`/hierarchy/programs?departmentId=${departmentId}&limit=100&isActive=true`), {
        headers: { 
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });
      if (response.ok) {
        const result = await response.json();
        if (result.success) {
          setPrograms(result.data.programs || []);
        }
      }
    } catch (error) {
      console.error('Error fetching programs:', error);
    }
  };

  const showMessage = (type: 'success' | 'error', text: string, showAlert: boolean = false) => {
    setMessage({ type, text });
    setTimeout(() => setMessage(null), 5000);
    // Show browser alert for errors if requested
    if (showAlert && type === 'error') {
      alert(`Error: ${text}`);
    }
  };

  const checkPhoneUniqueness = async (phone: string): Promise<boolean> => {
    try {
      const token = localStorage.getItem('token');
      const response = await fetch(`${getBackendUrl()}/api/user-management/check-phone?phone=${encodeURIComponent(phone)}`, {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });
      
      if (response.ok) {
        const data = await response.json();
        return !data.exists; // Return true if phone is unique (doesn't exist)
      }
      return true; // If API fails, allow submission
    } catch (error) {
      console.error('Error checking phone uniqueness:', error);
      return true; // If check fails, allow submission
    }
  };

  const generateUID = async () => {
    setGeneratingUid(true);
    try {
      const token = localStorage.getItem('token');
      console.log('Generating UID...');
      console.log('Token available:', !!token);
      
      const response = await fetch(getApiEndpoint('/user-management/generate-uid'), {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({})
      });

      console.log('UID generation response status:', response.status);
      
      if (response.ok) {
        const data = await response.json();
        console.log('UID generation response data:', data);
        setFormData(prev => ({ ...prev, uid: data.uid }));
        showMessage('success', `Generated UID: ${data.uid}`);
      } else {
        const errorData = await response.json();
        console.error('UID generation error:', errorData);
        showMessage('error', errorData.error || 'Failed to generate UID');
      }
    } catch (error) {
      console.error('Error generating UID:', error);
      showMessage('error', 'Failed to generate UID. Please check if backend is running.');
    } finally {
      setGeneratingUid(false);
    }
  };

  const generatePassword = () => {
    setGeneratingPassword(true);
    // Generate a secure random password
    const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789@#$%&*';
    const length = 12;
    let password = '';
    
    // Ensure at least one character from each category
    const uppercase = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
    const lowercase = 'abcdefghijklmnopqrstuvwxyz';
    const numbers = '0123456789';
    const special = '@#$%&*';
    
    password += uppercase[Math.floor(Math.random() * uppercase.length)];
    password += lowercase[Math.floor(Math.random() * lowercase.length)];
    password += numbers[Math.floor(Math.random() * numbers.length)];
    password += special[Math.floor(Math.random() * special.length)];
    
    // Fill the rest randomly
    for (let i = 4; i < length; i++) {
      password += chars[Math.floor(Math.random() * chars.length)];
    }
    
    // Shuffle the password
    password = password.split('').sort(() => Math.random() - 0.5).join('');
    
    setFormData(prev => ({ 
      ...prev, 
      password: password,
      confirmPassword: password 
    }));
    showMessage('success', `Generated secure password: ${password}`);
    setGeneratingPassword(false);
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    
    // Special handling for faculty and department changes to reset dependent fields
    if (name === 'facultyId') {
      setFormData(prev => ({
        ...prev,
        [name]: value,
        departmentId: '',
        programId: ''
      }));
    } else if (name === 'departmentId') {
      setFormData(prev => ({
        ...prev,
        [name]: value,
        programId: ''
      }));
    } else {
      setFormData(prev => ({
        ...prev,
        [name]: value
      }));
    }
  };

  const validateForm = async (): Promise<boolean> => {
    if (!formData.role) {
      showMessage('error', 'Role is required');
      return false;
    }
    
    // Superadmin-specific validation
    if (formData.role === 'superadmin') {
      if (!formData.email.trim()) {
        showMessage('error', 'Email is required for superadmin');
        return false;
      }
      if (!formData.phone.trim()) {
        showMessage('error', 'Phone number is required for superadmin');
        return false;
      }
      // Combined name length validation
      const superCombinedName = [formData.firstName, formData.middleName, formData.lastName].filter(Boolean).join(' ');
      if (superCombinedName.length > 26) {
        showMessage('error', 'Combined name (first + middle + last) must not exceed 26 characters');
        return false;
      }
      // Email length validation
      if (formData.email.trim().length > 50) {
        showMessage('error', 'Email must not exceed 50 characters');
        return false;
      }
      // Email validation
      if (!formData.email.includes('@')) {
        showMessage('error', 'Please provide a valid email address');
        return false;
      }
      // Phone validation
      if (!/^\d{10}$/.test(formData.phone)) {
        showMessage('error', 'Phone number must be exactly 10 digits');
        return false;
      }
      // Check phone uniqueness
      const isPhoneUnique = await checkPhoneUniqueness(formData.phone);
      if (!isPhoneUnique) {
        showMessage('error', 'Phone number already exists. Please use a different phone number');
        return false;
      }
      return true;
    }
    
    if (!formData.firstName.trim()) {
      showMessage('error', 'First name is required');
      return false;
    }

    // Combined name length validation for all non-superadmin roles
    const combinedName = [formData.firstName, formData.middleName, formData.lastName].filter(Boolean).join(' ');
    if (combinedName.length > 26) {
      showMessage('error', 'Combined name (first + middle + last) must not exceed 26 characters');
      return false;
    }
    
    // Student-specific validation
    if (formData.role === 'student') {
      if (!formData.registrationNo.trim()) {
        showMessage('error', 'Registration number is required for students');
        return false;
      }
      if (!/^\d+$/.test(formData.registrationNo.trim())) {
        showMessage('error', 'Registration number must contain numbers only');
        return false;
      }
      if (!formData.email.trim()) {
        showMessage('error', 'Email is required for students');
        return false;
      }
      if (formData.email.trim().length > 50) {
        showMessage('error', 'Email must not exceed 50 characters');
        return false;
      }
      if (!formData.phone.trim()) {
        showMessage('error', 'Phone number is required for students');
        return false;
      }
      if (!formData.facultyId) {
        showMessage('error', 'Faculty is required for students');
        return false;
      }
      if (!formData.departmentId) {
        showMessage('error', 'Department is required for students');
        return false;
      }
      if (!formData.programId) {
        showMessage('error', 'Program is required for students');
        return false;
      }
      
      // Email validation
      if (!formData.email.includes('@')) {
        showMessage('error', 'Please provide a valid email address');
        return false;
      }
      
      // Phone validation
      if (!/^\d{10}$/.test(formData.phone)) {
        showMessage('error', 'Phone number must be exactly 10 digits');
        return false;
      }
      
      // Check phone uniqueness
      const isPhoneUnique = await checkPhoneUniqueness(formData.phone);
      if (!isPhoneUnique) {
        showMessage('error', 'Phone number already exists. Please use a different phone number');
        return false;
      }
    }
    // Faculty-specific validation
    else if (formData.role === 'faculty' || formData.role === 'staff') {
      if (!formData.email.trim()) {
        showMessage('error', 'Email is required');
        return false;
      }
      if (formData.email.trim().length > 50) {
        showMessage('error', 'Email must not exceed 50 characters');
        return false;
      }
      if (!formData.employeeId.trim()) {
        // employeeId validation handled below, but add numeric check here if provided
      }
      if (formData.employeeId.trim() && !/^\d+$/.test(formData.employeeId.trim())) {
        showMessage('error', 'Employee ID must contain numbers only');
        return false;
      }
      if (!formData.phone.trim()) {
        showMessage('error', 'Phone number is required');
        return false;
      }
      // Phone validation
      if (!/^\d{10}$/.test(formData.phone)) {
        showMessage('error', 'Phone number must be exactly 10 digits');
        return false;
      }
      
      // Check phone uniqueness
      const isPhoneUnique = await checkPhoneUniqueness(formData.phone);
      if (!isPhoneUnique) {
        showMessage('error', 'Phone number already exists. Please use a different phone number');
        return false;
      }
    }

    return true;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!(await validateForm())) return;

    setLoading(true);
    
    try {
      const token = localStorage.getItem('token');
      
      // Superadmin creation
      if (formData.role === 'superadmin') {
        const superadminData = {
          email: formData.email.trim(),
          phone: formData.phone.trim(),
          role: 'superadmin',
          ...(formData.firstName.trim() && { firstName: formData.firstName.trim() }),
          ...(formData.middleName.trim() && { middleName: formData.middleName.trim() }),
          ...(formData.lastName.trim() && { lastName: formData.lastName.trim() })
        };

        console.log('Submitting superadmin data:', superadminData);

        const response = await fetch(`${getBackendUrl()}/api/user-management/create`, {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${token}`,
            'Content-Type': 'application/json'
          },
          body: JSON.stringify(superadminData)
        });

        const data = await response.json();

        if (response.ok) {
          showMessage('success', 'Superadmin created successfully! Initial password is set to phone number.');
          setFormData(initialFormData);
          setFormVisible(false);
        } else {
          const errorMsg = data.error || data.message || data.details || 'Failed to create superadmin';
          showMessage('error', errorMsg, true);
        }
      } else if (formData.role === 'student') {
        // Redirect to student creation endpoint which requires approval
        const studentData = {
          firstName: formData.firstName.trim(),
          middleName: formData.middleName.trim() || '',
          lastName: formData.lastName.trim() || '',
          registrationNo: formData.registrationNo.trim(),
          phone: formData.phone.trim(),
          email: formData.email.trim(),
          address: formData.address.trim(),
          bloodGroup: formData.bloodGroup,
          facultyId: formData.facultyId,
          departmentId: formData.departmentId,
          programId: formData.programId
        };

        console.log('Submitting student data:', studentData);

        const response = await fetch(`${getBackendUrl()}/api/students`, {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${token}`,
            'Content-Type': 'application/json'
          },
          body: JSON.stringify(studentData)
        });

        const data = await response.json();

        if (response.ok) {
          showMessage('success', 'Student created successfully! The student will need approval before activation.');
          setFormData(initialFormData);
          setFormVisible(false);
        } else {
          const errorMsg = data.error || data.message || data.details || 'Failed to create student';
          showMessage('error', errorMsg, true);
        }
      } else if (formData.role === 'faculty') {
        // For faculty, use the faculty endpoint with all fields
        const facultyData = {
          firstName: formData.firstName.trim(),
          lastName: formData.lastName.trim() || '',
          empId: formData.employeeId.trim(),
          email: formData.email.trim(),
          phone: formData.phone.trim(),
          designation: formData.designation,
          address: formData.address.trim(),
          bloodGroup: formData.bloodGroup
        };

        const response = await fetch(`${getBackendUrl()}/api/faculty`, {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${token}`,
            'Content-Type': 'application/json'
          },
          body: JSON.stringify(facultyData)
        });

        const data = await response.json();

        if (response.ok) {
          showMessage('success', 'Faculty created successfully!');
          setFormData(initialFormData);
          setFormVisible(false);
        } else {
          const errorMsg = data.error || data.message || data.details || 'Failed to create faculty';
          showMessage('error', errorMsg, true);
        }
      } else if (formData.role === 'staff') {
        // For staff, use the staff endpoint with all fields
        const staffData = {
          firstName: formData.firstName.trim(),
          lastName: formData.lastName.trim() || '',
          empId: formData.employeeId.trim(),
          email: formData.email.trim(),
          phone: formData.phone.trim(),
          designation: formData.designation,
          address: formData.address.trim(),
          bloodGroup: formData.bloodGroup
        };

        const response = await fetch(`${getBackendUrl()}/api/staff`, {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${token}`,
            'Content-Type': 'application/json'
          },
          body: JSON.stringify(staffData)
        });

        const data = await response.json();

        if (response.ok) {
          showMessage('success', 'Staff created successfully!');
          setFormData(initialFormData);
          setFormVisible(false);
        } else {
          const errorMsg = data.error || data.message || data.details || 'Failed to create staff';
          showMessage('error', errorMsg, true);
        }
      } else {
        // For other roles, use the user-management endpoint
        const submitData = {
          uid: formData.uid.trim(),
          email: formData.email.trim() || undefined,
          password: formData.password || undefined,
          role: formData.role,
          firstName: formData.firstName.trim(),
          lastName: formData.lastName.trim() || undefined,
          phone: formData.phone.trim() || undefined
        };

        const response = await fetch(`${getBackendUrl()}/api/user-management/create`, {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${token}`,
            'Content-Type': 'application/json'
          },
          body: JSON.stringify(submitData)
        });

        const data = await response.json();

        if (response.ok) {
          showMessage('success', 'User created successfully!');
          setFormData(initialFormData);
          setFormVisible(false);
        } else {
          const errorMsg = data.error || data.message || data.details || 'Failed to create user';
          showMessage('error', errorMsg, true);
        }
      }
    } catch (error: any) {
      console.error('Error creating user:', error);
      const errorMsg = error?.message || 'Failed to create user. Please check your connection and try again.';
      showMessage('error', errorMsg, true);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-[#b3cde0]/20 via-[#f8fafc] to-[#e2e8f0] space-y-8">
      {/* Header */}
      <div className="bg-gradient-to-r from-[#011f4b] to-[#005b96] rounded-2xl p-8 text-white shadow-2xl">
        <div className="flex items-center space-x-4">
          <div className="w-16 h-16 bg-white/20 rounded-2xl flex items-center justify-center backdrop-blur-sm">
            <svg className="w-9 h-9 text-white" fill="currentColor" viewBox="0 0 20 20">
              <path d="M9 6a3 3 0 11-6 0 3 3 0 016 0zM17 6a3 3 0 11-6 0 3 3 0 016 0zM12.93 17c.046-.327.07-.66.07-1a6.97 6.97 0 00-1.5-4.33A5 5 0 0119 16v1h-6.07zM6 11a5 5 0 015 5v1H1v-1a5 5 0 015-5z" />
            </svg>
          </div>
          <div>
            <h1 className="text-4xl font-bold mb-2">User Management</h1>
            <p className="text-[#b3cde0] text-lg">Create and manage system userss</p>
          </div>
        </div>
      </div>

      {formVisible && (
        <div className="bg-white/80 backdrop-blur-sm rounded-2xl shadow-2xl border border-[#b3cde0]/30 p-8">
          <div className="flex items-center mb-6">
            <div className="w-12 h-12 bg-gradient-to-r from-[#005b96] to-[#6497b1] rounded-xl flex items-center justify-center mr-4">
              <span className="text-white text-xl">✨</span>
            </div>
            <h3 className="text-2xl font-bold text-[#011f4b]">Create New User</h3>
          </div>
          
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* Role */}
              <div>
                <label htmlFor="role" className="block text-sm font-semibold text-[#011f4b] mb-2">
                  Role *
                </label>
                <select
                  id="role"
                  name="role"
                  value={formData.role}
                  onChange={handleInputChange}
                  className="w-full border border-[#b3cde0]/50 rounded-xl px-4 py-3 focus:ring-2 focus:ring-[#005b96] focus:border-[#005b96] transition-all duration-200"
                  required
                >
                  <option value="">Select a role</option>
                  {/* <option value="superadmin">Superadmin</option> */}
                  <option value="staff">Staff</option>
                  <option value="faculty">Faculty</option>
                  <option value="student">Student</option>
                </select>
              </div>

              {/* Superadmin fields */}
              {formData.role === 'superadmin' && (
                <>
                  {/* First Name */}
                  <div>
                    <label htmlFor="firstName" className="block text-sm font-semibold text-[#011f4b] mb-2">
                      First Name
                    </label>
                    <input
                      type="text"
                      id="firstName"
                      name="firstName"
                      value={formData.firstName}
                      onChange={handleInputChange}
                      className="w-full border border-[#b3cde0]/50 rounded-xl px-4 py-3 focus:ring-2 focus:ring-[#005b96] focus:border-[#005b96] transition-all duration-200"
                    />
                  </div>

                  {/* Middle Name */}
                  <div>
                    <label htmlFor="middleName" className="block text-sm font-semibold text-[#011f4b] mb-2">
                      Middle Name
                    </label>
                    <input
                      type="text"
                      id="middleName"
                      name="middleName"
                      value={formData.middleName}
                      onChange={handleInputChange}
                      className="w-full border border-[#b3cde0]/50 rounded-xl px-4 py-3 focus:ring-2 focus:ring-[#005b96] focus:border-[#005b96] transition-all duration-200"
                    />
                  </div>

                  {/* Last Name */}
                  <div>
                    <label htmlFor="lastName" className="block text-sm font-semibold text-[#011f4b] mb-2">
                      Last Name
                    </label>
                    <input
                      type="text"
                      id="lastName"
                      name="lastName"
                      value={formData.lastName}
                      onChange={handleInputChange}
                      className="w-full border border-[#b3cde0]/50 rounded-xl px-4 py-3 focus:ring-2 focus:ring-[#005b96] focus:border-[#005b96] transition-all duration-200"
                    />
                  </div>

                  {/* Email */}
                  <div>
                    <label htmlFor="email" className="block text-sm font-semibold text-[#011f4b] mb-2">
                      Email <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="email"
                      id="email"
                      name="email"
                      value={formData.email}
                      onChange={handleInputChange}
                      className="w-full border border-[#b3cde0]/50 rounded-xl px-4 py-3 focus:ring-2 focus:ring-[#005b96] focus:border-[#005b96] transition-all duration-200"
                      placeholder="Enter email address"
                      required
                    />
                  </div>

                  {/* Phone */}
                  <div>
                    <label htmlFor="phone" className="block text-sm font-semibold text-[#011f4b] mb-2">
                      Phone <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="tel"
                      id="phone"
                      name="phone"
                      value={formData.phone}
                      onChange={handleInputChange}
                      className="w-full border border-[#b3cde0]/50 rounded-xl px-4 py-3 focus:ring-2 focus:ring-[#005b96] focus:border-[#005b96] transition-all duration-200"
                      placeholder="Enter 10-digit phone number"
                      required
                    />
                    <p className="text-sm text-gray-600 mt-1">Phone number will be used as the initial password</p>
                  </div>
                </>
              )}

              {/* For non-superadmin roles, show name fields */}
              {formData.role !== 'superadmin' && formData.role !== '' && (
                <>
                  {/* First Name */}
                  <div>
                    <label htmlFor="firstName" className="block text-sm font-semibold text-[#011f4b] mb-2">
                      First Name *
                    </label>
                    <input
                      type="text"
                      id="firstName"
                      name="firstName"
                      value={formData.firstName}
                      onChange={handleInputChange}
                      className="w-full border border-[#b3cde0]/50 rounded-xl px-4 py-3 focus:ring-2 focus:ring-[#005b96] focus:border-[#005b96] transition-all duration-200"
                      required
                    />
                  </div>

                  {/* Middle Name */}
                  <div>
                    <label htmlFor="middleName" className="block text-sm font-semibold text-[#011f4b] mb-2">
                      Middle Name
                    </label>
                    <input
                      type="text"
                      id="middleName"
                      name="middleName"
                      value={formData.middleName}
                      onChange={handleInputChange}
                      className="w-full border border-[#b3cde0]/50 rounded-xl px-4 py-3 focus:ring-2 focus:ring-[#005b96] focus:border-[#005b96] transition-all duration-200"
                    />
                  </div>

                  {/* Last Name */}
                  <div>
                    <label htmlFor="lastName" className="block text-sm font-semibold text-[#011f4b] mb-2">
                      Last Name
                    </label>
                    <input
                      type="text"
                      id="lastName"
                      name="lastName"
                      value={formData.lastName}
                      onChange={handleInputChange}
                      className="w-full border border-[#b3cde0]/50 rounded-xl px-4 py-3 focus:ring-2 focus:ring-[#005b96] focus:border-[#005b96] transition-all duration-200"
                    />
                  </div>
                </>
              )}

              {/* Email for non-superadmin, non-student roles */}
              {formData.role !== 'superadmin' && formData.role !== 'student' && formData.role !== '' && (
                <div>
                  <label htmlFor="email" className="block text-sm font-semibold text-[#011f4b] mb-2">
                    Email
                  </label>
                  <input
                    type="email"
                    id="email"
                    name="email"
                    value={formData.email}
                    onChange={handleInputChange}
                    className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                  />
                </div>
              )}

              {/* Phone for non-superadmin, non-student roles */}
              {formData.role !== 'superadmin' && formData.role !== 'student' && formData.role !== '' && (
                <div>
                  <label htmlFor="phone" className="block text-sm font-medium text-gray-700 mb-1">
                    Phone
                  </label>
                  <input
                    type="tel"
                    id="phone"
                    name="phone"
                    value={formData.phone}
                    onChange={handleInputChange}
                    className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                  />
                </div>
              )}

              {/* Student-specific fields */}
              {formData.role === 'student' && (
                <>
                  {/* Email */}
                  <div>
                    <label htmlFor="email" className="block text-sm font-semibold text-[#011f4b] mb-2">
                      Email <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="email"
                      id="email"
                      name="email"
                      value={formData.email}
                      onChange={handleInputChange}
                      className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                      required
                    />
                  </div>

                  {/* Phone */}
                  <div>
                    <label htmlFor="phone" className="block text-sm font-medium text-gray-700 mb-1">
                      Phone <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="tel"
                      id="phone"
                      name="phone"
                      value={formData.phone}
                      onChange={handleInputChange}
                      className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                      required
                    />
                  </div>

                  {/* Registration Number */}
                  <div>
                    <label htmlFor="registrationNo" className="block text-sm font-medium text-gray-700 mb-1">
                      Registration Number <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="text"
                      id="registrationNo"
                      name="registrationNo"
                      value={formData.registrationNo}
                      onChange={e => {
                        const numericVal = e.target.value.replace(/\D/g, '');
                        setFormData(prev => ({ ...prev, registrationNo: numericVal }));
                      }}
                      inputMode="numeric"
                      pattern="[0-9]*"
                      className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                      required
                    />
                  </div>

                  {/* Faculty */}
                  <div>
                    <label htmlFor="facultyId" className="block text-sm font-medium text-gray-700 mb-1">
                      Faculty <span className="text-red-500">*</span>
                    </label>
                    <select
                      id="facultyId"
                      name="facultyId"
                      value={formData.facultyId}
                      onChange={handleInputChange}
                      className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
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

                  {/* Department */}
                  <div>
                    <label htmlFor="departmentId" className="block text-sm font-medium text-gray-700 mb-1">
                      Department <span className="text-red-500">*</span>
                    </label>
                    <select
                      id="departmentId"
                      name="departmentId"
                      value={formData.departmentId}
                      onChange={handleInputChange}
                      className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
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

                  {/* Program */}
                  <div>
                    <label htmlFor="programId" className="block text-sm font-medium text-gray-700 mb-1">
                      Program <span className="text-red-500">*</span>
                    </label>
                    <select
                      id="programId"
                      name="programId"
                      value={formData.programId}
                      onChange={handleInputChange}
                      className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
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

                  {/* Address */}
                  <div className="md:col-span-2">
                    <label htmlFor="address" className="block text-sm font-semibold text-[#011f4b] mb-2">
                      Address <span className="text-red-500">*</span>
                      <span className="text-xs text-gray-500 font-normal ml-2">({formData.address.length}/100)</span>
                    </label>
                    <textarea
                      id="address"
                      name="address"
                      value={formData.address}
                      onChange={e => setFormData(prev => ({ ...prev, address: e.target.value.slice(0, 100) }))}
                      maxLength={100}
                      className="w-full border border-[#b3cde0]/50 rounded-xl px-4 py-3 focus:ring-2 focus:ring-[#005b96] focus:border-[#005b96] transition-all duration-200 min-h-[100px]"
                      placeholder="Enter complete address"
                      required
                    />
                  </div>

                  {/* Blood Group */}
                  <div>
                    <label htmlFor="bloodGroup" className="block text-sm font-semibold text-[#011f4b] mb-2">
                      Blood Group <span className="text-red-500">*</span>
                    </label>
                    <select
                      id="bloodGroup"
                      name="bloodGroup"
                      value={formData.bloodGroup}
                      onChange={handleInputChange}
                      className="w-full border border-[#b3cde0]/50 rounded-xl px-4 py-3 focus:ring-2 focus:ring-[#005b96] focus:border-[#005b96] transition-all duration-200 bg-white"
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
                </>
              )}

              {/* Faculty-specific fields */}
              {formData.role === 'faculty' && (
                <>
                  {/* Employee ID */}
                  <div>
                    <label htmlFor="employeeId" className="block text-sm font-semibold text-[#011f4b] mb-2">
                      Employee ID <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="text"
                      id="employeeId"
                      name="employeeId"
                      value={formData.employeeId}
                      onChange={e => {
                        const numericVal = e.target.value.replace(/\D/g, '');
                        setFormData(prev => ({ ...prev, employeeId: numericVal }));
                      }}
                      inputMode="numeric"
                      pattern="[0-9]*"
                      className="w-full border border-[#b3cde0]/50 rounded-xl px-4 py-3 focus:ring-2 focus:ring-[#005b96] focus:border-[#005b96] transition-all duration-200"
                      placeholder="Enter employee ID"
                      required
                    />
                  </div>

                  {/* Designation */}
                  <div>
                    <label htmlFor="designation" className="block text-sm font-semibold text-[#011f4b] mb-2">
                      Designation
                    </label>
                    <select
                      id="designation"
                      name="designation"
                      value={formData.designation}
                      onChange={handleInputChange}
                      className="w-full border border-[#b3cde0]/50 rounded-xl px-4 py-3 focus:ring-2 focus:ring-[#005b96] focus:border-[#005b96] transition-all duration-200 bg-white"
                    >
                      <option value="">Select Designation</option>
                      <option value="Vice Chancellor">Vice Chancellor</option>
                      <option value="Pro Vice Chancellor">Pro Vice Chancellor</option>
                      <option value="Senior Professor">Senior Professor</option>
                      <option value="Professor & Director">Professor & Director</option>
                      <option value="Director">Director</option>
                      <option value="Advisor">Advisor</option>
                      <option value="Advisor cum Provost">Advisor cum Provost</option>
                      <option value="Distinguished Professor">Distinguished Professor</option>
                      <option value="Dean">Dean</option>
                      <option value="Professor and Dean">Professor and Dean</option>
                      <option value="Professor of Practice">Professor of Practice</option>
                      <option value="Professor(Emeritus)">Professor(Emeritus)</option>
                      <option value="Professor">Professor</option>
                      <option value="Associate Professor">Associate Professor</option>
                      <option value="Associate Professor(Research Track Faculty)">Associate Professor(Research Track Faculty)</option>
                      <option value="Assistant Professor">Assistant Professor</option>
                      <option value="Assistant Professor (Research Track Faculty)">Assistant Professor (Research Track Faculty)</option>
                      <option value="Assistant Professor (Senior Grade)">Assistant Professor (Senior Grade)</option>
                      <option value="Lecturer">Lecturer</option>
                      <option value="Teaching Assistant">Teaching Assistant</option>
                      <option value="Tutor">Tutor</option>
                      <option value="Academic Associate">Academic Associate</option>
                      <option value="Audiologist - Gr. I">Audiologist - Gr. I</option>
                      <option value="Clinical Instructor">Clinical Instructor</option>
                      <option value="Clinical Psychologist">Clinical Psychologist</option>
                      <option value="CMO">CMO</option>
                      <option value="Demonstrator">Demonstrator</option>
                      <option value="Junior Resident">Junior Resident</option>
                      <option value="Master Coach">Master Coach</option>
                      <option value="RMO">RMO</option>
                      <option value="Senior Resident">Senior Resident</option>
                      <option value="Speech Pathologist Grade-1">Speech Pathologist Grade-1</option>
                      <option value="Adjunct Faculty">Adjunct Faculty</option>
                      <option value="Guest Faculty">Guest Faculty</option>
                      <option value="Consultant">Consultant</option>
                    </select>
                  </div>

                  {/* Address */}
                  <div className="md:col-span-2">
                    <label htmlFor="address" className="block text-sm font-semibold text-[#011f4b] mb-2">
                      Address <span className="text-red-500">*</span>
                      <span className="text-xs text-gray-500 font-normal ml-2">({formData.address.length}/100)</span>
                    </label>
                    <textarea
                      id="address"
                      name="address"
                      value={formData.address}
                      onChange={e => setFormData(prev => ({ ...prev, address: e.target.value.slice(0, 100) }))}
                      maxLength={100}
                      className="w-full border border-[#b3cde0]/50 rounded-xl px-4 py-3 focus:ring-2 focus:ring-[#005b96] focus:border-[#005b96] transition-all duration-200 min-h-[100px]"
                      placeholder="Enter complete address"
                      required
                    />
                  </div>

                  {/* Blood Group */}
                  <div>
                    <label htmlFor="bloodGroup" className="block text-sm font-semibold text-[#011f4b] mb-2">
                      Blood Group <span className="text-red-500">*</span>
                    </label>
                    <select
                      id="bloodGroup"
                      name="bloodGroup"
                      value={formData.bloodGroup}
                      onChange={handleInputChange}
                      className="w-full border border-[#b3cde0]/50 rounded-xl px-4 py-3 focus:ring-2 focus:ring-[#005b96] focus:border-[#005b96] transition-all duration-200 bg-white"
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

                  {/* Joining Date */}
                  <div>
                    <label htmlFor="joiningDate" className="block text-sm font-semibold text-[#011f4b] mb-2">
                      Joining Date
                    </label>
                    <input
                      type="date"
                      id="joiningDate"
                      name="joiningDate"
                      value={formData.joiningDate}
                      onChange={handleInputChange}
                      className="w-full border border-[#b3cde0]/50 rounded-xl px-4 py-3 focus:ring-2 focus:ring-[#005b96] focus:border-[#005b96] transition-all duration-200"
                    />
                  </div>
                </>
              )}

              {/* Staff-specific fields */}
              {formData.role === 'staff' && (
                <>
                  {/* Employee ID */}
                  <div>
                    <label htmlFor="employeeId" className="block text-sm font-semibold text-[#011f4b] mb-2">
                      Employee ID <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="text"
                      id="employeeId"
                      name="employeeId"
                      value={formData.employeeId}
                      onChange={e => {
                        const numericVal = e.target.value.replace(/\D/g, '');
                        setFormData(prev => ({ ...prev, employeeId: numericVal }));
                      }}
                      inputMode="numeric"
                      pattern="[0-9]*"
                      className="w-full border border-[#b3cde0]/50 rounded-xl px-4 py-3 focus:ring-2 focus:ring-[#005b96] focus:border-[#005b96] transition-all duration-200"
                      placeholder="Enter employee ID"
                      required
                    />
                  </div>

                  {/* Designation */}
                  <div>
                    <label htmlFor="designation" className="block text-sm font-semibold text-[#011f4b] mb-2">
                      Designation
                    </label>
                    <select
                      id="designation"
                      name="designation"
                      value={formData.designation}
                      onChange={handleInputChange}
                      className="w-full border border-[#b3cde0]/50 rounded-xl px-4 py-3 focus:ring-2 focus:ring-[#005b96] focus:border-[#005b96] transition-all duration-200 bg-white"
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
                      <option value="Web Developer">Web Developer</option>
                      <option value="Welder">Welder</option>
                      <option value="Wireman">Wireman</option>
                    </select>
                  </div>

                  {/* Address */}
                  <div className="md:col-span-2">
                    <label htmlFor="address" className="block text-sm font-semibold text-[#011f4b] mb-2">
                      Address <span className="text-red-500">*</span>
                      <span className="text-xs text-gray-500 font-normal ml-2">({formData.address.length}/100)</span>
                    </label>
                    <textarea
                      id="address"
                      name="address"
                      value={formData.address}
                      onChange={e => setFormData(prev => ({ ...prev, address: e.target.value.slice(0, 100) }))}
                      maxLength={100}
                      className="w-full border border-[#b3cde0]/50 rounded-xl px-4 py-3 focus:ring-2 focus:ring-[#005b96] focus:border-[#005b96] transition-all duration-200 min-h-[100px]"
                      placeholder="Enter complete address"
                      required
                    />
                  </div>

                  {/* Blood Group */}
                  <div>
                    <label htmlFor="bloodGroup" className="block text-sm font-semibold text-[#011f4b] mb-2">
                      Blood Group <span className="text-red-500">*</span>
                    </label>
                    <select
                      id="bloodGroup"
                      name="bloodGroup"
                      value={formData.bloodGroup}
                      onChange={handleInputChange}
                      className="w-full border border-[#b3cde0]/50 rounded-xl px-4 py-3 focus:ring-2 focus:ring-[#005b96] focus:border-[#005b96] transition-all duration-200 bg-white"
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

                  {/* Joining Date */}
                  <div>
                    <label htmlFor="joiningDate" className="block text-sm font-semibold text-[#011f4b] mb-2">
                      Joining Date
                    </label>
                    <input
                      type="date"
                      id="joiningDate"
                      name="joiningDate"
                      value={formData.joiningDate}
                      onChange={handleInputChange}
                      className="w-full border border-[#b3cde0]/50 rounded-xl px-4 py-3 focus:ring-2 focus:ring-[#005b96] focus:border-[#005b96] transition-all duration-200"
                    />
                  </div>
                </>
              )}
            </div>

            {/* Success/Error Message - Inside Form */}
            {message && (
              <div className={`rounded-2xl p-6 shadow-xl border-2 mt-6 ${
                message.type === 'success' 
                  ? 'bg-gradient-to-r from-green-50 to-emerald-50 border-green-300 text-green-800' 
                  : 'bg-gradient-to-r from-red-50 to-rose-50 border-red-300 text-red-800'
              }`}>
                <div className="flex items-center">
                  <div className={`w-12 h-12 rounded-full flex items-center justify-center mr-4 ${
                    message.type === 'success' ? 'bg-green-500' : 'bg-red-500'
                  }`}>
                    {message.type === 'success' ? (
                      <svg className="w-6 h-6 text-white" fill="currentColor" viewBox="0 0 20 20">
                        <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
                      </svg>
                    ) : (
                      <svg className="w-6 h-6 text-white" fill="currentColor" viewBox="0 0 20 20">
                        <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clipRule="evenodd" />
                      </svg>
                    )}
                  </div>
                  <span className="font-semibold text-lg">{message.text}</span>
                </div>
              </div>
            )}

            {/* Note: Phone number will be used as initial password for staff/faculty */}

            <div className="flex justify-end space-x-4 pt-6">
              <button
                type="button"
                onClick={() => setFormVisible(false)}
                className="px-6 py-3 text-[#03396c] bg-[#b3cde0]/30 hover:bg-[#b3cde0]/50 rounded-xl font-semibold transition-all duration-200 border border-[#b3cde0]/50"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={loading}
                className="px-6 py-3 bg-gradient-to-r from-[#005b96] to-[#6497b1] hover:from-[#6497b1] hover:to-[#b3cde0] disabled:from-gray-400 disabled:to-gray-500 text-white rounded-xl font-semibold transition-all duration-200 shadow-lg hover:shadow-xl transform hover:scale-105"
              >
                {loading ? 'Creating...' : 'Create User'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* UsersList Component - shows users when active */}
      <UsersList onShowUsersChange={setShowingUsers} showUsers={showingUsers} />

      {/* Action Cards Section - shown at bottom when users are displayed, or normally when not */}
      {!formVisible && !showingUsers && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Create New User Card */}
          <div className="bg-white/80 backdrop-blur-sm rounded-2xl shadow-xl hover:shadow-2xl transition-all duration-300 border border-[#b3cde0]/30 p-8 cursor-pointer transform hover:scale-105"
               onClick={() => setFormVisible(!formVisible)}>
            <div className="flex items-start space-x-4">
              <div className="w-16 h-16 bg-gradient-to-r from-[#011f4b] to-[#005b96] rounded-2xl flex items-center justify-center flex-shrink-0">
                <svg className="w-8 h-8 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                </svg>
              </div>
              <div className="flex-1">
                <h3 className="text-xl font-bold text-[#011f4b] mb-2">Create New User</h3>
                <p className="text-[#6497b1] font-medium">Register a new system user with role and permissions</p>
              </div>
            </div>
          </div>

          {/* Show All Users Card - only shown when not already showing users */}
          <div className="bg-white/80 backdrop-blur-sm rounded-2xl shadow-xl hover:shadow-2xl transition-all duration-300 border border-[#b3cde0]/30 p-8 cursor-pointer transform hover:scale-105"
               onClick={() => setShowingUsers(true)}>
            <div className="flex items-start space-x-4">
              <div className="w-16 h-16 bg-gradient-to-r from-[#005b96] to-[#6497b1] rounded-2xl flex items-center justify-center flex-shrink-0">
                <svg className="w-8 h-8 text-white" fill="currentColor" viewBox="0 0 20 20">
                  <path d="M9 6a3 3 0 11-6 0 3 3 0 016 0zM17 6a3 3 0 11-6 0 3 3 0 016 0zM12.93 17c.046-.327.07-.66.07-1a6.97 6.97 0 00-1.5-4.33A5 5 0 0119 16v1h-6.07zM6 11a5 5 0 015 5v1H1v-1a5 5 0 015-5z" />
                </svg>
              </div>
              <div className="flex-1">
                <h3 className="text-xl font-bold text-[#011f4b] mb-2">Show All Users</h3>
                <p className="text-[#6497b1] font-medium">View and manage all system users</p>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

interface User {
  id: string;
  uid: string;
  email?: string;
  phone?: string;
  role: string;
  status: string;
  employeeDetails?: {
    firstName: string;
    lastName?: string;
    displayName?: string;
    department?: {
      departmentName: string;
    };
    designation?: string;
    empId?: string;
  };
  studentLogin?: {
    firstName?: string;
    lastName?: string;
    displayName?: string;
    registrationNo?: string;
  };
  createdAt: string;
}

interface UsersListProps {
  onShowUsersChange: (showing: boolean) => void;
  showUsers: boolean;
}

function UsersList({ onShowUsersChange, showUsers: showUsersProp }: UsersListProps) {
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(false);
  const [showUsers, setShowUsers] = useState(false);
  const [editingUser, setEditingUser] = useState<User | null>(null);
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [managingUserDepartments, setManagingUserDepartments] = useState<User | null>(null);
  const [currentUserRole, setCurrentUserRole] = useState<string>('');
  const [currentUserId, setCurrentUserId] = useState<string>('');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [currentPage, setCurrentPage] = useState(1);
  const usersPerPage = 10;
  const [showResetPasswordDialog, setShowResetPasswordDialog] = useState(false);
  const [resetPasswordUserId, setResetPasswordUserId] = useState<string | null>(null);
  const [newPassword, setNewPassword] = useState('');
  const [confirmNewPassword, setConfirmNewPassword] = useState('');


  // Sync with parent prop
  useEffect(() => {
    if (showUsersProp && !showUsers) {
      setLoading(true);
      setShowUsers(true);
      fetchUsers();
    } else if (!showUsersProp && showUsers) {
      setShowUsers(false);
      setUsers([]);
      setSearchQuery('');
    }
  }, [showUsersProp]);

  useEffect(() => {
    // Get current user role
    const userData = localStorage.getItem('user');
    if (userData) {
      const user = JSON.parse(userData);
      setCurrentUserRole(user.role);
      setCurrentUserId(user.id || user.uid || '');
    }
  }, []);

  const showMessage = (type: 'success' | 'error', text: string) => {
    setMessage({ type, text });
    setTimeout(() => setMessage(null), 5000);
  };

  const fetchUsers = async () => {
    try {
      const token = localStorage.getItem('token');
      const response = await fetch(`${getBackendUrl()}/api/user-management/list`, {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });

      if (response.ok) {
        const data = await response.json();
        setUsers(data.users || []);
      } else {
        showMessage('error', 'Failed to fetch users');
      }
    } catch (error) {
      console.error('Failed to fetch users:', error);
      showMessage('error', 'Failed to fetch users');
    } finally {
      setLoading(false);
    }
  };

  const updateUserStatus = async (userId: string, status: 'active' | 'inactive') => {
    try {
      const token = localStorage.getItem('token');
      const response = await fetch(`${getBackendUrl()}/api/user-management/${userId}/status`, {
        method: 'PUT',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ status })
      });

      if (response.ok) {
        showMessage('success', `User ${status === 'active' ? 'activated' : 'deactivated'} successfully`);
        fetchUsers();
      } else {
        const data = await response.json();
        showMessage('error', data.error || 'Failed to update user status');
      }
    } catch (error) {
      console.error('Failed to update user status:', error);
      showMessage('error', 'Failed to update user status');
    }
  };

  const updateUserRole = async (userId: string, newRole: string) => {
    try {
      const token = localStorage.getItem('token');
      const response = await fetch(`${getBackendUrl()}/api/user-management/${userId}/role`, {
        method: 'PUT',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ role: newRole })
      });

      if (response.ok) {
        showMessage('success', 'User role updated successfully');
        fetchUsers();
      } else {
        const data = await response.json();
        showMessage('error', data.error || 'Failed to update user role');
      }
    } catch (error) {
      console.error('Failed to update user role:', error);
      showMessage('error', 'Failed to update user role');
    }
  };

  const resetUserPassword = async (userId: string, password: string) => {
    try {
      const token = localStorage.getItem('token');
      const response = await fetch(`${getBackendUrl()}/api/user-management/${userId}/reset-password`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ newPassword: password })
      });

      if (response.ok) {
        showMessage('success', 'Password reset successfully');
        setShowResetPasswordDialog(false);
        setNewPassword('');
        setConfirmNewPassword('');
        setResetPasswordUserId(null);
      } else {
        const data = await response.json();
        showMessage('error', data.error || 'Failed to reset password');
      }
    } catch (error) {
      console.error('Failed to reset password:', error);
      showMessage('error', 'Failed to reset password');
    }
  };

  const openResetPasswordDialog = (userId: string) => {
    setResetPasswordUserId(userId);
    setShowResetPasswordDialog(true);
    setNewPassword('');
    setConfirmNewPassword('');
  };

  const handleResetPasswordSubmit = () => {
    if (!newPassword || !confirmNewPassword) {
      showMessage('error', 'Please enter both password fields');
      return;
    }
    if (newPassword !== confirmNewPassword) {
      showMessage('error', 'Passwords do not match');
      return;
    }
    if (newPassword.length < 6) {
      showMessage('error', 'Password must be at least 6 characters long');
      return;
    }
    if (resetPasswordUserId) {
      resetUserPassword(resetPasswordUserId, newPassword);
    }
  };

  const deleteUser = async (userId: string) => {
    if (!confirm('Are you sure you want to delete this user? This action cannot be undone.')) {
      return;
    }

    try {
      const token = localStorage.getItem('token');
      const response = await fetch(`${getBackendUrl()}/api/user-management/${userId}`, {
        method: 'DELETE',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });

      if (response.ok) {
        showMessage('success', 'User deleted successfully');
        fetchUsers();
      } else {
        const data = await response.json();
        showMessage('error', data.error || 'Failed to delete user');
      }
    } catch (error) {
      console.error('Failed to delete user:', error);
      showMessage('error', 'Failed to delete user');
    }
  };

  const handleShowUsers = () => {
    if (!showUsers) {
      setLoading(true);
      setShowUsers(true);
      onShowUsersChange(true);
      fetchUsers();
    } else {
      setShowUsers(false);
      onShowUsersChange(false);
      setUsers([]);
      setSearchQuery('');
    }
  };

  // Filter users based on search query
  const filteredUsers = users.filter((user) => {
    const searchLower = searchQuery.toLowerCase();
    const displayName = (user.employeeDetails?.displayName || 
      `${user.employeeDetails?.firstName || ''} ${user.employeeDetails?.lastName || ''}`.trim() ||
      user.studentLogin?.displayName ||
      (user.studentLogin?.firstName || user.studentLogin?.lastName ? `${user.studentLogin?.firstName || ''} ${user.studentLogin?.lastName || ''}`.trim() : 'No Name')).toLowerCase();
    const uid = (user.uid || '').toLowerCase();
    const email = (user.email || '').toLowerCase();
    const phone = (user.phone || '').toLowerCase();
    
    if (!searchLower) return true;
    
    return displayName.includes(searchLower) || 
           uid.includes(searchLower) || 
           email.includes(searchLower) || 
           phone.includes(searchLower);
  });

  // Pagination logic
  const indexOfLastUser = currentPage * usersPerPage;
  const indexOfFirstUser = indexOfLastUser - usersPerPage;
  const currentUsers = filteredUsers.slice(indexOfFirstUser, indexOfLastUser);
  const totalPages = Math.ceil(filteredUsers.length / usersPerPage);

  // Reset to page 1 when search changes
  useEffect(() => {
    setCurrentPage(1);
  }, [searchQuery]);

  // Don't auto-fetch on mount - only when button is clicked

  if (!showUsers) {
    return null;
  }

  // Inline view when showing users (similar to Create New User form)
  return (
    <div className="space-y-6">
      {/* Header with Hide Button */}
      <div className="bg-white/80 backdrop-blur-sm rounded-2xl shadow-xl border border-[#b3cde0]/30 p-6">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-2xl font-bold text-[#011f4b]">All Users</h3>
            <p className="text-[#6497b1] font-semibold mt-1">{filteredUsers.length} users found</p>
          </div>
          <button
            onClick={handleShowUsers}
            className="bg-gradient-to-r from-red-500 to-red-600 hover:from-red-600 hover:to-red-700 text-white px-6 py-3 rounded-xl font-semibold transition-all shadow-lg hover:shadow-xl transform hover:scale-105"
          >
            Hide Users
          </button>
        </div>
      </div>

      {/* Loading State */}
      {loading && (
        <div className="bg-white/90 backdrop-blur-sm rounded-2xl shadow-xl border border-[#b3cde0]/30 p-16">
          <div className="text-center">
            <div className="inline-block w-12 h-12 border-4 border-[#005b96] border-t-transparent rounded-full animate-spin"></div>
            <p className="text-[#03396c] mt-4 font-semibold text-lg">Loading users...</p>
          </div>
        </div>
      )}

      {!loading && (
        <>
          {/* Search Bar */}
          <div className="bg-white/90 backdrop-blur-sm rounded-2xl shadow-xl border border-[#b3cde0]/30 p-6">
            <div className="flex items-center space-x-4">
              <div className="flex-1 relative">
                <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
                  <svg className="h-5 w-5 text-[#6497b1]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                  </svg>
                </div>
                <input
                  type="text"
                  placeholder="Search by name, ID, email, or phone..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full pl-12 pr-4 py-3 border-2 border-[#b3cde0] rounded-xl focus:ring-4 focus:ring-[#005b96]/20 focus:border-[#005b96] transition-all text-[#011f4b] font-medium"
                />
              </div>
              <button
                onClick={() => setSearchQuery('')}
                className="px-6 py-3 bg-gradient-to-r from-gray-500 to-gray-600 hover:from-gray-600 hover:to-gray-700 text-white rounded-xl font-semibold transition-all shadow-lg"
              >
                Clear
              </button>
            </div>
          </div>
          
          {/* Success/Error Message */}
          {message && (
            <div className={`rounded-2xl p-6 shadow-xl border-2 ${
              message.type === 'success' 
                ? 'bg-gradient-to-r from-green-50 to-emerald-50 border-green-300 text-green-800' 
                : 'bg-gradient-to-r from-red-50 to-rose-50 border-red-300 text-red-800'
            }`}>
              <div className="flex items-center">
                <div className={`w-12 h-12 rounded-full flex items-center justify-center mr-4 ${
                  message.type === 'success' ? 'bg-green-500' : 'bg-red-500'
                }`}>
                  {message.type === 'success' ? (
                    <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                    </svg>
                  ) : (
                    <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                    </svg>
                  )}
                </div>
                <span className="font-semibold text-lg">{message.text}</span>
              </div>
            </div>
          )}

          {/* Users Table */}
          <div className="bg-white/90 backdrop-blur-sm rounded-2xl shadow-2xl border border-[#b3cde0]/30 overflow-hidden">
            <div className="overflow-x-auto">
              <table className="min-w-full">
                <thead className="bg-gradient-to-r from-[#011f4b] to-[#005b96]">
              <tr>
                <th className="px-6 py-5 text-left text-sm font-bold text-white uppercase tracking-wider">User</th>
                <th className="px-6 py-5 text-left text-sm font-bold text-white uppercase tracking-wider">Contact</th>
                <th className="px-6 py-5 text-left text-sm font-bold text-white uppercase tracking-wider">Role</th>
                <th className="px-6 py-5 text-left text-sm font-bold text-white uppercase tracking-wider">Status</th>
                <th className="px-6 py-5 text-left text-sm font-bold text-white uppercase tracking-wider">Department/Designation</th>
                <th className="px-6 py-5 text-left text-sm font-bold text-white uppercase tracking-wider">Actions</th>
              </tr>
            </thead>
            <tbody className="bg-white/60 divide-y divide-[#b3cde0]/20">
              {currentUsers.length > 0 ? currentUsers.map((user, index) => (
                <tr key={user.id} className={`${index % 2 === 0 ? 'bg-white/40' : 'bg-[#f8fafc]/40'} hover:bg-[#b3cde0]/20 transition-all duration-200`}>
                <td className="px-6 py-5 whitespace-nowrap">
                  <div className="flex items-center">
                    <div className="w-10 h-10 bg-gradient-to-r from-[#005b96] to-[#6497b1] rounded-full flex items-center justify-center mr-3">
                      <span className="text-white font-bold text-sm">
                        {(user.employeeDetails?.displayName || 
                         `${user.employeeDetails?.firstName || ''} ${user.employeeDetails?.lastName || ''}`.trim() ||
                         user.studentLogin?.displayName ||
                         'U')[0].toUpperCase()}
                      </span>
                    </div>
                    <div>
                      <div className="text-sm font-bold text-[#011f4b]">
                        {user.employeeDetails?.displayName || 
                         `${user.employeeDetails?.firstName || ''} ${user.employeeDetails?.lastName || ''}`.trim() ||
                         user.studentLogin?.displayName ||
                         (user.studentLogin?.firstName || user.studentLogin?.lastName ? `${user.studentLogin?.firstName || ''} ${user.studentLogin?.lastName || ''}`.trim() : 'No Name')}
                      </div>
                      <div className="text-xs text-[#6497b1] font-semibold">UID: {user.uid}</div>
                      {/* {user.employeeDetails?.empId && (
                        <div className="text-xs text-[#6497b1] font-semibold">EMP: {user.employeeDetails.empId}</div>
                      )} */}
                    </div>
                  </div>
                </td>
                <td className="px-6 py-5 whitespace-nowrap">
                  <div className="text-sm text-[#011f4b] font-medium">{user.email || 'No email'}</div>
                  <div className="text-xs text-[#6497b1]">{user.phone || 'No phone'}</div>
                </td>
                <td className="px-6 py-5 whitespace-nowrap">
                  <span className={`inline-flex px-3 py-1.5 text-xs font-bold rounded-full shadow-sm ${
                    user.role === 'superadmin' ? 'bg-gradient-to-r from-purple-100 to-purple-200 text-purple-800 ring-2 ring-purple-300' :
                    user.role === 'admin' ? 'bg-gradient-to-r from-red-100 to-red-200 text-red-800 ring-2 ring-red-300' :
                    user.role === 'head' ? 'bg-gradient-to-r from-blue-100 to-blue-200 text-blue-800 ring-2 ring-blue-300' :
                    user.role === 'executive' ? 'bg-gradient-to-r from-green-100 to-green-200 text-green-800 ring-2 ring-green-300' :
                    'bg-gradient-to-r from-gray-100 to-gray-200 text-gray-800 ring-2 ring-gray-300'
                  }`}>
                    {user.role}
                  </span>
                </td>
                <td className="px-6 py-5 whitespace-nowrap">
                  <span className={`inline-flex px-3 py-1.5 text-xs font-bold rounded-full shadow-sm ${
                    user.status === 'active' 
                      ? 'bg-gradient-to-r from-green-100 to-emerald-200 text-green-800 ring-2 ring-green-300' 
                      : 'bg-gradient-to-r from-red-100 to-rose-200 text-red-800 ring-2 ring-red-300'
                  }`}>
                    {user.status}
                  </span>
                </td>
                <td className="px-6 py-5 whitespace-nowrap">
                  {user.role === 'student' ? (
                    <div className="text-sm font-semibold text-[#011f4b]">
                      {(user.studentLogin as any)?.program?.department?.departmentName || 'N/A'}
                    </div>
                  ) : (
                    <div className="text-sm font-semibold text-[#011f4b]">
                      {user.employeeDetails?.designation || 'N/A'}
                    </div>
                  )}
                </td>
                <td className="px-6 py-5 whitespace-nowrap">
                  <div className="flex items-center gap-2">
                    {/* Hide deactivate button for superadmin's own profile */}
                    {!(currentUserRole === 'superadmin' && user.id === currentUserId) && (
                      user.status === 'active' ? (
                        <button
                          onClick={() => updateUserStatus(user.id, 'inactive')}
                          className="group relative p-2 bg-red-500 hover:bg-red-600 text-white rounded-lg transition-all shadow-md hover:shadow-lg transform hover:scale-110"
                          title="Deactivate User"
                        >
                          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M18.364 18.364A9 9 0 005.636 5.636m12.728 12.728A9 9 0 015.636 5.636m12.728 12.728L5.636 5.636" />
                          </svg>
                          <span className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 px-2 py-1 text-xs font-semibold text-white bg-gray-900 rounded opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap pointer-events-none">Deactivate</span>
                        </button>
                      ) : (
                        <button
                          onClick={() => updateUserStatus(user.id, 'active')}
                          className="group relative p-2 bg-green-500 hover:bg-green-600 text-white rounded-lg transition-all shadow-md hover:shadow-lg transform hover:scale-110"
                          title="Activate User"
                        >
                          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                          </svg>
                          <span className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 px-2 py-1 text-xs font-semibold text-white bg-gray-900 rounded opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap pointer-events-none">Activate</span>
                        </button>
                      )
                    )}
                    {/* <button
                      onClick={() => setEditingUser(user)}
                      className="group relative p-2 bg-[#005b96] hover:bg-[#6497b1] text-white rounded-lg transition-all shadow-md hover:shadow-lg transform hover:scale-110"
                      title="Edit Role"
                    >
                      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                      </svg>
                      <span className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 px-2 py-1 text-xs font-semibold text-white bg-gray-900 rounded opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap pointer-events-none">Edit Role</span>
                    </button> */}
                    {currentUserRole === 'superadmin' && user.role !== 'student' && (
                      <button
                        onClick={() => setManagingUserDepartments(user)}
                        className="group relative p-2 bg-purple-500 hover:bg-purple-600 text-white rounded-lg transition-all shadow-md hover:shadow-lg transform hover:scale-110"
                        title="Manage Departments"
                      >
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" />
                        </svg>
                        <span className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 px-2 py-1 text-xs font-semibold text-white bg-gray-900 rounded opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap pointer-events-none">Manage Dept</span>
                      </button>
                    )}
                    <button
                      onClick={() => openResetPasswordDialog(user.id)}
                      className="group relative p-2 bg-gradient-to-r from-yellow-500 to-yellow-600 hover:from-yellow-600 hover:to-yellow-700 text-white rounded-lg transition-all shadow-md hover:shadow-lg transform hover:scale-110"
                      title="Reset Password"
                    >
                      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 7a2 2 0 012 2m4 0a6 6 0 01-7.743 5.743L11 17H9v2H7v2H4a1 1 0 01-1-1v-2.586a1 1 0 01.293-.707l5.964-5.964A6 6 0 1721 9z" />
                      </svg>
                      <span className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 px-2 py-1 text-xs font-semibold text-white bg-gray-900 rounded opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap pointer-events-none">Reset Password</span>
                    </button>
                    {user.role !== 'superadmin' && (
                      <button
                        onClick={() => deleteUser(user.id)}
                        className="group relative p-2 bg-red-600 hover:bg-red-700 text-white rounded-lg transition-all shadow-md hover:shadow-lg transform hover:scale-110"
                        title="Delete User"
                      >
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                        </svg>
                        <span className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 px-2 py-1 text-xs font-semibold text-white bg-gray-900 rounded opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap pointer-events-none">Delete</span>
                      </button>
                    )}
                  </div>
                </td>
              </tr>
            )) : (
              <tr>
                <td colSpan={6} className="px-6 py-16 text-center">
                  <div className="flex flex-col items-center">
                    <div className="w-20 h-20 bg-gradient-to-r from-[#b3cde0] to-[#6497b1] rounded-full flex items-center justify-center mb-4">
                      <svg className="w-10 h-10 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197M13 7a4 4 0 11-8 0 4 4 0 018 0z" />
                      </svg>
                    </div>
                    <p className="text-lg font-bold text-[#011f4b]">No users found</p>
                    <p className="text-sm text-[#6497b1] mt-1">Try adjusting your search criteria</p>
                  </div>
                </td>
              </tr>
              )}
                </tbody>
              </table>
            </div>
            
            {/* Pagination Controls */}
            {filteredUsers.length > 0 && (
              <div className="bg-white/60 px-6 py-4 border-t border-[#b3cde0]/20 flex items-center justify-between">
                <div className="text-sm text-[#6497b1] font-medium">
                  Showing {indexOfFirstUser + 1} to {Math.min(indexOfLastUser, filteredUsers.length)} of {filteredUsers.length} users
                </div>
                <div className="flex items-center space-x-2">
                  <button
                    onClick={() => setCurrentPage(prev => Math.max(prev - 1, 1))}
                    disabled={currentPage === 1}
                    className="px-4 py-2 bg-gradient-to-r from-[#011f4b] to-[#005b96] text-white rounded-lg disabled:opacity-50 disabled:cursor-not-allowed hover:shadow-lg transition-all font-semibold"
                  >
                    Previous
                  </button>
                  <div className="flex items-center space-x-1">
                    {Array.from({ length: totalPages }, (_, i) => i + 1).map(page => (
                      <button
                        key={page}
                        onClick={() => setCurrentPage(page)}
                        className={`px-3 py-2 rounded-lg font-semibold transition-all ${
                          currentPage === page
                            ? 'bg-gradient-to-r from-[#011f4b] to-[#005b96] text-white shadow-lg'
                            : 'bg-white/80 text-[#005b96] hover:bg-[#b3cde0]/30'
                        }`}
                      >
                        {page}
                      </button>
                    ))}
                  </div>
                  <button
                    onClick={() => setCurrentPage(prev => Math.min(prev + 1, totalPages))}
                    disabled={currentPage === totalPages}
                    className="px-4 py-2 bg-gradient-to-r from-[#011f4b] to-[#005b96] text-white rounded-lg disabled:opacity-50 disabled:cursor-not-allowed hover:shadow-lg transition-all font-semibold"
                  >
                    Next
                  </button>
                </div>
              </div>
            )}
          </div>
          </>
        )}

      {/* Edit Role Modal */}
      {editingUser && (
        <EditRoleModal
          user={editingUser}
          onClose={() => setEditingUser(null)}
          onSave={(userId, newRole) => {
            updateUserRole(userId, newRole);
            setEditingUser(null);
          }}
        />
      )}

      {/* Reset Password Dialog */}
      {showResetPasswordDialog && (
        <div className="fixed inset-0 bg-black bg-opacity-50 overflow-y-auto h-full w-full z-50 flex items-center justify-center">
          <div className="relative mx-auto p-8 border-2 w-[500px] shadow-2xl rounded-2xl bg-white">
            <div className="mt-3">
              <h3 className="text-2xl font-bold text-[#011f4b] mb-6">Reset Password</h3>
              <div className="mb-6 space-y-4">
                <div className="bg-gradient-to-r from-[#f8fafc] to-[#e7f0f7] p-4 rounded-xl">
                  <p className="text-sm text-[#6497b1] font-semibold">Enter a new password for this user</p>
                </div>
                
                <div>
                  <label className="block text-sm font-bold text-[#011f4b] mb-3">New Password</label>
                  <input
                    type="password"
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    placeholder="Enter new password (min 6 characters)"
                    className="w-full border-2 border-[#b3cde0] rounded-xl px-4 py-3 focus:ring-2 focus:ring-[#005b96] focus:border-[#005b96] text-[#011f4b] font-medium transition-all"
                  />
                </div>

                <div>
                  <label className="block text-sm font-bold text-[#011f4b] mb-3">Confirm Password</label>
                  <input
                    type="password"
                    value={confirmNewPassword}
                    onChange={(e) => setConfirmNewPassword(e.target.value)}
                    placeholder="Re-enter new password"
                    className="w-full border-2 border-[#b3cde0] rounded-xl px-4 py-3 focus:ring-2 focus:ring-[#005b96] focus:border-[#005b96] text-[#011f4b] font-medium transition-all"
                  />
                </div>
              </div>
              
              <div className="flex justify-end space-x-4">
                <button
                  onClick={() => {
                    setShowResetPasswordDialog(false);
                    setNewPassword('');
                    setConfirmNewPassword('');
                  }}
                  className="px-6 py-3 text-[#011f4b] bg-gradient-to-r from-gray-200 to-gray-300 hover:from-gray-300 hover:to-gray-400 rounded-xl font-semibold transition-all shadow-md"
                >
                  Cancel
                </button>
                <button
                  onClick={handleResetPasswordSubmit}
                  className="px-6 py-3 bg-gradient-to-r from-[#005b96] to-[#6497b1] hover:from-[#03396c] hover:to-[#011f4b] text-white rounded-xl font-semibold transition-all shadow-lg"
                >
                  Reset Password
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* User Department Management Modal */}
      {managingUserDepartments && (
        <UserDepartmentModal
          user={managingUserDepartments}
          onClose={() => setManagingUserDepartments(null)}
          onSave={() => {
            setManagingUserDepartments(null);
            showMessage('success', 'User departments updated successfully');
          }}
        />
      )}
    </div>
  );
}

interface EditRoleModalProps {
  user: User;
  onClose: () => void;
  onSave: (userId: string, newRole: string) => void;
}

function EditRoleModal({ user, onClose, onSave }: EditRoleModalProps) {
  const [selectedRole, setSelectedRole] = useState(user.role);
  const [roles, setRoles] = useState<Array<{value: string; label: string; description: string}>>([]);

  useEffect(() => {
    const fetchRoles = async () => {
      try {
        const token = localStorage.getItem('token');
        const response = await fetch(`${getBackendUrl()}/api/user-management/roles`, {
          headers: {
            'Authorization': `Bearer ${token}`,
            'Content-Type': 'application/json'
          }
        });

        if (response.ok) {
          const data = await response.json();
          setRoles(data.roles);
        }
      } catch (error) {
        console.error('Failed to fetch roles:', error);
      }
    };

    fetchRoles();
  }, []);

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 overflow-y-auto h-full w-full z-50 flex items-center justify-center">
      <div className="relative mx-auto p-8 border-2 w-[500px] shadow-2xl rounded-2xl bg-white">
        <div className="mt-3">
          <h3 className="text-2xl font-bold text-[#011f4b] mb-6">Edit User Role</h3>
          <div className="mb-6 space-y-4">
            <div className="bg-gradient-to-r from-[#f8fafc] to-[#e7f0f7] p-4 rounded-xl">
              <p className="text-sm text-[#6497b1] font-semibold mb-1">User: {user.employeeDetails?.displayName || user.uid}</p>
              <p className="text-sm text-[#6497b1] font-semibold">Current Role: <span className="text-[#011f4b]">{user.role}</span></p>
            </div>
            
            <div>
              <label className="block text-sm font-bold text-[#011f4b] mb-3">New Role</label>
              <select
                value={selectedRole}
                onChange={(e) => setSelectedRole(e.target.value)}
                className="w-full border-2 border-[#b3cde0] rounded-xl px-4 py-3 focus:ring-2 focus:ring-[#005b96] focus:border-[#005b96] text-[#011f4b] font-medium transition-all"
              >
                {roles.map((role) => (
                  <option key={role.value} value={role.value}>
                    {role.label} - {role.description}
                  </option>
                ))}
              </select>
            </div>
          </div>
          
          <div className="flex justify-end space-x-4">
            <button
              onClick={onClose}
              className="px-6 py-3 text-[#011f4b] bg-gradient-to-r from-gray-200 to-gray-300 hover:from-gray-300 hover:to-gray-400 rounded-xl font-semibold transition-all shadow-md"
            >
              Cancel
            </button>
            <button
              onClick={() => onSave(user.id, selectedRole)}
              className="px-6 py-3 bg-gradient-to-r from-[#005b96] to-[#6497b1] hover:from-[#03396c] hover:to-[#011f4b] text-white rounded-xl font-semibold transition-all shadow-lg"
            >
              Save Changes
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

interface AddDepartmentModalProps {
  onClose: () => void;
  onSave: () => void;
}

function AddDepartmentModal({ onClose, onSave }: AddDepartmentModalProps) {
  const [formData, setFormData] = useState({
    name: '',
    type: ''
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const departmentTypes = [
    { value: 'admission', label: 'Admission' },
    { value: 'registrar', label: 'Registrar' },
    { value: 'hr_teaching', label: 'HR Teaching' },
    { value: 'hr_non_teaching', label: 'HR Non Teaching' }
  ];

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    try {
      const token = localStorage.getItem('token');
      const response = await fetch(`${getBackendUrl()}/api/departments`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(formData)
      });

      if (response.ok) {
        onSave();
      } else {
        const errorData = await response.json();
        setError(errorData.error || 'Failed to create department');
      }
    } catch (error) {
      console.error('Error creating department:', error);
      setError('Failed to create department. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-gray-600 bg-opacity-50 overflow-y-auto h-full w-full z-50">
      <div className="relative top-20 mx-auto p-5 border w-96 shadow-lg rounded-md bg-white">
        <div className="mt-3">
          <h3 className="text-lg font-medium text-gray-900 mb-4">Add New Department</h3>
          
          {error && (
            <div className="mb-4 p-3 bg-red-100 border border-red-400 text-red-700 rounded">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label htmlFor="name" className="block text-sm font-medium text-gray-700 mb-1">
                Department Name *
              </label>
              <input
                type="text"
                id="name"
                name="name"
                value={formData.name}
                onChange={handleInputChange}
                className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                required
              />
            </div>

            <div>
              <label htmlFor="type" className="block text-sm font-medium text-gray-700 mb-1">
                Department Type *
              </label>
              <select
                id="type"
                name="type"
                value={formData.type}
                onChange={handleInputChange}
                className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                required
              >
                <option value="">Select a type</option>
                {departmentTypes.map((type) => (
                  <option key={type.value} value={type.value}>
                    {type.label}
                  </option>
                ))}
              </select>
            </div>
            
            <div className="flex justify-end space-x-3 mt-6">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 text-gray-700 bg-gray-200 hover:bg-gray-300 rounded-lg"
                disabled={loading}
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-2 bg-green-600 hover:bg-green-700 text-white rounded-lg disabled:opacity-50"
                disabled={loading}
              >
                {loading ? 'Creating...' : 'Create Department'}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}

interface ManagePermissionsModalProps {
  onClose: () => void;
  onSave: () => void;
}

function ManagePermissionsModal({ onClose, onSave }: ManagePermissionsModalProps) {
  const [selectedUser, setSelectedUser] = useState('');
  const [selectedDepartment, setSelectedDepartment] = useState('');
  const [permissions, setPermissions] = useState<string[]>([]);
  const [users, setUsers] = useState<Array<{id: string; uid: string; displayName: string}>>([]);
  const [departments, setDepartments] = useState<Array<{id: string; name: string; type: string}>>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const availablePermissions = [
    { value: 'edit_detail', label: 'Edit Detail' },
    { value: 'create_cards', label: 'Create Cards' },
    { value: 'image_capture', label: 'Image Capture' },
    { value: 'view_analytics', label: 'View Analytics' },
    { value: 'manage_users', label: 'Manage Users' },
    { value: 'approve_requests', label: 'Approve Requests' }
  ];

  useEffect(() => {
    fetchUsers();
    fetchDepartments();
  }, []);

  const fetchUsers = async () => {
    try {
      const token = localStorage.getItem('token');
      const response = await fetch(`${getBackendUrl()}/api/user-management/list`, {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });

      if (response.ok) {
        const data = await response.json();
        setUsers(data.users.map((user: any) => ({
          id: user.id,
          uid: user.uid,
          displayName: user.employeeDetails?.displayName || user.uid
        })));
      }
    } catch (error) {
      console.error('Error fetching users:', error);
    }
  };

  const fetchDepartments = async () => {
    try {
      const token = localStorage.getItem('token');
      const response = await fetch(`${getBackendUrl()}/api/departments`, {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });

      if (response.ok) {
        const data = await response.json();
        setDepartments(data.departments);
      }
    } catch (error) {
      console.error('Error fetching departments:', error);
    }
  };

  const fetchUserPermissions = async (userId: string) => {
    try {
      const token = localStorage.getItem('token');
      const response = await fetch(`${getBackendUrl()}/api/user-permissions/${userId}`, {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });

      if (response.ok) {
        const data = await response.json();
        setPermissions(data.permissions || []);
        setSelectedDepartment(data.departmentId || '');
      }
    } catch (error) {
      console.error('Error fetching user permissions:', error);
    }
  };

  const handleUserChange = (userId: string) => {
    setSelectedUser(userId);
    if (userId) {
      fetchUserPermissions(userId);
    } else {
      setPermissions([]);
      setSelectedDepartment('');
    }
  };

  const handlePermissionChange = (permission: string, checked: boolean) => {
    setPermissions(prev => 
      checked 
        ? [...prev, permission]
        : prev.filter(p => p !== permission)
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    try {
      const token = localStorage.getItem('token');
      
      // First assign user to department
      if (selectedDepartment) {
        await fetch(`${getBackendUrl()}/api/user-permissions/assign-department`, {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${token}`,
            'Content-Type': 'application/json'
          },
          body: JSON.stringify({
            userId: selectedUser,
            departmentId: selectedDepartment
          })
        });
      }

      // Then update permissions
      const response = await fetch(`${getBackendUrl()}/api/user-permissions/update-permissions`, {
        method: 'PUT',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          userId: selectedUser,
          permissions: permissions
        })
      });

      if (response.ok) {
        onSave();
      } else {
        const errorData = await response.json();
        setError(errorData.error || 'Failed to update permissions');
      }
    } catch (error) {
      console.error('Error updating permissions:', error);
      setError('Failed to update permissions. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-gray-600 bg-opacity-50 overflow-y-auto h-full w-full z-50">
      <div className="relative top-20 mx-auto p-5 border w-[500px] shadow-lg rounded-md bg-white">
        <div className="mt-3">
          <h3 className="text-lg font-medium text-gray-900 mb-4">Manage User Permissions</h3>
          
          {error && (
            <div className="mb-4 p-3 bg-red-100 border border-red-400 text-red-700 rounded">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label htmlFor="user" className="block text-sm font-medium text-gray-700 mb-1">
                Select User *
              </label>
              <select
                id="user"
                value={selectedUser}
                onChange={(e) => handleUserChange(e.target.value)}
                className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                required
              >
                <option value="">Select a user</option>
                {users.map((user) => (
                  <option key={user.id} value={user.id}>
                    {user.displayName} ({user.uid})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="department" className="block text-sm font-medium text-gray-700 mb-1">
                Department
              </label>
              <select
                id="department"
                value={selectedDepartment}
                onChange={(e) => setSelectedDepartment(e.target.value)}
                className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
              >
                <option value="">No department assigned</option>
                {departments.map((dept) => (
                  <option key={dept.id} value={dept.id}>
                    {dept.name} ({dept.type})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Permissions
              </label>
              <div className="space-y-2">
                {availablePermissions.map((permission) => (
                  <label key={permission.value} className="flex items-center">
                    <input
                      type="checkbox"
                      checked={permissions.includes(permission.value)}
                      onChange={(e) => handlePermissionChange(permission.value, e.target.checked)}
                      className="rounded border-gray-300 text-blue-600 shadow-sm focus:border-blue-500 focus:ring-blue-500"
                    />
                    <span className="ml-2 text-sm text-gray-700">{permission.label}</span>
                  </label>
                ))}
              </div>
            </div>
            
            <div className="flex justify-end space-x-3 mt-6">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 text-gray-700 bg-gray-200 hover:bg-gray-300 rounded-lg"
                disabled={loading}
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-2 bg-purple-600 hover:bg-purple-700 text-white rounded-lg disabled:opacity-50"
                disabled={loading || !selectedUser}
              >
                {loading ? 'Updating...' : 'Update Permissions'}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}

interface UserDepartmentModalProps {
  user: User;
  onClose: () => void;
  onSave: () => void;
}

function UserDepartmentModal({ user, onClose, onSave }: UserDepartmentModalProps) {
  const [selectedDepartments, setSelectedDepartments] = useState<string[]>([]);
  const [departmentPermissions, setDepartmentPermissions] = useState<{[department: string]: string[]}>({});
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [availableDepartments, setAvailableDepartments] = useState<any[]>([]);
  const [availablePermissions, setAvailablePermissions] = useState<{[department: string]: any[]}>({});

  useEffect(() => {
    fetchDepartmentsAndPermissions();
    fetchUserDepartments();
  }, []);

  const fetchDepartmentsAndPermissions = async () => {
    try {
      const token = localStorage.getItem('token');
      const response = await fetch(`${getBackendUrl()}/api/department-management/departments`, {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });

      if (response.ok) {
        const data = await response.json();
        const permissionsMap: {[department: string]: any[]} = {};
        
        // Set both departments and permissions
        setAvailableDepartments(data.data || []);
        
        data.data.forEach((dept: any) => {
          permissionsMap[dept.id] = dept.availablePermissions;
        });
        setAvailablePermissions(permissionsMap);
      }
    } catch (error) {
      console.error('Error fetching departments and permissions:', error);
    }
  };

  const fetchUserDepartments = async () => {
    try {
      const token = localStorage.getItem('token');
      const response = await fetch(`${getBackendUrl()}/api/department-management/user/${user.id}/departments`, {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });

      if (response.ok) {
        const data = await response.json();
        console.log('User departments data:', data.data); // Debug log
        
        // Convert the response to match the expected format
        // departmentType is the ID (like "ADMISSION"), and we need to match it with availableDepartments
        const departments = data.data.map((item: any) => item.departmentType);
        const permissions: {[department: string]: string[]} = {};
        
        data.data.forEach((item: any) => {
          // Convert permissions object to array of permission keys that are true
          const enabledPermissions = Object.keys(item.permissions || {}).filter(key => item.permissions[key] === true);
          permissions[item.departmentType] = enabledPermissions;
        });
        
        console.log('Parsed departments:', departments); // Debug log
        console.log('Parsed permissions:', permissions); // Debug log
        
        setSelectedDepartments(departments);
        setDepartmentPermissions(permissions);
      } else {
        console.error('Failed to fetch user departments:', response.status);
      }
    } catch (error) {
      console.error('Error fetching user departments:', error);
    }
  };

  const handleDepartmentChange = (departmentId: string, checked: boolean) => {
    if (checked) {
      setSelectedDepartments(prev => [...prev, departmentId]);
      // Initialize permissions for this department if not exists
      if (!departmentPermissions[departmentId]) {
        setDepartmentPermissions(prev => ({
          ...prev,
          [departmentId]: []
        }));
      }
    } else {
      setSelectedDepartments(prev => prev.filter(id => id !== departmentId));
      // Remove permissions for this department
      setDepartmentPermissions(prev => {
        const updated = { ...prev };
        delete updated[departmentId];
        return updated;
      });
    }
  };

  const handlePermissionChange = (departmentId: string, permission: string, checked: boolean) => {
    setDepartmentPermissions(prev => ({
      ...prev,
      [departmentId]: checked 
        ? [...(prev[departmentId] || []), permission]
        : (prev[departmentId] || []).filter(p => p !== permission)
    }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    try {
      const token = localStorage.getItem('token');
      
      // Prepare department assignments in the format expected by the API
      const departments = selectedDepartments.map(department => {
        const permissions: {[key: string]: boolean} = {};
        (departmentPermissions[department] || []).forEach(permission => {
          permissions[permission] = true;
        });
        
        return {
          departmentType: department,
          permissions
        };
      });
      
      // Update user departments and permissions
      const response = await fetch(`${getBackendUrl()}/api/department-management/user/${user.id}/departments`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          departments
        })
      });

      if (response.ok) {
        onSave();
      } else {
        const errorData = await response.json();
        setError(errorData.error || 'Failed to update user departments');
      }
    } catch (error) {
      console.error('Error updating user departments:', error);
      setError('Failed to update user departments. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleSelectAllPermissions = (departmentId: string, checked: boolean) => {
    const allPermissions = (availablePermissions[departmentId] || []).map((p: any) => p.key);
    setDepartmentPermissions(prev => ({
      ...prev,
      [departmentId]: checked ? allPermissions : []
    }));
  };

  const isAllPermissionsSelected = (departmentId: string) => {
    const allPermissions = (availablePermissions[departmentId] || []).map((p: any) => p.key);
    const selectedPerms = departmentPermissions[departmentId] || [];
    return allPermissions.length > 0 && allPermissions.every(p => selectedPerms.includes(p));
  };

  return (
    <div className="fixed inset-0 bg-black/50 backdrop-blur-sm overflow-y-auto h-full w-full z-50 flex items-center justify-center p-4">
      <div className="relative w-full max-w-3xl bg-white rounded-2xl shadow-2xl border border-[#b3cde0]/30 max-h-[90vh] overflow-hidden flex flex-col">
        {/* Header */}
        <div className="bg-gradient-to-r from-[#011f4b] to-[#005b96] px-6 py-5 flex justify-between items-center">
          <h3 className="text-xl font-bold text-white">
            Manage Departments for {user.employeeDetails?.displayName || user.uid}
          </h3>
          <button
            onClick={onClose}
            className="text-white/80 hover:text-white transition-colors"
          >
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>
          
        {error && (
          <div className="mx-6 mt-4 p-4 bg-gradient-to-r from-red-50 to-rose-50 border-2 border-red-300 text-red-800 rounded-xl">
            <p className="font-medium">{error}</p>
          </div>
        )}

        <form onSubmit={handleSubmit} className="flex flex-col flex-1 overflow-hidden">
          <div className="flex-1 overflow-y-auto px-6 py-4">
            <label className="block text-sm font-semibold text-[#011f4b] mb-4">
              Assign Departments and Permissions
            </label>
            
            <div className="space-y-4">
              {availableDepartments.map((department) => (
                <div key={department.id} className="border-2 border-[#b3cde0]/40 rounded-xl overflow-hidden bg-gradient-to-r from-white to-[#f8fafc] shadow-sm hover:shadow-md transition-shadow">
                  <div className="bg-gradient-to-r from-[#b3cde0]/20 to-[#b3cde0]/10 px-4 py-3 flex items-center justify-between">
                    <label className="flex items-center cursor-pointer">
                      <input
                        type="checkbox"
                        checked={selectedDepartments.includes(department.id)}
                        onChange={(e) => handleDepartmentChange(department.id, e.target.checked)}
                        className="w-5 h-5 rounded border-2 border-[#005b96] text-[#005b96] focus:ring-2 focus:ring-[#005b96] focus:ring-offset-0 cursor-pointer"
                      />
                      <span className="ml-3 text-base font-semibold text-[#011f4b]">{department.name}</span>
                    </label>
                    
                    {selectedDepartments.includes(department.id) && (availablePermissions[department.id] || []).length > 0 && (
                      <button
                        type="button"
                        onClick={() => handleSelectAllPermissions(department.id, !isAllPermissionsSelected(department.id))}
                        className="text-sm font-medium text-[#005b96] hover:text-[#011f4b] underline transition-colors"
                      >
                        {isAllPermissionsSelected(department.id) ? 'Deselect All' : 'Select All'}
                      </button>
                    )}
                  </div>
                  
                  {selectedDepartments.includes(department.id) && (
                    <div className="px-4 py-3 space-y-2 bg-white">
                      {(availablePermissions[department.id] || []).length > 0 ? (
                        <>
                          <p className="text-xs font-medium text-gray-600 mb-3">Permissions for {department.name}:</p>
                          <div className="space-y-2">
                            {(availablePermissions[department.id] || []).map((permission: any) => (
                              <label key={permission.key} className="flex items-start hover:bg-[#b3cde0]/5 p-2 rounded-lg transition-colors cursor-pointer">
                                <input
                                  type="checkbox"
                                  checked={(departmentPermissions[department.id] || []).includes(permission.key)}
                                  onChange={(e) => handlePermissionChange(department.id, permission.key, e.target.checked)}
                                  className="mt-0.5 w-4 h-4 rounded border-2 border-[#005b96] text-[#005b96] focus:ring-2 focus:ring-[#005b96] focus:ring-offset-0 cursor-pointer"
                                />
                                <div className="ml-3 flex-1">
                                  <span className="text-sm font-medium text-gray-800">{permission.name}</span>
                                  {permission.description && (
                                    <p className="text-xs text-gray-500 mt-0.5">{permission.description}</p>
                                  )}
                                </div>
                              </label>
                            ))}
                          </div>
                        </>
                      ) : (
                        <p className="text-sm text-gray-500 italic">No permissions available for this department</p>
                      )}
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
          
          <div className="border-t border-[#b3cde0]/30 px-6 py-4 bg-gradient-to-r from-gray-50 to-white flex justify-end space-x-3">
            <button
              type="button"
              onClick={onClose}
              className="px-6 py-2.5 text-gray-700 bg-white hover:bg-gray-100 border-2 border-gray-300 rounded-xl font-medium transition-all duration-200 shadow-sm hover:shadow"
              disabled={loading}
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-6 py-2.5 bg-gradient-to-r from-[#005b96] to-[#011f4b] hover:from-[#011f4b] hover:to-[#005b96] text-white rounded-xl font-medium disabled:opacity-50 disabled:cursor-not-allowed transition-all duration-200 shadow-lg hover:shadow-xl"
              disabled={loading}
            >
              {loading ? 'Updating...' : 'Update Departments'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}