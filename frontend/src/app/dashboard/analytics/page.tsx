'use client';

import { useState, useEffect } from 'react';
import AnalyticsDashboard from '@/components/Analytics/AnalyticsDashboard';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/Card";
import { Badge } from "@/components/ui/badge";
import { RefreshCwIcon, TrendingUpIcon, UsersIcon, BuildingIcon, GlobeIcon, DatabaseIcon } from "lucide-react";

interface DepartmentPermission {
  id: string;
  department: string;
  permissions: string[] | { [key: string]: boolean };
  isActive: boolean;
}

interface User {
  id: string;
  role: string;
  permissions?: string[];
  departmentPermissions?: DepartmentPermission[];
  department?: string;
}

export default function GlobalAnalytics() {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const userData = localStorage.getItem('user');
    if (userData) {
      try {
        const parsedUser = JSON.parse(userData);
        setUser({
          id: parsedUser.id,
          role: parsedUser.role,
          permissions: parsedUser.permissions || [],
          departmentPermissions: parsedUser.departmentPermissions || [],
        });
      } catch (error) {
        console.error('Error parsing user data:', error);
      }
    }
    setLoading(false);
  }, []);

  if (loading) {
    return (
      <div className="flex items-center justify-center h-96">
        <div className="text-center">
          <RefreshCwIcon className="h-8 w-8 animate-spin mx-auto mb-4" />
          <p className="text-muted-foreground">Loading global analytics...</p>
        </div>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="text-center py-12">
        <p className="text-red-500">Authentication required</p>
      </div>
    );
  }

  // Check if user has global analytics permissions
  const hasGlobalAccess = user.role?.toLowerCase() === 'superadmin' || 
    user.role?.toLowerCase() === 'admin' ||
    user.departmentPermissions?.some(dept => {
      if (Array.isArray(dept.permissions)) {
        return dept.permissions.includes('view_analytics') || dept.permissions.includes('Analytics');
      } else if (dept.permissions && typeof dept.permissions === 'object') {
        return dept.permissions.view_analytics === true || dept.permissions.Analytics === true;
      }
      return false;
    });
  
  if (!hasGlobalAccess) {
    return (
      <div className="text-center py-12">
        <p className="text-red-500">Access denied. You need global analytics permissions to view this page.</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      

      <AnalyticsDashboard 
        userPermissions={user.role?.toLowerCase() === 'superadmin' ? ['superadmin'] : (user.departmentPermissions || [])}
        userDepartment={undefined} // Global view
        userRole={user.role}
      />
    </div>
  );
}