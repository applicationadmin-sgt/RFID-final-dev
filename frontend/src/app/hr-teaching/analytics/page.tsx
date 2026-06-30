'use client';

import { useState, useEffect } from 'react';
import AnalyticsDashboard from '@/components/Analytics/AnalyticsDashboard';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/Card";
import { Badge } from "@/components/ui/badge";
import { RefreshCwIcon, TrendingUpIcon, UsersIcon, ClipboardListIcon, BookOpenIcon } from "lucide-react";

interface User {
  id: string;
  role: string;
  permissions: string[];
  department?: string;
}

export default function HRTeachingAnalytics() {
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
          department: 'HR_TEACHING'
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
          <p className="text-muted-foreground">Loading HR teaching analytics...</p>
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
          <h1 className="text-3xl font-bold tracking-tight">HR Teaching Department Analytics</h1>
          <p className="text-muted-foreground">Faculty management and card analytics</p>
        </div>
        <Badge variant="outline" className="text-lg px-4 py-2">
          <BookOpenIcon className="h-4 w-4 mr-2" />
          HR Teaching
        </Badge>
      </div>

      {/* Department-specific Quick Stats */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Faculty Members</CardTitle>
            <BookOpenIcon className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">432</div>
            <p className="text-xs text-muted-foreground">
              <TrendingUpIcon className="inline h-3 w-3 mr-1" />
              +4.3% from last year
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">New Hires</CardTitle>
            <UsersIcon className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">28</div>
            <p className="text-xs text-muted-foreground">
              This academic year
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Active Cards</CardTitle>
            <RefreshCwIcon className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">424</div>
            <p className="text-xs text-muted-foreground">
              98.1% coverage
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Pending Actions</CardTitle>
            <ClipboardListIcon className="h-4 w-4 text-orange-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">8</div>
            <p className="text-xs text-muted-foreground">
              Card requests pending
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Main Analytics Dashboard */}
      <AnalyticsDashboard 
        userPermissions={user.permissions}
        userDepartment={user.department}
      />

      {/* HR Teaching-specific Information */}
      <Card>
        <CardHeader>
          <CardTitle>HR Teaching Department Information</CardTitle>
          <CardDescription>
            Department-specific analytics and insights for faculty management
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <h4 className="font-semibold text-sm">Key Responsibilities</h4>
              <ul className="text-sm text-muted-foreground mt-2 space-y-1">
                <li>• Faculty onboarding and offboarding</li>
                <li>• Academic staff card management</li>
                <li>• Department access control</li>
                <li>• Faculty profile management</li>
              </ul>
            </div>
            <div>
              <h4 className="font-semibold text-sm">Analytics Focus</h4>
              <ul className="text-sm text-muted-foreground mt-2 space-y-1">
                <li>• Faculty hiring trends</li>
                <li>• Card issuance efficiency</li>
                <li>• Access pattern analysis</li>
                <li>• Department growth metrics</li>
              </ul>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}