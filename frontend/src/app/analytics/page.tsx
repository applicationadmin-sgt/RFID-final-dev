'use client';

import { useState, useEffect } from 'react';
import AnalyticsDashboard from '@/components/Analytics/AnalyticsDashboard';
import LeaderboardDashboard from '@/components/Analytics/LeaderboardDashboard';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/Card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { RefreshCwIcon, TrendingUpIcon, UsersIcon, ClipboardListIcon, BuildingIcon, GraduationCapIcon, TrophyIcon } from "lucide-react";

interface User {
  id: string;
  role: string;
  permissions: string[];
  department?: string;
}

export default function GlobalAnalytics() {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [showLeaderboard, setShowLeaderboard] = useState(false);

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
          department: parsedUser.department
        });
      } catch (error) {
        console.error('Error parsing user data:', error);
      }
    }
    setLoading(false);
  }, []);

  // Check if user has global analytics access
  const hasGlobalAccess = user?.permissions.includes('view_analytics') || user?.permissions.includes('superadmin');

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

  if (!user || !hasGlobalAccess) {
    return (
      <div className="text-center py-12">
        <p className="text-red-500">Access denied. Global analytics permission required.</p>
      </div>
    );
  }

  return (
    <div className="container mx-auto p-6 space-y-6">
      {/* Show Leaderboard Modal */}
      {showLeaderboard && (
        <LeaderboardDashboard onClose={() => setShowLeaderboard(false)} />
      )}

      {/* Global Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Global Analytics Dashboard</h1>
          <p className="text-muted-foreground">Cross-department analytics and system-wide insights</p>
        </div>
        <div className="flex items-center gap-3">
          <Button
            onClick={() => setShowLeaderboard(true)}
            className="bg-gradient-to-r from-yellow-500 to-yellow-600 hover:from-yellow-600 hover:to-yellow-700 text-white shadow-lg"
          >
            <TrophyIcon className="h-4 w-4 mr-2" />
            Leaderboard
          </Button>
          <Badge variant="default" className="text-lg px-4 py-2">
            <BuildingIcon className="h-4 w-4 mr-2" />
            All Departments
          </Badge>
        </div>
      </div>

      {/* System-wide Quick Stats */}
      <div className="grid grid-cols-1 md:grid-cols-5 gap-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Users</CardTitle>
            <UsersIcon className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">4,892</div>
            <p className="text-xs text-muted-foreground">
              <TrendingUpIcon className="inline h-3 w-3 mr-1" />
              Real-time overview
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Students</CardTitle>
            <GraduationCapIcon className="h-4 w-4 text-blue-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">4,234</div>
            <p className="text-xs text-muted-foreground">
              86.5% of total users
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Faculty</CardTitle>
            <UsersIcon className="h-4 w-4 text-green-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">432</div>
            <p className="text-xs text-muted-foreground">
              8.8% of total users
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Staff</CardTitle>
            <BuildingIcon className="h-4 w-4 text-orange-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">226</div>
            <p className="text-xs text-muted-foreground">
              4.6% of total users
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">System Health</CardTitle>
            <RefreshCwIcon className="h-4 w-4 text-green-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-green-500">98.7%</div>
            <p className="text-xs text-muted-foreground">
              Uptime this month
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Department Overview */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card>
          <CardHeader>
            <CardTitle className="text-lg flex items-center">
              <div className="w-3 h-3 bg-blue-500 rounded-full mr-2"></div>
              Admission
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            <div className="flex justify-between">
              <span className="text-sm text-muted-foreground">Students</span>
              <span className="font-semibold">2,345</span>
            </div>
            <div className="flex justify-between">
              <span className="text-sm text-muted-foreground">Pending</span>
              <span className="font-semibold">47</span>
            </div>
            <div className="flex justify-between">
              <span className="text-sm text-muted-foreground">Cards Issued</span>
              <span className="font-semibold">2,198</span>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-lg flex items-center">
              <div className="w-3 h-3 bg-green-500 rounded-full mr-2"></div>
              Registrar
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            <div className="flex justify-between">
              <span className="text-sm text-muted-foreground">Students</span>
              <span className="font-semibold">1,889</span>
            </div>
            <div className="flex justify-between">
              <span className="text-sm text-muted-foreground">Pending</span>
              <span className="font-semibold">23</span>
            </div>
            <div className="flex justify-between">
              <span className="text-sm text-muted-foreground">Cards Issued</span>
              <span className="font-semibold">1,866</span>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-lg flex items-center">
              <div className="w-3 h-3 bg-orange-500 rounded-full mr-2"></div>
              HR Teaching
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            <div className="flex justify-between">
              <span className="text-sm text-muted-foreground">Faculty</span>
              <span className="font-semibold">432</span>
            </div>
            <div className="flex justify-between">
              <span className="text-sm text-muted-foreground">Pending</span>
              <span className="font-semibold">8</span>
            </div>
            <div className="flex justify-between">
              <span className="text-sm text-muted-foreground">Cards Issued</span>
              <span className="font-semibold">424</span>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-lg flex items-center">
              <div className="w-3 h-3 bg-red-500 rounded-full mr-2"></div>
              HR Non-Teaching
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            <div className="flex justify-between">
              <span className="text-sm text-muted-foreground">Staff</span>
              <span className="font-semibold">226</span>
            </div>
            <div className="flex justify-between">
              <span className="text-sm text-muted-foreground">Pending</span>
              <span className="font-semibold">5</span>
            </div>
            <div className="flex justify-between">
              <span className="text-sm text-muted-foreground">Cards Issued</span>
              <span className="font-semibold">221</span>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Main Analytics Dashboard */}
      <AnalyticsDashboard 
        userPermissions={user.permissions}
        userDepartment={user.department}
      />

      {/* Global System Information */}
      <Tabs defaultValue="overview" className="space-y-4">
        <TabsList>
          <TabsTrigger value="overview">System Overview</TabsTrigger>
          <TabsTrigger value="permissions">Access Control</TabsTrigger>
          <TabsTrigger value="performance">Performance</TabsTrigger>
        </TabsList>

        <TabsContent value="overview" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>System Overview</CardTitle>
              <CardDescription>
                Global system status and configuration information
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <h4 className="font-semibold text-sm">Active Departments</h4>
                  <ul className="text-sm text-muted-foreground mt-2 space-y-1">
                    <li>• Admission Department (Student Registration)</li>
                    <li>• Registrar Department (Academic Records)</li>
                    <li>• HR Teaching (Faculty Management)</li>
                    <li>• HR Non-Teaching (Staff Management)</li>
                  </ul>
                </div>
                <div>
                  <h4 className="font-semibold text-sm">System Capabilities</h4>
                  <ul className="text-sm text-muted-foreground mt-2 space-y-1">
                    <li>• RFID card management</li>
                    <li>• Multi-department workflows</li>
                    <li>• Real-time analytics</li>
                    <li>• Role-based access control</li>
                  </ul>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="permissions" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Access Control Overview</CardTitle>
              <CardDescription>
                Permission levels and department access configuration
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <h4 className="font-semibold text-sm">Global Permissions</h4>
                  <ul className="text-sm text-muted-foreground mt-2 space-y-1">
                    <li>• <Badge variant="outline" className="mr-2">view_analytics</Badge> Cross-department analytics access</li>
                    <li>• <Badge variant="outline" className="mr-2">superadmin</Badge> Full system access</li>
                  </ul>
                </div>
                <div>
                  <h4 className="font-semibold text-sm">Department Permissions</h4>
                  <ul className="text-sm text-muted-foreground mt-2 space-y-1">
                    <li>• <Badge variant="outline" className="mr-2">department_analytics</Badge> Department-specific analytics</li>
                    <li>• <Badge variant="outline" className="mr-2">card_management</Badge> Card operations</li>
                  </ul>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="performance" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Performance Metrics</CardTitle>
              <CardDescription>
                System performance and usage statistics
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="text-center p-4 border rounded-lg">
                  <div className="text-2xl font-bold text-green-500">98.7%</div>
                  <p className="text-sm text-muted-foreground">System Uptime</p>
                </div>
                <div className="text-center p-4 border rounded-lg">
                  <div className="text-2xl font-bold text-blue-500">1.2s</div>
                  <p className="text-sm text-muted-foreground">Avg Response Time</p>
                </div>
                <div className="text-center p-4 border rounded-lg">
                  <div className="text-2xl font-bold text-orange-500">23.4k</div>
                  <p className="text-sm text-muted-foreground">Daily API Calls</p>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}