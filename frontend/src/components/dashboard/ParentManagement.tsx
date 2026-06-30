'use client';

import { useState, useEffect } from 'react';
import { Card } from '../ui/Card';

interface Parent {
  id: string;
  firstName: string;
  lastName?: string;
  relationship: string;
  phone?: string;
  email?: string;
  occupation?: string;
  organization?: string;
  address?: string;
  isPrimaryContact: boolean;
  isActive: boolean;
  student: {
    id?: string;
    firstName: string;
    lastName: string;
    studentId: string;
    section?: {
      sectionName: string;
      program: {
        programName: string;
        department: {
          departmentName: string;
        };
      };
    };
  };
  createdAt: string;
}

interface ParentStats {
  totalParents: number;
  primaryContacts: number;
  relationshipBreakdown: Array<{
    relationship: string;
    count: number;
  }>;
  recentParentsCount: number;
}

interface ParentFormData {
  studentId: string;
  relationship: string;
  firstName: string;
  lastName: string;
  occupation: string;
  organization: string;
  phone: string;
  email: string;
  address: string;
  isPrimaryContact: boolean;
}

const initialFormData: ParentFormData = {
  studentId: '',
  relationship: 'father',
  firstName: '',
  lastName: '',
  occupation: '',
  organization: '',
  phone: '',
  email: '',
  address: '',
  isPrimaryContact: false
};

