'use client';

import { useState, useEffect } from 'react';
import AnalyticsDashboard from '@/components/Analytics/AnalyticsDashboard';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/Card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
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
    <div className="mt-20 container mx-auto p-6 space-y-6">
      {/* Department Header */}
      <div className=" flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Admission Department Analytics</h1>
          <p className="text-muted-foreground">Student registration and card management analytics</p>
        </div>
        <Badge variant="outline" className="text-lg px-4 py-2">
          Admission Department
        </Badge>
      </div>

      {/* Department-specific Quick Stats */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Students</CardTitle>
            <UsersIcon className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">2,345</div>
            <p className="text-xs text-muted-foreground">
              <TrendingUpIcon className="inline h-3 w-3 mr-1" />
              Rolling monthly total
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">New Registrations</CardTitle>
            <ClipboardListIcon className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">186</div>
            <p className="text-xs text-muted-foreground">
              This month
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Cards Issued</CardTitle>
            <RefreshCwIcon className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">2,198</div>
            <p className="text-xs text-muted-foreground">
              93.7% coverage
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Pending Review</CardTitle>
            <ClipboardListIcon className="h-4 w-4 text-orange-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">47</div>
            <p className="text-xs text-muted-foreground">
              Awaiting approval
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Main Analytics Dashboard */}
      <AnalyticsDashboard 
        userPermissions={user.permissions}
        userDepartment={user.department}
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