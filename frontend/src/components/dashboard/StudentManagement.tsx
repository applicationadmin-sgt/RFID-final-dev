'use client';

import React, { useState, useEffect } from 'react';
import { getApiEndpoint, getBackendUrl } from '@/lib/config';
import { Card } from '../ui/Card';

interface Student {
  id: string;
  studentId: string;
  firstName: string;
  lastName: string;
  displayName: string;
  rollNumber?: string;
  currentSemester: number;
  dataEntryStatus: 'pending' | 'approved' | 'rejected';
  photoCaptureAllowed: boolean;
  cardPrintAllowed: boolean;
  photoPath?: string;
  admissionDate?: string;
  parentContact?: string;
  emergencyContact?: string;
  address?: string;
  createdAt: string;
  isPrinted: boolean;
  issuedAt?: string;
  program: {
    id: string;
    name: string;
    programType: string;
    department: {
      id: string;
      name: string;
      faculty: {
        id: string;
        name: string;
        facultyType: string;
      };
    };
  };
  dataApprovedBy?: {
    uid: string;
    employeeDetails: {
      firstName: string;
      lastName: string;
      displayName: string;
    };
  };
}

interface ApprovalStats {
  pending: number;
  approved: number;
  rejected: number;
  readyForPhoto: number;
  readyForPrinting: number;
  completed: number;
}

