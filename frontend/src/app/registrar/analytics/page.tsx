'use client';

import { useState, useEffect } from 'react';
import AnalyticsDashboard from '@/components/Analytics/AnalyticsDashboard';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/Card";
import { Badge } from "@/components/ui/badge";
import { RefreshCwIcon, TrendingUpIcon, UsersIcon, ClipboardListIcon, GraduationCapIcon } from "lucide-react";

interface User {
  id: string;
  role: string;
  permissions: string[];
  department?: string;
}

export default function RegistrarAnalytics() {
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
          department: 'REGISTRAR'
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
          <p className="text-muted-foreground">Loading registrar analytics...</p>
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
    <div className="container mx-auto p-6 space-y-6">
      {/* Department Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Registrar Department Analytics</h1>
          <p className="text-muted-foreground">Academic records and student card management analytics</p>
        </div>
        <Badge variant="outline" className="text-lg px-4 py-2">
          <GraduationCapIcon className="h-4 w-4 mr-2" />
          Registrar Department
        </Badge>
      </div>

      {/* Department-specific Quick Stats */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Academic Records</CardTitle>
            <GraduationCapIcon className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">1,889</div>
            <p className="text-xs text-muted-foreground">
              <TrendingUpIcon className="inline h-3 w-3 mr-1" />
              +6.2% from last semester
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Card Renewals</CardTitle>
            <ClipboardListIcon className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">342</div>
            <p className="text-xs text-muted-foreground">
              This semester
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Active Cards</CardTitle>
            <RefreshCwIcon className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">1,866</div>
            <p className="text-xs text-muted-foreground">
              98.8% active rate
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Processing Queue</CardTitle>
            <ClipboardListIcon className="h-4 w-4 text-orange-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">23</div>
            <p className="text-xs text-muted-foreground">
              Awaiting processing
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Main Analytics Dashboard */}
      <AnalyticsDashboard 
        userPermissions={user.permissions}
        userDepartment={user.department}
      />

      {/* Registrar-specific Information */}
      <Card>
        <CardHeader>
          <CardTitle>Registrar Department Information</CardTitle>
          <CardDescription>
            Department-specific analytics and insights for academic records and card management
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <h4 className="font-semibold text-sm">Key Responsibilities</h4>
              <ul className="text-sm text-muted-foreground mt-2 space-y-1">
                <li>• Academic record maintenance</li>
                <li>• Card renewal processing</li>
                <li>• Student status verification</li>
                <li>• Graduation card updates</li>
              </ul>
            </div>
            <div>
              <h4 className="font-semibold text-sm">Analytics Focus</h4>
              <ul className="text-sm text-muted-foreground mt-2 space-y-1">
                <li>• Card renewal rates</li>
                <li>• Academic status updates</li>
                <li>• Processing efficiency</li>
                <li>• Student lifecycle tracking</li>
              </ul>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}