export function ParentManagement() {
  const [parents, setParents] = useState<Parent[]>([]);
  const [stats, setStats] = useState<ParentStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [editingParent, setEditingParent] = useState<Parent | null>(null);
  const [formData, setFormData] = useState<ParentFormData>(initialFormData);
  const [searchQuery, setSearchQuery] = useState('');
  const [filterRelationship, setFilterRelationship] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);

  const relationshipOptions = [
    { value: 'father', label: 'Father' },
    { value: 'mother', label: 'Mother' },
    { value: 'guardian', label: 'Guardian' },
    { value: 'grandfather', label: 'Grandfather' },
    { value: 'grandmother', label: 'Grandmother' },
    { value: 'uncle', label: 'Uncle' },
    { value: 'aunt', label: 'Aunt' },
    { value: 'other', label: 'Other' }
  ];

  // Fetch parents with filters and pagination
  const fetchParents = async () => {
    try {
      setLoading(true);
      const params = new URLSearchParams({
        page: currentPage.toString(),
        limit: '10',
        ...(searchQuery && { search: searchQuery }),
        ...(filterRelationship && { relationship: filterRelationship })
      });

      const response = await fetch(`/api/parents?${params}`, {
        headers: {
          'Authorization': `Bearer ${localStorage.getItem('token')}`,
          'Content-Type': 'application/json'
        }
      });

      if (response.ok) {
        const data = await response.json();
        setParents(data.data);
        setTotalPages(data.pagination.totalPages);
      } else {
        setError('Failed to fetch parents');
      }
    } catch (err) {
      setError('Error fetching parents');
      console.error('Fetch parents error:', err);
    } finally {
      setLoading(false);
    }
  };

  // Fetch parent statistics
  const fetchStats = async () => {
    try {
      const response = await fetch('/api/parents/stats/summary', {
        headers: {
          'Authorization': `Bearer ${localStorage.getItem('token')}`,
          'Content-Type': 'application/json'
        }
      });

      if (response.ok) {
        const data = await response.json();
        setStats(data.data);
      }
    } catch (err) {
      console.error('Fetch stats error:', err);
    }
  };

  useEffect(() => {
    fetchParents();
    fetchStats();
  }, [currentPage, searchQuery, filterRelationship]);

  if (loading && parents.length === 0) {
    return (
      <div className="flex items-center justify-center min-h-64">
        <div className="text-gray-600">Loading parents...</div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex justify-between items-center">
        <h1 className="text-2xl font-bold text-gray-900">Parent Management</h1>
        <button
          onClick={() => {
            setEditingParent(null);
            setFormData(initialFormData);
            setShowForm(true);
          }}
          className="bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 transition-colors"
        >
          Add New Parent
        </button>
      </div>

      {/* Error Display */}
      {error && (
        <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg">
          {error}
          <button 
            onClick={() => setError(null)}
            className="ml-4 text-red-600 hover:text-red-800"
          >
            ×
          </button>
        </div>
      )}

      {/* Statistics Cards */}
      {stats && (
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <Card className="p-4">
            <div className="text-2xl font-bold text-blue-600">{stats.totalParents}</div>
            <div className="text-sm text-gray-600">Total Parents</div>
          </Card>
          <Card className="p-4">
            <div className="text-2xl font-bold text-green-600">{stats.primaryContacts}</div>
            <div className="text-sm text-gray-600">Primary Contacts</div>
          </Card>
          <Card className="p-4">
            <div className="text-2xl font-bold text-purple-600">{stats.recentParentsCount}</div>
            <div className="text-sm text-gray-600">Recent (30 days)</div>
          </Card>
          <Card className="p-4">
            <div className="text-2xl font-bold text-orange-600">
              {stats.relationshipBreakdown.length}
            </div>
            <div className="text-sm text-gray-600">Relationship Types</div>
          </Card>
        </div>
      )}

      {/* Parent List */}
      <Card>
        <div className="p-6">
          <h2 className="text-lg font-semibold mb-4">Parents List</h2>
          
          {/* Filters */}
          <div className="flex flex-wrap gap-4 mb-6">
            <div className="flex-1 min-w-64">
              <input
                type="text"
                placeholder="Search parents, students, phone, email..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
            </div>
            <div>
              <select
                value={filterRelationship}
                onChange={(e) => setFilterRelationship(e.target.value)}
                className="px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              >
                <option value="">All Relationships</option>
                {relationshipOptions.map(option => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            </div>
          </div>
          
          {parents.length === 0 ? (
            <div className="text-center py-8 text-gray-500">
              No parents found. Add some parents to get started.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full table-auto">
                <thead>
                  <tr className="border-b">
                    <th className="text-left py-2">Parent Name</th>
                    <th className="text-left py-2">Relationship</th>
                    <th className="text-left py-2">Student</th>
                    <th className="text-left py-2">Contact</th>
                    <th className="text-left py-2">Primary</th>
                    <th className="text-left py-2">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {parents.map((parent) => (
                    <tr key={parent.id} className="border-b hover:bg-gray-50">
                      <td className="py-3">
                        <div>
                          <div className="font-medium">
                            {parent.firstName} {parent.lastName}
                          </div>
                          {parent.occupation && (
                            <div className="text-sm text-gray-600">
                              {parent.occupation}
                              {parent.organization && ` at ${parent.organization}`}
                            </div>
                          )}
                        </div>
                      </td>
                      <td className="py-3 capitalize">{parent.relationship}</td>
                      <td className="py-3">
                        <div>
                          <div className="font-medium">
                            {parent.student.firstName} {parent.student.lastName}
                          </div>
                          <div className="text-sm text-gray-600">
                            ID: {parent.student.studentId}
                          </div>
                        </div>
                      </td>
                      <td className="py-3">
                        <div className="text-sm">
                          {parent.phone && <div>📞 {parent.phone}</div>}
                          {parent.email && <div>✉️ {parent.email}</div>}
                        </div>
                      </td>
                      <td className="py-3">
                        {parent.isPrimaryContact ? (
                          <span className="bg-green-100 text-green-800 px-2 py-1 rounded-full text-xs">
                            Primary
                          </span>
                        ) : (
                          <span className="text-gray-400 text-xs">Secondary</span>
                        )}
                      </td>
                      <td className="py-3">
                        <div className="flex space-x-2">
                          <button
                            className="text-blue-600 hover:text-blue-800 text-sm"
                          >
                            Edit
                          </button>
                          <button
                            className="text-red-600 hover:text-red-800 text-sm"
                          >
                            Delete
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {/* Pagination */}
          {totalPages > 1 && (
            <div className="flex justify-center mt-6 space-x-2">
              <button
                onClick={() => setCurrentPage(Math.max(1, currentPage - 1))}
                disabled={currentPage === 1}
                className="px-3 py-1 border rounded-lg disabled:opacity-50 disabled:cursor-not-allowed hover:bg-gray-50"
              >
                Previous
              </button>
              
              <div className="flex items-center px-3 py-1">
                Page {currentPage} of {totalPages}
              </div>
              
              <button
                onClick={() => setCurrentPage(Math.min(totalPages, currentPage + 1))}
                disabled={currentPage === totalPages}
                className="px-3 py-1 border rounded-lg disabled:opacity-50 disabled:cursor-not-allowed hover:bg-gray-50"
              >
                Next
              </button>
            </div>
          )}
        </div>
      </Card>
    </div>
  );
}