export const StudentManagement: React.FC = () => {
  const API_URL = process.env.NEXT_PUBLIC_API_URL || `${getBackendUrl()}/api`;
  
  const [students, setStudents] = useState<Student[]>([]);
  const [stats, setStats] = useState<ApprovalStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [hasMore, setHasMore] = useState(true);
  const [showIssueDialog, setShowIssueDialog] = useState(false);
  const [selectedStudentForIssue, setSelectedStudentForIssue] = useState<Student | null>(null);
  const [issuingCard, setIssuingCard] = useState(false);
  const [reprintingCardId, setReprintingCardId] = useState<string | null>(null);

  // Filter states
  const [filters, setFilters] = useState({
    search: '',
    dataEntryStatus: '',
    page: 1,
    limit: 10
  });

  useEffect(() => {
    fetchStudents();
    fetchStats();
  }, [filters]);

  const fetchStudents = async () => {
    try {
      const queryParams = new URLSearchParams({
        ...filters,
        page: filters.page.toString(),
        limit: filters.limit.toString()
      });

      const response = await fetch(`${API_URL}/students?${queryParams}`, {
        headers: {
          'Authorization': `Bearer ${localStorage.getItem('token')}`,
          'Content-Type': 'application/json'
        }
      });

      if (!response.ok) {
        throw new Error('Failed to fetch students');
      }

      const data = await response.json();
      setStudents(data.data.students);
      setHasMore(data.data.students.length === filters.limit);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'An error occurred');
    } finally {
      setLoading(false);
    }
  };

  const fetchStats = async () => {
    try {
      const response = await fetch(`${API_URL}/student-approvals/stats`, {
        headers: {
          'Authorization': `Bearer ${localStorage.getItem('token')}`
        }
      });

      if (response.ok) {
        const data = await response.json();
        setStats(data.data);
      }
    } catch (err) {
      console.error('Error fetching stats:', err);
    }
  };

  const issueCard = async () => {
    if (!selectedStudentForIssue) return;

    setIssuingCard(true);
    try {
      const response = await fetch(`${API_URL}/students/${selectedStudentForIssue.id}/issue-card`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${localStorage.getItem('token')}`,
          'Content-Type': 'application/json'
        }
      });

      if (!response.ok) {
        throw new Error('Failed to issue card');
      }

      // Refresh students list
      await fetchStudents();
      setShowIssueDialog(false);
      setSelectedStudentForIssue(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to issue card');
    } finally {
      setIssuingCard(false);
    }
  };

  const reprintCard = async (student: Student) => {
    setReprintingCardId(student.id);
    try {
      const response = await fetch(`${API_URL}/students/${student.id}/reprint-card`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${localStorage.getItem('token')}`,
          'Content-Type': 'application/json'
        }
      });

      if (!response.ok) {
        const data = await response.json().catch(() => ({}));
        throw new Error(data.error || 'Failed to send card for reprint');
      }

      await Promise.all([fetchStudents(), fetchStats()]);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to send card for reprint');
    } finally {
      setReprintingCardId(null);
    }
  };

  const getStatusBadge = (status: string) => {
    const badges = {
      pending: 'bg-yellow-100 text-yellow-800',
      approved: 'bg-green-100 text-green-800',
      rejected: 'bg-red-100 text-red-800'
    };
    return badges[status as keyof typeof badges] || 'bg-gray-100 text-gray-800';
  };

  if (loading && students.length === 0) {
    return <div className="p-4">Loading students...</div>;
  }

  if (error) {
    return <div className="p-4 text-red-600">Error: {error}</div>;
  }

  return (
    <div className="pt--1 px-2 pb-2 space-y-6 bg-gradient-to-br from-[#f0f7ff] to-white min-h-screen">
      {/* Header */}
      
      <div className="mt-6 bg-gradient-to-r from-[#011f4b] to-[#005b96] rounded-2xl p-6 shadow-2xl">
        <div className="flex items-center space-x-3">
          <div className="w-12 h-12 bg-white/20 rounded-xl flex items-center justify-center backdrop-blur-sm">
            <span className="text-2xl">🎓</span>
          </div>
          <div>
            <h1 className="text-3xl font-bold text-white">Student Management</h1>
            <p className="text-[#b3cde0] text-sm mt-1">Comprehensive student lifecycle tracking</p>
          </div>
        </div>
      </div>

      {/* Statistics Cards */}
      {stats && (
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
          <div className="bg-white/80 backdrop-blur-sm rounded-xl p-4 text-center border border-[#b3cde0]/30 shadow-lg hover:shadow-xl transition-all duration-300 hover:scale-105">
            <div className="text-2xl font-bold text-yellow-600">{stats.pending}</div>
            <div className="text-xs text-[#03396c] font-medium mt-1">Pending Approval</div>
          </div>
          <div className="bg-white/80 backdrop-blur-sm rounded-xl p-4 text-center border border-[#b3cde0]/30 shadow-lg hover:shadow-xl transition-all duration-300 hover:scale-105">
            <div className="text-2xl font-bold text-green-600">{stats.approved}</div>
            <div className="text-xs text-[#03396c] font-medium mt-1">Approved</div>
          </div>
          <div className="bg-white/80 backdrop-blur-sm rounded-xl p-4 text-center border border-[#b3cde0]/30 shadow-lg hover:shadow-xl transition-all duration-300 hover:scale-105">
            <div className="text-2xl font-bold text-red-600">{stats.rejected}</div>
            <div className="text-xs text-[#03396c] font-medium mt-1">Rejected</div>
          </div>
          <div className="bg-white/80 backdrop-blur-sm rounded-xl p-4 text-center border border-[#b3cde0]/30 shadow-lg hover:shadow-xl transition-all duration-300 hover:scale-105">
            <div className="text-2xl font-bold text-[#005b96]">{stats.readyForPhoto}</div>
            <div className="text-xs text-[#03396c] font-medium mt-1">Ready for Photo</div>
          </div>
          <div className="bg-white/80 backdrop-blur-sm rounded-xl p-4 text-center border border-[#b3cde0]/30 shadow-lg hover:shadow-xl transition-all duration-300 hover:scale-105">
            <div className="text-2xl font-bold text-purple-600">{stats.readyForPrinting}</div>
            <div className="text-xs text-[#03396c] font-medium mt-1">Ready for Printing</div>
          </div>
          <div className="bg-white/80 backdrop-blur-sm rounded-xl p-4 text-center border border-[#b3cde0]/30 shadow-lg hover:shadow-xl transition-all duration-300 hover:scale-105">
            <div className="text-2xl font-bold text-[#03396c]">{stats.completed}</div>
            <div className="text-xs text-[#03396c] font-medium mt-1">Completed</div>
          </div>
        </div>
      )}

      {/* Filters */}
      <div className="bg-white/80 backdrop-blur-sm rounded-xl p-4 border border-[#b3cde0]/30 shadow-lg">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <input
            type="text"
            placeholder="🔍 Search students..."
            className="px-4 py-2 border border-[#b3cde0]/50 rounded-lg focus:ring-2 focus:ring-[#005b96] focus:border-[#005b96] transition-all duration-200 bg-white/90 text-[#011f4b] placeholder-[#6497b1]"
            value={filters.search}
            onChange={(e) => setFilters({ ...filters, search: e.target.value, page: 1 })}
          />
          <select
            className="px-4 py-2 border border-[#b3cde0]/50 rounded-lg focus:ring-2 focus:ring-[#005b96] focus:border-[#005b96] transition-all duration-200 bg-white/90 text-[#011f4b]"
            value={filters.dataEntryStatus}
            onChange={(e) => setFilters({ ...filters, dataEntryStatus: e.target.value, page: 1 })}
          >
            <option value="">All Status</option>
            <option value="pending">Pending</option>
            <option value="approved">Approved</option>
            <option value="rejected">Rejected</option>
          </select>
        </div>
      </div>

      {/* Students Table */}
      <div className="bg-white/80 backdrop-blur-sm rounded-xl overflow-hidden border border-[#b3cde0]/30 shadow-xl">
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-[#b3cde0]/30">
            <thead className="bg-gradient-to-r from-[#011f4b] to-[#03396c]">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-bold text-white uppercase tracking-wider">
                  Student
                </th>
                <th className="px-6 py-3 text-left text-xs font-bold text-white uppercase tracking-wider">
                  Program
                </th>
                <th className="px-6 py-3 text-left text-xs font-bold text-white uppercase tracking-wider">
                  Status
                </th>
                <th className="px-6 py-3 text-left text-xs font-bold text-white uppercase tracking-wider">
                  Progress
                </th>
                <th className="px-6 py-3 text-left text-xs font-bold text-white uppercase tracking-wider">
                  Actions
                </th>
                <th className="px-6 py-3 text-center text-xs font-bold text-white uppercase tracking-wider">
                  Issue Card
                </th>
              </tr>
            </thead>
            <tbody className="bg-white/90 divide-y divide-[#b3cde0]/20">
              {students.map((student) => {
                // Extract dynamic status from metadata or direct properties
                const dataEntryStatus = student.dataEntryStatus;
                const photoPath = student.photoPath;
                
                return (
                <tr key={student.id} className="hover:bg-[#b3cde0]/10 transition-colors duration-150">
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div>
                      <div className="text-sm font-semibold text-[#011f4b]">
                        {student.displayName}
                      </div>
                      <div className="text-xs text-[#6497b1]">
                        ID: {student.studentId}
                      </div>
                    </div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="text-sm text-[#03396c] font-medium">{student.program.name}</div>
                    <div className="text-xs text-[#6497b1]">
                      {student.program.department.name} - Sem {student.currentSemester}
                    </div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <span className={`inline-flex px-3 py-1 text-xs font-bold rounded-full ${getStatusBadge(dataEntryStatus)}`}>
                      {dataEntryStatus}
                    </span>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="flex space-x-2">
                      {/* Circle 1: Student Entry Done */}
                      <div 
                        className={`w-3 h-3 rounded-full shadow-sm ${
                          dataEntryStatus === 'pending' || dataEntryStatus === 'approved' ? 'bg-green-400 ring-2 ring-green-200' : 
                          'bg-gray-300'
                        }`} 
                        title="Student Entry"
                      />
                      {/* Circle 2: Data Approval (Pending or Approved) */}
                      <div 
                        className={`w-3 h-3 rounded-full shadow-sm ${
                          dataEntryStatus === 'pending' ? 'bg-yellow-400 ring-2 ring-yellow-200' : 
                          dataEntryStatus === 'approved' && !photoPath ? 'bg-green-400 ring-2 ring-green-200' : 
                          photoPath ? 'bg-green-400 ring-2 ring-green-200' : 
                          'bg-gray-300'
                        }`} 
                        title="Data Approval"
                      />
                      {/* Circle 3: Photo Capture */}
                      <div 
                        className={`w-3 h-3 rounded-full shadow-sm ${
                          dataEntryStatus === 'approved' && !photoPath ? 'bg-yellow-400 ring-2 ring-yellow-200' : 
                          photoPath && !student.isPrinted ? 'bg-green-400 ring-2 ring-green-200' : 
                          student.isPrinted ? 'bg-green-400 ring-2 ring-green-200' : 
                          'bg-gray-300'
                        }`} 
                        title="Photo Capture"
                      />
                      {/* Circle 4: Card Printing */}
                      <div 
                        className={`w-3 h-3 rounded-full shadow-sm ${
                          photoPath && !student.isPrinted ? 'bg-yellow-400 ring-2 ring-yellow-200' : 
                          student.isPrinted && !student.issuedAt ? 'bg-green-400 ring-2 ring-green-200' : 
                          student.issuedAt ? 'bg-green-400 ring-2 ring-green-200' : 
                          'bg-gray-300'
                        }`} 
                        title="Card Printing"
                      />
                      {/* Circle 5: Card Issue */}
                      <div 
                        className={`w-3 h-3 rounded-full shadow-sm ${
                          student.isPrinted && !student.issuedAt ? 'bg-yellow-400 ring-2 ring-yellow-200' : 
                          student.issuedAt ? 'bg-green-400 ring-2 ring-green-200' : 
                          'bg-gray-300'
                        }`} 
                        title="Card Issue"
                      />
                    </div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-xs font-semibold">
                    {dataEntryStatus === 'pending' && (
                      <span className="text-yellow-600 bg-yellow-50 px-2 py-1 rounded-lg">Ready for Approval</span>
                    )}
                    {dataEntryStatus === 'approved' && !photoPath && (
                      <span className="text-[#005b96] bg-blue-50 px-2 py-1 rounded-lg">Ready for Photo</span>
                    )}
                    {photoPath && !student.isPrinted && (
                      <span className="text-purple-600 bg-purple-50 px-2 py-1 rounded-lg">Ready for Print</span>
                    )}
                    {student.isPrinted && !student.issuedAt && (
                      <span className="text-orange-600 bg-orange-50 px-2 py-1 rounded-lg">Ready for Issue</span>
                    )}
                    {student.issuedAt && (
                      <span className="text-green-600 bg-green-50 px-2 py-1 rounded-lg">Issued</span>
                    )}
                    {dataEntryStatus === 'rejected' && (
                      <span className="text-red-600 bg-red-50 px-2 py-1 rounded-lg">Rejected</span>
                    )}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-center">
                    <div className="flex items-center justify-center gap-2">
                      {student.isPrinted && (
                        <button
                          onClick={() => reprintCard(student)}
                          disabled={reprintingCardId === student.id}
                          className={`inline-flex items-center justify-center px-3 h-8 rounded-lg transition-all duration-200 shadow-md text-xs font-semibold ${
                            reprintingCardId === student.id
                              ? 'bg-gray-300 text-gray-500 cursor-not-allowed opacity-50'
                              : 'bg-gradient-to-r from-amber-500 to-orange-500 hover:from-orange-500 hover:to-amber-500 text-white transform hover:scale-105 hover:shadow-lg'
                          }`}
                          title="Send card back to printing queue"
                        >
                          {reprintingCardId === student.id ? '...' : 'Reprint'}
                        </button>
                      )}
                      <button
                        onClick={() => {
                          if (student.isPrinted && !student.issuedAt) {
                            setSelectedStudentForIssue(student);
                            setShowIssueDialog(true);
                          }
                        }}
                        disabled={!student.isPrinted || !!student.issuedAt}
                        className={`inline-flex items-center justify-center w-8 h-8 rounded-lg transition-all duration-200 shadow-md ${
                          student.isPrinted && !student.issuedAt
                            ? 'bg-gradient-to-r from-[#005b96] to-[#6497b1] hover:from-[#6497b1] hover:to-[#b3cde0] text-white transform hover:scale-110 hover:shadow-lg cursor-pointer'
                            : 'bg-gray-300 text-gray-500 cursor-not-allowed opacity-50'
                        }`}
                        title={
                          student.issuedAt 
                            ? 'Card Already Issued' 
                            : student.isPrinted 
                              ? 'Issue Card to Student' 
                              : 'Card must be printed first'
                        }
                      >
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                        </svg>
                      </button>
                    </div>
                  </td>
                </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        <div className="px-6 py-4 bg-gradient-to-r from-[#b3cde0]/20 to-[#6497b1]/10 border-t border-[#b3cde0]/30 flex items-center justify-between">
          <div className="text-sm text-[#03396c] font-medium">
            Page {filters.page} • Showing {students.length} students
          </div>
          <div className="flex gap-2">
            {filters.page > 1 && (
              <button
                onClick={() => setFilters({ ...filters, page: filters.page - 1 })}
                className="px-4 py-2 bg-white border border-[#b3cde0]/50 rounded-lg text-sm font-semibold text-[#011f4b] hover:bg-gradient-to-r hover:from-[#011f4b] hover:to-[#005b96] hover:text-white transition-all duration-300 shadow-md hover:shadow-lg"
              >
                Previous
              </button>
            )}
            {hasMore && (
              <button
                onClick={() => setFilters({ ...filters, page: filters.page + 1 })}
                className="px-4 py-2 bg-gradient-to-r from-[#011f4b] to-[#005b96] border border-[#005b96] rounded-lg text-sm font-semibold text-white hover:from-[#005b96] hover:to-[#03396c] transition-all duration-300 shadow-md hover:shadow-lg"
              >
                Next
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Issue Card Confirmation Dialog */}
      {showIssueDialog && selectedStudentForIssue && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl shadow-2xl max-w-md w-full p-6 transform transition-all">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center space-x-3">
                <div className="w-12 h-12 bg-gradient-to-r from-[#005b96] to-[#6497b1] rounded-full flex items-center justify-center">
                  <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                </div>
                <h3 className="text-xl font-bold text-[#011f4b]">Issue Card</h3>
              </div>
              <button
                onClick={() => {
                  setShowIssueDialog(false);
                  setSelectedStudentForIssue(null);
                }}
                className="text-gray-400 hover:text-gray-600 transition-colors"
              >
                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>

            <div className="mb-6">
              <div className="bg-gradient-to-r from-[#b3cde0]/20 to-[#6497b1]/10 rounded-xl p-4 mb-4">
                <p className="text-sm text-[#03396c] mb-2">
                  <span className="font-semibold">Student:</span> {selectedStudentForIssue.displayName}
                </p>
                <p className="text-sm text-[#03396c]">
                  <span className="font-semibold">Student ID:</span> {selectedStudentForIssue.studentId}
                </p>
              </div>
              <p className="text-[#03396c] text-center font-medium">
                Are you sure you want to mark this card as issued to the cardholder?
              </p>
            </div>

            <div className="flex gap-3">
              <button
                onClick={() => {
                  setShowIssueDialog(false);
                  setSelectedStudentForIssue(null);
                }}
                disabled={issuingCard}
                className="flex-1 px-4 py-3 bg-gray-200 hover:bg-gray-300 text-gray-800 rounded-xl font-semibold transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                No, Cancel
              </button>
              <button
                onClick={issueCard}
                disabled={issuingCard}
                className="flex-1 px-4 py-3 bg-gradient-to-r from-[#005b96] to-[#6497b1] hover:from-[#6497b1] hover:to-[#b3cde0] text-white rounded-xl font-semibold transition-all duration-200 shadow-lg hover:shadow-xl transform hover:scale-105 disabled:opacity-50 disabled:cursor-not-allowed disabled:transform-none flex items-center justify-center gap-2"
              >
                {issuingCard ? (
                  <>
                    <svg className="animate-spin h-5 w-5" fill="none" viewBox="0 0 24 24">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                    </svg>
                    Issuing...
                  </>
                ) : (
                  <>
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                    </svg>
                    Yes, Issue Card
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};