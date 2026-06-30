'use client';

import { useState, useEffect } from 'react';
import { getApiEndpoint, getBackendUrl } from '@/lib/config';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/Card";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { CalendarIcon, SearchIcon, FilterIcon, TrendingUpIcon, UsersIcon, ClipboardListIcon, RefreshCwIcon, ChevronLeft, ChevronRight, AlertCircleIcon, BarChart3Icon } from "lucide-react";
import { format } from "date-fns";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, BarChart, Bar, PieChart, Pie, Cell } from 'recharts';
import { cn } from "@/lib/utils";
import LeaderboardDashboard from "./LeaderboardDashboard";

interface AnalyticsData {
  summary: {
    activeCards: number;
    pendingRequests: number;
    reissueRequests: number;
    trends?: {
      activeCards?: string;
      pendingRequests?: string;
      reissueRequests?: string;
    };
  };
  departmentBreakdown?: Array<{
    name: string;
    activeCards: number;
    pending: number;
    reissue: number;
  }>;
  facultyBreakdown?: Array<{
    name: string;
    code: string;
    activeCards: number;
    pending: number;
    reissue: number;
    departmentCount: number;
  }>;
  monthlyTrends: Array<{
    month: string;
    cards: number;
    reissue: number;
  }>;
  recentActivity?: Array<{
    id: string;
    cardId: string;
    name: string;
    type: string;
    status: string;
    date: string;
  }>;
  departmentCardHolders?: Array<{
    id: string;
    cardId: string;
    name: string;
    type: string;
    details: string;
    status: string;
    date: string;
  }>;
  allCardHolders?: {
    data: Array<{
      id: string;
      cardId: string;
      name: string;
      type: string;
      details: string;
      status: string;
      date: string;
    }>;
    total: number;
    page: number;
    totalPages: number;
  };
}

interface DepartmentPermission {
  id: string;
  department: string;
  permissions: string[] | { [key: string]: boolean };
  isActive: boolean;
}

interface AnalyticsDashboardProps {
  userPermissions: string[] | DepartmentPermission[];
  userDepartment?: string;
  isDepartmentSpecific?: boolean;
  userRole?: string;
}

const DEPARTMENTS = [
  'All Departments',
  'ADMISSION',
  'REGISTRAR', 
  'HR_TEACHING',
  'HR_NON_TEACHING'
];

const STATUS_OPTIONS = [
  'All Status',
  'approved',
  'pending',
  'rejected'
];

const COLORS = ['#3b82f6', '#10b981', '#f59e0b', '#ef4444'];

