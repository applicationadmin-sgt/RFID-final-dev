'use client';

import { useState, useEffect } from 'react';
import AnalyticsDashboard from '@/components/Analytics/AnalyticsDashboard';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/Card";
import { Badge } from "@/components/ui/badge";
import { RefreshCwIcon, TrendingUpIcon, UsersIcon, ClipboardListIcon } from "lucide-react";

interface User {
  id: string;
  role: string;
  permissions: string[];
  department?: string;
}

export default function AdmissionAnalytics() {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // Get user from localStorage or auth context
    const userData = localStorage.getItem('user');
    if (userData) {
      try {
        const parsedUser = JSON.parse(userData);
        setUser({
          id: parsedUser.id,
          role: parsedUser.role,
          permissions: parsedUser.permissions || [],
          department: 'ADMISSION'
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
          <p className="text-muted-foreground">Loading admission analytics...</p>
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

  return (
    <div className="space-y-6">
      
      {/* Department Header */}
      

      {/* Main Analytics Dashboard */}
      <AnalyticsDashboard 
        userPermissions={user.permissions}
        userDepartment={user.department}
        isDepartmentSpecific={true}
        userRole={user.role}
      />

      {/* Admission-specific Information */}
      <Card>
        <CardHeader>
          <CardTitle>Admission Department Information</CardTitle>
          <CardDescription>
            Department-specific analytics and insights for student registration and card management
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <h4 className="font-semibold text-sm">Key Responsibilities</h4>
              <ul className="text-sm text-muted-foreground mt-2 space-y-1">
                <li>• Student registration and data entry</li>
                <li>• Initial card request processing</li>
                <li>• Document verification and approval</li>
                <li>• Student information management</li>
              </ul>
            </div>
            <div>
              <h4 className="font-semibold text-sm">Analytics Focus</h4>
              <ul className="text-sm text-muted-foreground mt-2 space-y-1">
                <li>• Registration completion rates</li>
                <li>• Card request processing times</li>
                <li>• Document approval workflows</li>
                <li>• Student enrollment trends</li>
              </ul>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}