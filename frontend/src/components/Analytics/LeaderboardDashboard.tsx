'use client';

import { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/Card";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { TrophyIcon, MedalIcon, AwardIcon, UserIcon, RefreshCwIcon, CalendarIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { getApiUrl } from '@/lib/config';

interface LeaderboardEntry {
  staffId: string;
  staffName: string;
  staffEmail: string | null;
  empId?: string | null;
  count: number;
}

interface LeaderboardData {
  dataEntry: LeaderboardEntry[];
  dataApproval: LeaderboardEntry[];
  photoCapture: LeaderboardEntry[];
  cardPrint: LeaderboardEntry[];
  cardIssue: LeaderboardEntry[];
}

interface LeaderboardDashboardProps {
  onClose?: () => void;
  isTabContent?: boolean;
}

export default function LeaderboardDashboard({ onClose, isTabContent = true }: LeaderboardDashboardProps) {
  const [activeCategory, setActiveCategory] = useState<'students' | 'faculty' | 'staff'>('students');
  const [activeWorkflow, setActiveWorkflow] = useState<'dataEntry' | 'dataApproval' | 'photoCapture' | 'cardPrint' | 'cardIssue'>('dataApproval');
  const [leaderboardData, setLeaderboardData] = useState<LeaderboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchLeaderboard = async () => {
    try {
      setLoading(true);
      setError(null);

      const baseURL = getApiUrl();
      const endpoint = `${baseURL}/analytics/leaderboard/${activeCategory}`;

      const response = await fetch(endpoint, {
        headers: {
          'Authorization': `Bearer ${localStorage.getItem('token')}`,
          'Content-Type': 'application/json',
        },
      });

      if (!response.ok) {
        throw new Error(`Failed to fetch leaderboard: ${response.status}`);
      }

      const data = await response.json();
      if (data.success) {
        setLeaderboardData(data.data);
      } else {
        throw new Error(data.error || 'Failed to fetch leaderboard');
      }
    } catch (error: any) {
      console.error('Leaderboard fetch error:', error);
      setError(error.message || 'Failed to load leaderboard data');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchLeaderboard();
  }, [activeCategory]);

  const getCategoryLabel = () => {
    switch (activeCategory) {
      case 'students': return 'Student';
      case 'faculty': return 'Faculty';
      case 'staff': return 'Staff';
    }
  };

  const getWorkflowLabel = () => {
    switch (activeWorkflow) {
      case 'dataEntry': return 'Data Entry';
      case 'dataApproval': return 'Data Approval';
      case 'photoCapture': return 'Photo Capture';
      case 'cardPrint': return 'Card Print';
      case 'cardIssue': return 'Card Issue';
    }
  };

  const getWorkflowIcon = () => {
    switch (activeWorkflow) {
      case 'dataEntry': return '';
      case 'dataApproval': return '';
      case 'photoCapture': return '';
      case 'cardPrint': return '';
      case 'cardIssue': return '';
    }
  };

  const getMedalIcon = (rank: number) => {
    if (rank === 1) return <TrophyIcon className="h-6 w-6 text-yellow-500" />;
    if (rank === 2) return <MedalIcon className="h-6 w-6 text-gray-400" />;
    if (rank === 3) return <MedalIcon className="h-6 w-6 text-amber-600" />;
    return <div className="h-6 w-6 flex items-center justify-center text-sm font-bold text-[#6497b1]">#{rank}</div>;
  };

  const getMedalColor = (rank: number) => {
    if (rank === 1) return 'from-yellow-400 to-yellow-600';
    if (rank === 2) return 'from-gray-300 to-gray-500';
    if (rank === 3) return 'from-amber-500 to-amber-700';
    return 'from-[#b3cde0] to-[#6497b1]';
  };

  const renderLeaderboardTable = () => {
    if (loading) {
      return (
        <div className="flex items-center justify-center h-64">
          <div className="text-center">
            <RefreshCwIcon className="h-8 w-8 animate-spin mx-auto mb-4 text-[#005b96]" />
            <p className="text-[#03396c]">Loading leaderboard...</p>
          </div>
        </div>
      );
    }

    if (error) {
      return (
        <div className="flex items-center justify-center h-64">
          <div className="text-center">
            <p className="text-red-600 mb-4">{error}</p>
            <Button
              onClick={fetchLeaderboard}
              className="bg-gradient-to-r from-[#005b96] to-[#6497b1] text-white"
            >
              <RefreshCwIcon className="h-4 w-4 mr-2" />
              Try Again
            </Button>
          </div>
        </div>
      );
    }

    const currentData = leaderboardData?.[activeWorkflow] || [];

    if (currentData.length === 0) {
      return (
        <div className="flex items-center justify-center h-64">
          <div className="text-center">
            <UserIcon className="h-12 w-12 mx-auto mb-4 text-[#b3cde0]" />
            <p className="text-[#03396c] font-medium">No data available</p>
            <p className="text-sm text-[#6497b1]">Staff activity will appear here once recorded</p>
          </div>
        </div>
      );
    }

    return (
      <div className="space-y-3">
        {currentData.map((entry, index) => {
          const rank = index + 1;
          return (
            <div
              key={entry.staffId}
              className={`
                flex items-center justify-between p-4 rounded-2xl border transition-all duration-200
                ${rank <= 3
                  ? 'bg-gradient-to-r ' + getMedalColor(rank) + ' border-transparent shadow-lg text-white'
                  : 'bg-white/90 border-[#b3cde0]/30 hover:shadow-md'
                }
              `}
            >
              <div className="flex items-center gap-4 flex-1">
                <div className="flex-shrink-0">
                  {getMedalIcon(rank)}
                </div>
                <div className="flex-1 min-w-0">
                  <div className={`font-bold ${rank <= 3 ? 'text-white' : 'text-[#011f4b]'}`}>
                    {entry.staffName}
                  </div>
                  <div className={`text-sm ${rank <= 3 ? 'text-white/90' : 'text-[#6497b1]'}`}>
                    {entry.empId && <span className="mr-2">ID: {entry.empId}</span>}
                    {entry.staffEmail && <span>{entry.staffEmail}</span>}
                  </div>
                </div>
              </div>
              <div className="flex-shrink-0">
                <Badge 
                  variant={rank <= 3 ? 'secondary' : 'default'}
                  className={`
                    text-lg font-bold px-4 py-2
                    ${rank <= 3 
                      ? 'bg-white/30 text-white border-white/50' 
                      : 'bg-gradient-to-r from-[#005b96] to-[#6497b1] text-white'
                    }
                  `}
                >
                  {entry.count.toLocaleString()}
                </Badge>
              </div>
            </div>
          );
        })}
      </div>
    );
  };

  return isTabContent ? (
    // Tab content version - embedded in Analytics Overview
    <div className="space-y-6">
      {/* Category Selector */}
      <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
        <label className="text-sm font-medium text-gray-900 mb-4 block">Category</label>
        <div className="grid grid-cols-3 gap-3">
          <Button
            onClick={() => setActiveCategory('students')}
            className={`
              px-6 py-3 rounded-lg font-medium transition-all
              ${activeCategory === 'students'
                ? 'bg-blue-600 text-white shadow-md'
                : 'bg-white text-gray-700 hover:bg-gray-50 border border-gray-300'
              }
            `}
          >
            Students
          </Button>
          <Button
            onClick={() => setActiveCategory('faculty')}
            className={`
              px-6 py-3 rounded-lg font-medium transition-all
              ${activeCategory === 'faculty'
                ? 'bg-blue-600 text-white shadow-md'
                : 'bg-white text-gray-700 hover:bg-gray-50 border border-gray-300'
              }
            `}
          >
            Faculty
          </Button>
          <Button
            onClick={() => setActiveCategory('staff')}
            className={`++++
              px-6 py-3 rounded-lg font-medium transition-all
              ${activeCategory === 'staff'
                ? 'bg-blue-600 text-white shadow-md'
                : 'bg-white text-gray-700 hover:bg-gray-50 border border-gray-300'
              }
            `}
          >
            Staff
          </Button>
        </div>
      </div>

      {/* Workflow Tabs */}
      <Tabs value={activeWorkflow} onValueChange={(value: any) => setActiveWorkflow(value)} className="space-y-6">
        <TabsList className="grid grid-cols-5 gap-1 bg-gray-100 p-1 rounded-lg">
          <TabsTrigger value="dataEntry" className="rounded-md data-[state=active]:bg-white data-[state=active]:text-gray-900 data-[state=active]:shadow-sm px-3 py-2 text-sm font-medium">
            Data Entry
          </TabsTrigger>
          <TabsTrigger value="dataApproval" className="rounded-md data-[state=active]:bg-white data-[state=active]:text-gray-900 data-[state=active]:shadow-sm px-3 py-2 text-sm font-medium">
            Approval
          </TabsTrigger>
          <TabsTrigger value="photoCapture" className="rounded-md data-[state=active]:bg-white data-[state=active]:text-gray-900 data-[state=active]:shadow-sm px-3 py-2 text-sm font-medium">
            Photo
          </TabsTrigger>
          <TabsTrigger value="cardPrint" className="rounded-md data-[state=active]:bg-white data-[state=active]:text-gray-900 data-[state=active]:shadow-sm px-3 py-2 text-sm font-medium">
            Print
          </TabsTrigger>
          <TabsTrigger value="cardIssue" className="rounded-md data-[state=active]:bg-white data-[state=active]:text-gray-900 data-[state=active]:shadow-sm px-3 py-2 text-sm font-medium">
            Issue
          </TabsTrigger>
        </TabsList>

        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
          <div className="flex items-center justify-between mb-6">
            <div>
              <h3 className="text-xl font-semibold text-gray-900">
                {getCategoryLabel()} {getWorkflowLabel()} Leaderboard
              </h3>
              <p className="text-sm text-gray-600 mt-1">Ranked by total count (highest to lowest)</p>
            </div>
            <Button
              onClick={fetchLeaderboard}
              variant="outline"
              className="border-[#b3cde0] hover:bg-[#f8fafc]"
            >
              <RefreshCwIcon className="h-4 w-4 mr-2" />
              Refresh
            </Button>
          </div>

          {renderLeaderboardTable()}
        </div>
      </Tabs>

      {/* Footer Info */}
      <div className="bg-white/70 rounded-2xl p-4 border border-[#b3cde0]/30">
        <p className="text-sm text-[#03396c] text-center">
          <AwardIcon className="inline h-4 w-4 mr-2" />
          Leaderboard updates in real-time based on staff activities across all departments
        </p>
      </div>
    </div>
  ) : (
    // Modal version - for standalone use
    <div className="fixed inset-0 z-50 overflow-y-auto bg-black/50 backdrop-blur-sm">
      <div className="min-h-screen px-4 py-8">
        <div className="max-w-6xl mx-auto">
          {/* Header */}
          <div className="bg-gradient-to-r from-[#011f4b] to-[#005b96] rounded-t-3xl p-8 shadow-2xl">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-4">
                <div className="w-16 h-16 bg-white/20 rounded-2xl flex items-center justify-center backdrop-blur-sm">
                  <TrophyIcon className="h-8 w-8 text-yellow-400" />
                </div>
                <div>
                  <h1 className="text-3xl font-bold text-white">Workflow Leaderboard</h1>
                  <p className="text-[#b3cde0] mt-1">Track top performers across all workflow stages</p>
                </div>
              </div>
              <Button
                onClick={onClose}
                variant="ghost"
                className="text-white hover:bg-white/20"
              >
                ×
              </Button>
            </div>
          </div>

          {/* Main Content */}
          <div className="bg-gradient-to-br from-[#f8fafc] via-[#f1f5f9] to-[#e2e8f0] rounded-b-3xl p-8 shadow-2xl">
            {/* Category Selector */}
            <div className="mb-6">
              <label className="text-sm font-semibold text-[#011f4b] mb-2 block">Category</label>
              <div className="grid grid-cols-3 gap-4">
                <Button
                  onClick={() => setActiveCategory('students')}
                  className={`
                    px-6 py-4 rounded-lg font-medium transition-all
                    ${activeCategory === 'students'
                      ? 'bg-blue-600 text-white shadow-md'
                      : 'bg-white text-gray-700 hover:bg-gray-50 border border-gray-300'
                    }
                  `}
                >
                  Students
                </Button>
                <Button
                  onClick={() => setActiveCategory('faculty')}
                  className={`
                    px-6 py-4 rounded-lg font-medium transition-all
                    ${activeCategory === 'faculty'
                      ? 'bg-blue-600 text-white shadow-md'
                      : 'bg-white text-gray-700 hover:bg-gray-50 border border-gray-300'
                    }
                  `}
                >
                  Faculty
                </Button>
                <Button
                  onClick={() => setActiveCategory('staff')}
                  className={`
                    px-6 py-4 rounded-lg font-medium transition-all
                    ${activeCategory === 'staff'
                      ? 'bg-blue-600 text-white shadow-md'
                      : 'bg-white text-gray-700 hover:bg-gray-50 border border-gray-300'
                    }
                  `}
                >
                  Staff
                </Button>
              </div>
            </div>

            {/* Workflow Tabs */}
            <Tabs value={activeWorkflow} onValueChange={(value: any) => setActiveWorkflow(value)} className="space-y-6">
              <TabsList className="grid grid-cols-5 gap-1 bg-gray-100 p-1 rounded-lg">
                <TabsTrigger value="dataEntry" className="rounded-md data-[state=active]:bg-white data-[state=active]:text-gray-900 data-[state=active]:shadow-sm px-3 py-2 text-sm font-medium">
                  Data Entry
                </TabsTrigger>
                <TabsTrigger value="dataApproval" className="rounded-md data-[state=active]:bg-white data-[state=active]:text-gray-900 data-[state=active]:shadow-sm px-3 py-2 text-sm font-medium">
                  Approval
                </TabsTrigger>
                <TabsTrigger value="photoCapture" className="rounded-md data-[state=active]:bg-white data-[state=active]:text-gray-900 data-[state=active]:shadow-sm px-3 py-2 text-sm font-medium">
                  Photo
                </TabsTrigger>
                <TabsTrigger value="cardPrint" className="rounded-md data-[state=active]:bg-white data-[state=active]:text-gray-900 data-[state=active]:shadow-sm px-3 py-2 text-sm font-medium">
                  Print
                </TabsTrigger>
                <TabsTrigger value="cardIssue" className="rounded-md data-[state=active]:bg-white data-[state=active]:text-gray-900 data-[state=active]:shadow-sm px-3 py-2 text-sm font-medium">
                  Issue
                </TabsTrigger>
              </TabsList>

              <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
                <div className="flex items-center justify-between mb-6">
                  <div>
                    <h3 className="text-xl font-semibold text-gray-900">
                      {getCategoryLabel()} {getWorkflowLabel()} Leaderboard
                    </h3>
                    <p className="text-sm text-gray-600 mt-1">Ranked by total count (highest to lowest)</p>
                  </div>
                  <Button
                    onClick={fetchLeaderboard}
                    variant="outline"
                    className="border-[#b3cde0] hover:bg-[#f8fafc]"
                  >
                    <RefreshCwIcon className="h-4 w-4 mr-2" />
                    Refresh
                  </Button>
                </div>

                {renderLeaderboardTable()}
              </div>
            </Tabs>

            {/* Footer Info */}
            <div className="mt-6 bg-white/70 rounded-2xl p-4 border border-[#b3cde0]/30">
              <p className="text-sm text-[#03396c] text-center">
                <AwardIcon className="inline h-4 w-4 mr-2" />
                Leaderboard updates in real-time based on staff activities across all departments
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