export default function AnalyticsDashboard({ userPermissions, userDepartment, isDepartmentSpecific = false, userRole }: AnalyticsDashboardProps) {
  const [analyticsData, setAnalyticsData] = useState<AnalyticsData | null>(null);
  const [loading, setLoading] = useState(true);
  const [isSearching, setIsSearching] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Filters
  const [selectedDepartment, setSelectedDepartment] = useState(isDepartmentSpecific && userDepartment ? userDepartment : 'All Departments');
  const [selectedStatus, setSelectedStatus] = useState('All Status');
  const [searchTerm, setSearchTerm] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');

  // Pagination for card holders
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const itemsPerPage = 10;

  // Controlled tab state
  const [activeTab, setActiveTab] = useState<string>('trends');

  // Check if user is superadmin or admin
  const isSuperAdmin = userRole?.toLowerCase() === 'superadmin' || userRole?.toLowerCase() === 'admin';

  // Check if user has global analytics access
  // Check for analytics permissions in department permissions
  const checkPermission = (permissionName: string) => {
    if (Array.isArray(userPermissions) && userPermissions.length > 0) {
      // Check if it's department permissions array
      if (typeof userPermissions[0] === 'object' && 'department' in userPermissions[0]) {
        return (userPermissions as DepartmentPermission[]).some(dept => {
          if (Array.isArray(dept.permissions)) {
            return dept.permissions.includes(permissionName);
          } else if (dept.permissions && typeof dept.permissions === 'object') {
            return dept.permissions[permissionName] === true;
          }
          return false;
        });
      } else {
        // Legacy string array format
        return (userPermissions as string[]).includes(permissionName);
      }
    }
    return false;
  };

  const hasGlobalAccess = isSuperAdmin || checkPermission('view_analytics') || checkPermission('Analytics') || checkPermission('superadmin') || checkPermission('department_analytics');
  const hasDepartmentAccess = checkPermission('view_analytics') || checkPermission('Analytics') || checkPermission('department_analytics');

  // Available departments based on permissions
  // If user has ANY analytics permission or is superadmin, they can view all departments
  const availableDepartments = (isSuperAdmin || hasGlobalAccess || hasDepartmentAccess)
    ? DEPARTMENTS 
    : userDepartment 
      ? ['All Departments', userDepartment] 
      : ['All Departments'];

  const fetchAnalytics = async (isInitialLoad = false) => {
    try {
      // Only show full loading on initial load, use isSearching for filter changes
      if (isInitialLoad) {
        setLoading(true);
      } else {
        setIsSearching(true);
      }
      setError(null);

      const params = new URLSearchParams();
      if (selectedDepartment !== 'All Departments') params.append('department', selectedDepartment);
      if (selectedStatus !== 'All Status') params.append('status', selectedStatus);
      if (searchTerm) params.append('search', searchTerm);
      if (startDate) params.append('startDate', startDate);
      if (endDate) params.append('endDate', endDate);
      
      // Add pagination for global analytics
      if ((isSuperAdmin || hasGlobalAccess) && selectedDepartment === 'All Departments') {
        params.append('page', currentPage.toString());
        params.append('limit', itemsPerPage.toString());
      }

      const baseURL = `${getBackendUrl()}/api`;
      const endpoint = (isSuperAdmin || hasGlobalAccess) && selectedDepartment === 'All Departments'
        ? `${baseURL}/analytics/global?${params}`
        : selectedDepartment !== 'All Departments'
          ? `${baseURL}/analytics/department/${selectedDepartment}?${params}`
          : `${baseURL}/analytics/dashboard?${params}`;

      const response = await fetch(endpoint, {
        headers: {
          'Authorization': `Bearer ${localStorage.getItem('token')}`,
          'Content-Type': 'application/json',
        },
      });

      if (!response.ok) {
        throw new Error(`Failed to fetch analytics: ${response.status}`);
      }

      const data = await response.json();
      if (data.success) {
        setAnalyticsData(data.data);
      } else {
        throw new Error(data.error || 'Failed to fetch analytics');
      }
    } catch (error: any) {
      console.error('Analytics fetch error:', error);
      setError(error.message || 'Failed to load analytics data');
    } finally {
      setLoading(false);
      setIsSearching(false);
    }
  };

  useEffect(() => {
    fetchAnalytics(true); // Initial load with full loading screen
  }, []);

  useEffect(() => {
    setCurrentPage(1); // Reset to page 1 when filters change
    
    // Debounce search: wait 500ms after user stops typing
    const timeoutId = setTimeout(() => {
      fetchAnalytics(false); // Filter changes don't show full loading
    }, searchTerm ? 500 : 0); // Only debounce when there's a search term
    
    return () => clearTimeout(timeoutId);
  }, [selectedDepartment, selectedStatus, searchTerm, startDate, endDate]);

  useEffect(() => {
    if (currentPage > 1) {
      fetchAnalytics(false); // Page changes don't show full loading
    }
  }, [currentPage]);

  const resetFilters = () => {
    setSelectedDepartment('All Departments');
    setSelectedStatus('All Status');
    setSearchTerm('');
    setStartDate('');
    setEndDate('');
    setCurrentPage(1);
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 p-8">
        <div className="max-w-md mx-auto">
          <Card className="p-6 text-center">
            <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4 animate-pulse">
              <RefreshCwIcon className="h-8 w-8 text-gray-400 animate-spin" />
            </div>
            <h3 className="text-xl font-semibold text-gray-900 mb-2">Loading Analytics</h3>
            <p className="text-gray-600">Gathering insights from your data...</p>
          </Card>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen bg-gray-50 p-8">
        <div className="max-w-md mx-auto">
          <Card className="p-6 text-center">
            <div className="w-16 h-16 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-4">
              <AlertCircleIcon className="w-8 h-8 text-red-500" />
            </div>
            <h3 className="text-xl font-semibold text-gray-900 mb-2">Analytics Unavailable</h3>
            <p className="text-red-600 mb-6">Error loading analytics: {error}</p>
            <button
              onClick={() => fetchAnalytics(true)}
              className="px-6 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg font-medium transition-colors flex items-center justify-center gap-2 mx-auto"
            >
              <RefreshCwIcon className="h-4 w-4" />
              Try Again
            </button>
          </Card>
        </div>
      </div>
    );
  }

  if (!analyticsData) {
    return (
      <div className="min-h-screen bg-gray-50 p-8">
        <div className="max-w-md mx-auto">
          <Card className="p-6 text-center">
            <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4">
              <BarChart3Icon className="w-8 h-8 text-gray-400" />
            </div>
            <h3 className="text-xl font-semibold text-gray-900 mb-2">Loading Analytics</h3>
            <p className="text-gray-600">Please wait while we load your data...</p>
          </Card>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 p-8">
      <div className="max-w-7xl mx-auto space-y-6">
        {/* Header */}
        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-4">
              <div className="w-12 h-12 bg-blue-600 rounded-lg flex items-center justify-center">
                <ClipboardListIcon className="h-6 w-6 text-white" />
              </div>
              <div>
                <h1 className="text-2xl font-bold text-gray-900">
                  {userDepartment
                    ?.toLowerCase()
                    .split(/[\s_-]+/)
                    .map(word => word.charAt(0).toUpperCase() + word.slice(1))
                    .join('')} Department Analytics
                </h1>
                <p className="text-gray-500 text-sm mt-1">Comprehensive analytics for student registration and card management</p>
              </div>
            </div>
            <div className="flex gap-3">
              <Button
                onClick={() => fetchAnalytics(false)}
                disabled={isSearching}
                variant="outline"
                className="flex items-center gap-2"
              >
                <RefreshCwIcon className={`h-4 w-4 ${isSearching ? 'animate-spin' : ''}`} />
                Refresh Data
              </Button>
              <Button
                onClick={() => setActiveTab('leaderboard')}
                className="flex items-center gap-2"
              >
                <TrendingUpIcon className="h-4 w-4" />
                View Leaderboard
              </Button>
            </div>
          </div>
        </div>

        {/* Filters */}
        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
          <div className="flex items-center gap-3 mb-6">
            <FilterIcon className="h-5 w-5 text-gray-600" />
            <h2 className="text-lg font-semibold text-gray-900">Filters</h2>
          </div>
          <div className={cn(
            "grid grid-cols-1 gap-4",
            isDepartmentSpecific 
              ? "md:grid-cols-2 lg:grid-cols-3" 
              : "md:grid-cols-2 lg:grid-cols-4"
          )}>
            {/* Department Filter - Hidden in department-specific mode */}
            {!isDepartmentSpecific && (
              <div className="space-y-2">
                <label className="text-sm font-medium text-gray-700">
                  Department
                </label>
                <Select value={selectedDepartment} onValueChange={setSelectedDepartment}>
                  <SelectTrigger>
                    <SelectValue placeholder="Select department" />
                  </SelectTrigger>
                  <SelectContent>
                    {availableDepartments.map(dept => (
                      <SelectItem key={dept} value={dept}>{dept}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            )}

            {/* Status Filter */}
            <div className="space-y-2">
              <label className="text-sm font-medium text-gray-700">
                Status
              </label>
              <Select value={selectedStatus} onValueChange={setSelectedStatus}>
                <SelectTrigger>
                  <SelectValue placeholder="Select status" />
                </SelectTrigger>
                <SelectContent>
                  {STATUS_OPTIONS.map(status => (
                    <SelectItem key={status} value={status}>{status}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {/* Start Date */}
            <div className="space-y-2">
              <label className="text-sm font-medium text-gray-700">
                Start Date
              </label>
              <input
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
              />
            </div>

            {/* End Date */}
            <div className="space-y-2">
              <label className="text-sm font-medium text-gray-700">
                End Date
              </label>
              <input
                type="date"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
              />
            </div>
          </div>
        </div>

        {/* Summary Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Active Cards</CardTitle>
              <UsersIcon className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">
                {analyticsData?.summary?.activeCards?.toLocaleString() || '0'}
              </div>
              <p className="text-xs text-muted-foreground">
                {analyticsData?.summary?.trends?.activeCards ?? 'Real-time count'}
              </p>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Pending Requests</CardTitle>
              <ClipboardListIcon className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">
                {analyticsData?.summary?.pendingRequests?.toLocaleString() || '0'}
              </div>
              <p className="text-xs text-muted-foreground">
                {analyticsData?.summary?.trends?.pendingRequests ?? 'Awaiting approval'}
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Reissue Requests</CardTitle>
              <RefreshCwIcon className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">
                {analyticsData?.summary?.reissueRequests?.toLocaleString() || '0'}
              </div>
              <p className="text-xs text-muted-foreground">
                {analyticsData?.summary?.trends?.reissueRequests ?? 'Card replacements'}
              </p>
            </CardContent>
          </Card>
        </div>

        {/* Charts and Tables */}
        <div className="bg-white/90 backdrop-blur-sm rounded-3xl shadow-2xl border border-[#b3cde0]/30 p-8">
          <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-6">
            <div className="flex items-center gap-3 mb-6">
              <div className="w-2 h-8 bg-gradient-to-b from-[#005b96] to-[#6497b1] rounded-full"></div>
              <h2 className="text-xl font-bold text-[#011f4b]">Analytics Overview</h2>
            </div>
            
            <TabsList className="bg-gradient-to-r from-[#f8fafc] to-[#f1f5f9] border border-[#b3cde0]/30 rounded-2xl p-2">
              <TabsTrigger 
                value="trends" 
                className="data-[state=active]:bg-gradient-to-r data-[state=active]:from-[#005b96] data-[state=active]:to-[#6497b1] data-[state=active]:text-white rounded-xl font-semibold transition-all duration-200"
              >
                Monthly Trends
              </TabsTrigger>
              {/* Show Department Breakdown only when All Departments is selected */}
              {(isSuperAdmin || hasGlobalAccess) && selectedDepartment === 'All Departments' && analyticsData?.departmentBreakdown && (
                <TabsTrigger 
                  value="departments"
                  className="data-[state=active]:bg-gradient-to-r data-[state=active]:from-[#005b96] data-[state=active]:to-[#6497b1] data-[state=active]:text-white rounded-xl font-semibold transition-all duration-200"
                >
                  Department Breakdown
                </TabsTrigger>
              )}
              {/* Show Faculty Breakdown only when All Departments is selected */}
              {(isSuperAdmin || hasGlobalAccess) && selectedDepartment === 'All Departments' && analyticsData?.facultyBreakdown && (
                <TabsTrigger 
                  value="faculties"
                  className="data-[state=active]:bg-gradient-to-r data-[state=active]:from-[#005b96] data-[state=active]:to-[#6497b1] data-[state=active]:text-white rounded-xl font-semibold transition-all duration-200"
                >
                  Faculty Breakdown
                </TabsTrigger>
              )}
              {/* Show Card Holders for specific department OR all departments */}
              {((selectedDepartment !== 'All Departments' && analyticsData?.departmentCardHolders) || 
                (selectedDepartment === 'All Departments' && analyticsData?.allCardHolders)) && (
                <TabsTrigger 
                  value="activity"
                  className="data-[state=active]:bg-gradient-to-r data-[state=active]:from-[#005b96] data-[state=active]:to-[#6497b1] data-[state=active]:text-white rounded-xl font-semibold transition-all duration-200"
                >
                  Card Holders
                </TabsTrigger>
              )}
              <TabsTrigger 
                value="leaderboard"
                className="data-[state=active]:bg-gradient-to-r data-[state=active]:from-[#10b981] data-[state=active]:to-[#34d399] data-[state=active]:text-white rounded-xl font-semibold transition-all duration-200"
              >
                Leaderboard
              </TabsTrigger>
            </TabsList>

            <TabsContent value="trends" className="space-y-6">
              <div className="bg-gradient-to-br from-[#f8fafc] to-[#f1f5f9] rounded-2xl border border-[#b3cde0]/30 p-8">
                <div className="flex items-center gap-3 mb-6">
                  <div className="w-10 h-10 bg-gradient-to-r from-[#005b96] to-[#6497b1] rounded-xl flex items-center justify-center">
                    <svg className="w-5 h-5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 7h8m0 0v8m0-8l-8 8-4-4-6 6" /></svg>
                  </div>
                  <div>
                    <h3 className="text-xl font-bold text-[#011f4b]">Monthly Trends</h3>
                    <p className="text-[#03396c]">Card issuance and reissue requests over time</p>
                  </div>
                </div>
                <div className="bg-white/80 rounded-2xl border border-[#b3cde0]/20 p-6">
                  <ResponsiveContainer width="100%" height={400}>
                    <LineChart 
                      data={analyticsData?.monthlyTrends || []}
                      margin={{ top: 20, right: 30, left: 20, bottom: 60 }}
                    >
                      <CartesianGrid strokeDasharray="3 3" stroke="#b3cde0" opacity={0.3} />
                      <XAxis 
                        dataKey="month" 
                        stroke="#03396c" 
                        fontSize={12}
                        tick={{ fontSize: 12 }}
                        axisLine={{ stroke: '#03396c' }}
                        tickLine={{ stroke: '#03396c' }}
                      />
                      <YAxis 
                        stroke="#03396c" 
                        fontSize={12}
                        tick={{ fontSize: 12 }}
                        domain={[0, 'dataMax']}
                        axisLine={{ stroke: '#03396c' }}
                        tickLine={{ stroke: '#03396c' }}
                      />
                      <Tooltip 
                        contentStyle={{ 
                          backgroundColor: 'rgba(255,255,255,0.98)', 
                          border: '1px solid #b3cde0', 
                          borderRadius: '8px',
                          boxShadow: '0 4px 12px rgba(0,0,0,0.15)',
                          padding: '12px'
                        }}
                        labelStyle={{
                          fontWeight: 'bold',
                          color: '#011f4b',
                          marginBottom: '8px',
                          fontSize: '14px'
                        }}
                        formatter={(value: any, name: string) => {
                          return [value, name];
                        }}
                        cursor={{ strokeDasharray: '3 3' }}
                      />
                      <Line 
                        type="monotone" 
                        dataKey="cards" 
                        stroke="#005b96" 
                        name="Cards Issued" 
                        strokeWidth={2}
                        dot={false}
                        activeDot={{ r: 4, fill: '#005b96', strokeWidth: 0 }}
                      />
                      <Line 
                        type="monotone" 
                        dataKey="reissue" 
                        stroke="#10b981" 
                        name="Reissue Requests" 
                        strokeWidth={2}
                        dot={false}
                        activeDot={{ r: 4, fill: '#10b981', strokeWidth: 0 }}
                      />
                    </LineChart>
                  </ResponsiveContainer>
                  
                  {/* Custom Legend */}
                  <div className="flex justify-center items-center gap-8 mt-4 pb-4">
                    <div className="flex items-center gap-2">
                      <div className="w-4 h-0.5 bg-[#005b96]"></div>
                      <span className="text-sm text-[#03396c] font-medium">Cards Issued</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <div className="w-4 h-0.5 bg-[#10b981]"></div>
                      <span className="text-sm text-[#03396c] font-medium">Reissue Requests</span>
                    </div>
                  </div>
                </div>
              </div>
            </TabsContent>

            {(isSuperAdmin || hasGlobalAccess) && selectedDepartment === 'All Departments' && analyticsData?.departmentBreakdown && (
              <TabsContent value="departments" className="space-y-6">
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
                  <div className="lg:col-span-5 bg-gradient-to-br from-[#f8fafc] to-[#f1f5f9] rounded-2xl border border-[#b3cde0]/30 p-8">
                    <div className="flex items-center gap-3 mb-6">
                      <div className="w-10 h-10 bg-gradient-to-r from-[#005b96] to-[#6497b1] rounded-xl flex items-center justify-center">
                        <svg className="w-5 h-5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" /></svg>
                      </div>
                      <div>
                        <h3 className="text-lg font-bold text-[#011f4b]">Department Breakdown</h3>
                        <p className="text-[#03396c] text-sm">Cards by department</p>
                      </div>
                    </div>
                    <div className="bg-white/80 rounded-2xl border border-[#b3cde0]/20 p-6 pb-3">
                      <ResponsiveContainer width="100%" height={450}>
                        <BarChart 
                          data={analyticsData?.departmentBreakdown || []}
                          margin={{ top: 0, right: -2, left: -41, bottom: -30 }}
                          barCategoryGap="20%"
                        >
                          <CartesianGrid strokeDasharray="3 3" stroke="#b3cde0" opacity={0.3} />
                          <XAxis 
                            dataKey="name" 
                            stroke="#03396c" 
                            fontSize={11}
                            tick={{ fontSize: 11, angle: -45, textAnchor: 'end' }}
                            axisLine={{ stroke: '#03396c' }}
                            tickLine={{ stroke: '#03396c' }}
                            height={80}
                            interval={0}
                          />
                          <YAxis 
                            stroke="#03396c" 
                            fontSize={11}
                            tick={{ fontSize: 11 }}
                            axisLine={{ stroke: '#03396c' }}
                            tickLine={{ stroke: '#03396c' }}
                          />
                          <Tooltip 
                            contentStyle={{ 
                              backgroundColor: 'rgba(255,255,255,0.98)', 
                              border: '1px solid #b3cde0', 
                              borderRadius: '8px',
                              boxShadow: '0 4px 12px rgba(0,0,0,0.15)',
                              padding: '12px'
                            }}
                            labelStyle={{
                              fontWeight: 'bold',
                              color: '#011f4b',
                              marginBottom: '8px',
                              fontSize: '14px'
                            }}
                            formatter={(value: any, name: string) => {
                              const labels: { [key: string]: string } = {
                                'activeCards': 'Active Cards',
                                'pending': 'Pending',
                                'reissue': 'Reissue'
                              };
                              return [value, labels[name] || name];
                            }}
                            cursor={{ fill: 'rgba(0, 91, 150, 0.1)' }}
                          />
                          <Bar dataKey="activeCards" fill="#005b96" name="Active Cards" radius={[4, 4, 0, 0]} barSize={35} />
                          <Bar dataKey="pending" fill="#f59e0b" name="Pending" radius={[4, 4, 0, 0]} barSize={35} />
                          <Bar dataKey="reissue" fill="#ef4444" name="Reissue" radius={[4, 4, 0, 0]} barSize={35} />
                        </BarChart>
                      </ResponsiveContainer>
                      
                      {/* Custom Legend */}
                      <div className="flex justify-center items-center gap-6 mt-2 pb-2">
                        <div className="flex items-center gap-2">
                          <div className="w-3 h-3 bg-[#005b96] rounded-sm"></div>
                          <span className="text-sm text-[#03396c] font-medium">Active Cards</span>
                        </div>
                        <div className="flex items-center gap-2">
                          <div className="w-3 h-3 bg-[#f59e0b] rounded-sm"></div>
                          <span className="text-sm text-[#03396c] font-medium">Pending</span>
                        </div>
                        <div className="flex items-center gap-2">
                          <div className="w-3 h-3 bg-[#ef4444] rounded-sm"></div>
                          <span className="text-sm text-[#03396c] font-medium">Reissue</span>
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className="lg:col-span-7 bg-gradient-to-br from-[#f8fafc] to-[#f1f5f9] rounded-2xl border border-[#b3cde0]/30 p-8">
                    <div className="flex items-center gap-3 mb-6">
                      <div className="w-10 h-10 bg-gradient-to-r from-[#005b96] to-[#6497b1] rounded-xl flex items-center justify-center">
                        <svg className="w-5 h-5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 3.055A9.001 9.001 0 1020.945 13H11V3.055z" /><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M20.488 9H15V3.512A9.025 9.025 0 0120.488 9z" /></svg>
                      </div>
                      <div>
                        <h3 className="text-lg font-bold text-[#011f4b]">Department Distribution</h3>
                        <p className="text-[#03396c] text-sm">Active cards by department</p>
                      </div>
                    </div>
                    <div className="bg-white/80 rounded-2xl border border-[#b3cde0]/20 p-6">
                      <ResponsiveContainer width="100%" height={400}>
                        <PieChart>
                          <Pie
                            data={analyticsData?.departmentBreakdown || []}
                            cx="50%"
                            cy="50%"
                            labelLine={false}
                            label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                            outerRadius={120}
                            fill="#8884d8"
                            dataKey="activeCards"
                          >
                            {(analyticsData?.departmentBreakdown || []).map((entry, index) => (
                              <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                            ))}
                          </Pie>
                          <Tooltip 
                            contentStyle={{ 
                              backgroundColor: 'rgba(255,255,255,0.98)', 
                              border: '1px solid #b3cde0', 
                              borderRadius: '8px',
                              boxShadow: '0 4px 12px rgba(0,0,0,0.15)',
                              padding: '12px'
                            }}
                            formatter={(value: any, name: string) => {
                              return [value, 'Active Cards'];
                            }}
                            labelStyle={{
                              fontWeight: 'bold',
                              color: '#011f4b',
                              marginBottom: '6px',
                              fontSize: '14px'
                            }}
                          />
                        </PieChart>
                      </ResponsiveContainer>
                    </div>
                  </div>
                </div>
              </TabsContent>
            )}

            {/* Faculty Breakdown Tab */}
            {(isSuperAdmin || hasGlobalAccess) && selectedDepartment === 'All Departments' && analyticsData?.facultyBreakdown && (
              <TabsContent value="faculties" className="space-y-6">
                {/* Chart Panel - Full Width with Horizontal Bars */}
                <div className="bg-gradient-to-br from-[#f8fafc] to-[#f1f5f9] rounded-2xl border border-[#b3cde0]/30 p-8">
                  <div className="flex items-center gap-3 mb-6">
                    <div className="w-10 h-10 bg-gradient-to-r from-[#005b96] to-[#6497b1] rounded-xl flex items-center justify-center">
                      <svg className="w-5 h-5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
                      </svg>
                    </div>
                    <div>
                      <h3 className="text-lg font-bold text-[#011f4b]">Faculty Breakdown</h3>
                      <p className="text-[#03396c] text-sm">Cards by faculty/school - Total {analyticsData?.facultyBreakdown?.length || 0} faculties</p>
                    </div>
                  </div>
                  <div className="bg-white/80 rounded-2xl border border-[#b3cde0]/20 p-6 pb-3">
                    <div className="max-h-[600px] overflow-y-auto pr-2">
                      <ResponsiveContainer width="100%" height={Math.max(500, (analyticsData?.facultyBreakdown?.length || 0) * 35)}>
                        <BarChart 
                          data={analyticsData?.facultyBreakdown || []}
                          layout="vertical"
                          margin={{ top: 5, right: 30, left: 5, bottom: 5 }}
                          barCategoryGap="15%"
                        >
                          <CartesianGrid strokeDasharray="3 3" stroke="#b3cde0" opacity={0.3} />
                          <XAxis 
                            type="number"
                            stroke="#03396c" 
                            fontSize={11}
                            tick={{ fontSize: 11 }}
                            axisLine={{ stroke: '#03396c' }}
                            tickLine={{ stroke: '#03396c' }}
                          />
                          <YAxis 
                            type="category"
                            dataKey="name" 
                            stroke="#03396c" 
                            fontSize={11}
                            tick={{ fontSize: 11 }}
                            axisLine={{ stroke: '#03396c' }}
                            tickLine={{ stroke: '#03396c' }}
                            width={180}
                          />
                          <Tooltip 
                            contentStyle={{ 
                              backgroundColor: 'rgba(255,255,255,0.98)', 
                              border: '1px solid #b3cde0', 
                              borderRadius: '8px',
                              boxShadow: '0 4px 12px rgba(0,0,0,0.15)',
                              padding: '12px'
                            }}
                            labelStyle={{
                              fontWeight: 'bold',
                              color: '#011f4b',
                              marginBottom: '8px',
                              fontSize: '14px'
                            }}
                            formatter={(value: any, name: string) => {
                              const labels: { [key: string]: string } = {
                                'activeCards': 'Active Cards',
                                'pending': 'Pending',
                                'reissue': 'Reissue'
                              };
                              return [value, labels[name] || name];
                            }}
                            cursor={{ fill: 'rgba(0, 91, 150, 0.1)' }}
                          />
                          <Bar dataKey="activeCards" fill="#005b96" name="Active Cards" radius={[0, 4, 4, 0]} barSize={18} />
                          <Bar dataKey="pending" fill="#f59e0b" name="Pending" radius={[0, 4, 4, 0]} barSize={18} />
                          <Bar dataKey="reissue" fill="#10b981" name="Reissue" radius={[0, 4, 4, 0]} barSize={18} />
                        </BarChart>
                      </ResponsiveContainer>
                    </div>
                    
                    {/* Custom Legend */}
                    <div className="flex justify-center items-center gap-6 mt-4 pb-2 border-t border-[#b3cde0]/20 pt-3">
                      <div className="flex items-center gap-2">
                        <div className="w-3 h-3 bg-[#005b96] rounded-sm"></div>
                        <span className="text-sm text-[#03396c] font-medium">Active Cards</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <div className="w-3 h-3 bg-[#f59e0b] rounded-sm"></div>
                        <span className="text-sm text-[#03396c] font-medium">Pending</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <div className="w-3 h-3 bg-[#10b981] rounded-sm"></div>
                        <span className="text-sm text-[#03396c] font-medium">Reissue</span>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Details Panel - Full Width with Compact Grid */}
                <div className="bg-gradient-to-br from-[#f8fafc] to-[#f1f5f9] rounded-2xl border border-[#b3cde0]/30 p-8">
                  <div className="flex items-center gap-3 mb-6">
                    <div className="w-10 h-10 bg-gradient-to-r from-[#005b96] to-[#6497b1] rounded-xl flex items-center justify-center">
                      <svg className="w-5 h-5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
                      </svg>
                    </div>
                    <div>
                      <h3 className="text-lg font-bold text-[#011f4b]">Faculty Details</h3>
                      <p className="text-[#03396c] text-sm">Detailed summary by faculty/school</p>
                    </div>
                  </div>
                  <div className="bg-white/80 rounded-2xl border border-[#b3cde0]/20 p-6">
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 max-h-[500px] overflow-y-auto pr-2">
                      {analyticsData?.facultyBreakdown?.map((faculty, index) => (
                        <div 
                          key={index}
                          className="bg-gradient-to-r from-white to-[#f8fafc] rounded-xl border border-[#b3cde0]/20 p-4 hover:shadow-lg transition-all duration-200"
                        >
                          <div className="mb-3">
                            <h4 className="text-sm font-bold text-[#011f4b] mb-1 line-clamp-2">{faculty.name}</h4>
                            <div className="flex items-center gap-2 text-xs text-[#6497b1]">
                              <Badge variant="outline" className="text-xs bg-[#005b96]/5 border-[#005b96]/20">
                                {faculty.code}
                              </Badge>
                              <span className="text-xs">• {faculty.departmentCount} Depts</span>
                            </div>
                          </div>
                          <div className="grid grid-cols-3 gap-2 border-t border-[#b3cde0]/20 pt-3">
                            <div className="text-center">
                              <div className="text-lg font-bold text-[#005b96]">{faculty.activeCards}</div>
                              <div className="text-[10px] text-[#03396c] mt-1">Active</div>
                            </div>
                            <div className="text-center border-l border-r border-[#b3cde0]/30">
                              <div className="text-lg font-bold text-[#f59e0b]">{faculty.pending}</div>
                              <div className="text-[10px] text-[#03396c] mt-1">Pending</div>
                            </div>
                            <div className="text-center">
                              <div className="text-lg font-bold text-[#10b981]">{faculty.reissue}</div>
                              <div className="text-[10px] text-[#03396c] mt-1">Reissue</div>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </TabsContent>
            )}

            {((selectedDepartment !== 'All Departments' && analyticsData?.departmentCardHolders) || 
              (selectedDepartment === 'All Departments' && analyticsData?.allCardHolders)) && (
              <TabsContent value="activity" className="space-y-6">
                <div className="bg-gradient-to-br from-[#f8fafc] to-[#f1f5f9] rounded-2xl border border-[#b3cde0]/30 p-8">
                  <div className="flex items-center justify-between mb-6">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 bg-gradient-to-r from-[#005b96] to-[#6497b1] rounded-xl flex items-center justify-center">
                        <svg className="w-5 h-5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 10h18M7 15h1m4 0h1m-7 4h12a3 3 0 003-3V8a3 3 0 00-3-3H6a3 3 0 00-3 3v8a3 3 0 003 3z" /></svg>
                      </div>
                      <div>
                        <h3 className="text-xl font-bold text-[#011f4b]">
                          {selectedDepartment !== 'All Departments' ? `${selectedDepartment} Card Holders` : 'All Card Holders'}
                        </h3>
                        <p className="text-[#03396c]">
                          {selectedDepartment !== 'All Departments'
                            ? 'All card holders in this department' 
                            : 'Card holders across all departments'
                          }
                        </p>
                      </div>
                    </div>
                    {selectedDepartment === 'All Departments' && analyticsData?.allCardHolders && (
                      <div className="text-sm text-[#6497b1] font-semibold">
                        Total: {analyticsData.allCardHolders.total} card holders
                      </div>
                    )}
                  </div>
                  {/* Search Bar for Card Holders */}
                  <div className="mb-6">
                    <div className="relative">
                      <Input
                        placeholder="Search card holders by name or ID..."
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                        className="pl-10 pr-10 bg-white/80 border-[#b3cde0] focus:border-[#005b96] focus:ring-[#005b96] rounded-xl h-11"
                      />
                      {isSearching && (
                        <div className="absolute right-3 top-1/2 transform -translate-y-1/2">
                          <RefreshCwIcon className="h-4 w-4 text-[#6497b1] animate-spin" />
                        </div>
                      )}
                    </div>
                  </div>
                  <div className="bg-white/80 rounded-2xl border border-[#b3cde0]/20 overflow-hidden">
                    <div className="overflow-x-auto">
                      <table className="w-full">
                        <thead className="bg-gradient-to-r from-[#011f4b] to-[#005b96] text-white">
                          <tr>
                            <th className="text-left p-4 font-semibold">Card ID</th>
                            <th className="text-left p-4 font-semibold">Name</th>
                            <th className="text-left p-4 font-semibold">Type</th>
                            <th className="text-left p-4 font-semibold">Details</th>
                            <th className="text-left p-4 font-semibold">Status</th>
                            <th className="text-left p-4 font-semibold">Date</th>
                          </tr>
                        </thead>
                        <tbody>
                          {(selectedDepartment !== 'All Departments'
                            ? (analyticsData?.departmentCardHolders || []).slice(
                                (currentPage - 1) * itemsPerPage,
                                currentPage * itemsPerPage
                              )
                            : analyticsData?.allCardHolders?.data || []
                          ).map((item, index) => (
                            <tr key={item.id} className={`${index % 2 === 0 ? 'bg-white/50' : 'bg-[#f8fafc]/50'} hover:bg-[#b3cde0]/20 transition-colors`}>
                              <td className="p-4 font-semibold text-[#011f4b]">{item.cardId}</td>
                              <td className="p-4 text-[#03396c]">{item.name}</td>
                              <td className="p-4">
                                <span className={`px-3 py-1 rounded-full text-xs font-semibold ${
                                  item.type === 'Student' 
                                    ? 'bg-[#005b96]/20 text-[#005b96]' 
                                    : 'bg-[#6497b1]/20 text-[#6497b1]'
                                }`}>
                                  {item.type}
                                </span>
                              </td>
                              <td className="p-4 text-sm text-[#03396c]">
                                {(item as any).details || 'N/A'}
                              </td>
                              <td className="p-4">
                                <span className={`px-3 py-1 rounded-full text-xs font-semibold ${
                                  item.status === 'Printed' 
                                    ? 'bg-green-100 text-green-800' 
                                    : 'bg-red-100 text-red-800'
                                }`}>
                                  {item.status}
                                </span>
                              </td>
                              <td className="p-4 text-sm text-[#6497b1]">
                                {format(new Date(item.date), 'PPp')}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                    
                    {/* Pagination Controls */}
                    {selectedDepartment === 'All Departments' && analyticsData?.allCardHolders && analyticsData.allCardHolders.totalPages > 1 && (
                      <div className="flex items-center justify-between px-6 py-4 border-t border-[#b3cde0]/20">
                        <div className="text-sm text-[#03396c] font-semibold">
                          Page {analyticsData.allCardHolders.page} of {analyticsData.allCardHolders.totalPages} 
                          <span className="text-[#6497b1] ml-2">({analyticsData.allCardHolders.total} total)</span>
                        </div>
                        <div className="flex gap-2">
                          <Button
                            onClick={() => {
                              setActiveTab('activity');
                              if (analyticsData.allCardHolders && analyticsData.allCardHolders.page > 1) {
                                setCurrentPage(analyticsData.allCardHolders.page - 1);
                              }
                            }}
                            disabled={!analyticsData.allCardHolders || analyticsData.allCardHolders.page <= 1}
                            className="bg-white border-2 border-[#005b96] text-[#005b96] hover:bg-[#005b96] hover:text-white disabled:opacity-50 disabled:cursor-not-allowed transition-all flex items-center gap-2"
                          >
                            <ChevronLeft className="h-4 w-4" />
                            Previous
                          </Button>
                          <Button
                            onClick={() => {
                              setActiveTab('activity');
                              if (analyticsData.allCardHolders && analyticsData.allCardHolders.page < analyticsData.allCardHolders.totalPages) {
                                setCurrentPage(analyticsData.allCardHolders.page + 1);
                              }
                            }}
                            disabled={!analyticsData.allCardHolders || analyticsData.allCardHolders.page >= analyticsData.allCardHolders.totalPages}
                            className="bg-gradient-to-r from-[#005b96] to-[#6497b1] text-white hover:from-[#011f4b] hover:to-[#005b96] disabled:opacity-50 disabled:cursor-not-allowed transition-all flex items-center gap-2"
                          >
                            Next
                            <ChevronRight className="h-4 w-4" />
                          </Button>
                        </div>
                      </div>
                    )}
                    
                    {/* Pagination for Department Card Holders */}
                    {selectedDepartment !== 'All Departments' && analyticsData?.departmentCardHolders && analyticsData.departmentCardHolders.length > itemsPerPage && (
                      <div className="flex items-center justify-between px-6 py-4 border-t border-[#b3cde0]/20">
                        <div className="text-sm text-[#03396c] font-semibold">
                          Page {currentPage} of {Math.ceil(analyticsData.departmentCardHolders.length / itemsPerPage)}
                          <span className="text-[#6497b1] ml-2">({analyticsData.departmentCardHolders.length} total)</span>
                        </div>
                        <div className="flex gap-2">
                          <Button
                            onClick={() => {
                              setActiveTab('activity');
                              if (currentPage > 1) {
                                setCurrentPage(currentPage - 1);
                              }
                            }}
                            disabled={currentPage <= 1}
                            className="bg-white border-2 border-[#005b96] text-[#005b96] hover:bg-[#005b96] hover:text-white disabled:opacity-50 disabled:cursor-not-allowed transition-all flex items-center gap-2"
                          >
                            <ChevronLeft className="h-4 w-4" />
                            Previous
                          </Button>
                          <Button
                            onClick={() => {
                              setActiveTab('activity');
                              if (analyticsData?.departmentCardHolders && currentPage < Math.ceil(analyticsData.departmentCardHolders.length / itemsPerPage)) {
                                setCurrentPage(currentPage + 1);
                              }
                            }}
                            disabled={!analyticsData?.departmentCardHolders || currentPage >= Math.ceil(analyticsData.departmentCardHolders.length / itemsPerPage)}
                            className="bg-gradient-to-r from-[#005b96] to-[#6497b1] text-white hover:from-[#011f4b] hover:to-[#005b96] disabled:opacity-50 disabled:cursor-not-allowed transition-all flex items-center gap-2"
                          >
                            Next
                            <ChevronRight className="h-4 w-4" />
                          </Button>
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              </TabsContent>
            )}
            
            <TabsContent value="leaderboard" className="space-y-6">
              <LeaderboardDashboard />
            </TabsContent>
          </Tabs>
        </div>
      </div>
    </div>
  );
}