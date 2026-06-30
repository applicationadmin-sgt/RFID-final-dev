'use client'

import { useState, useEffect } from 'react'
import { apiClient } from '@/lib/api'
import { Card } from '@/components/ui/Card'

interface Faculty {
  id: string
  employeeId: string
  employee: {
    userLogin?: {
      firstName: string
      lastName: string
      email: string
    }
    department?: { name: string }
    cards?: any[]
  }
  metadata?: any
}

export default function FacultyCardPrinting() {
  const [faculty, setFaculty] = useState<Faculty[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [printing, setPrinting] = useState<string | null>(null)

  useEffect(() => {
    fetchFacultyForPrinting()
  }, [])

  const fetchFacultyForPrinting = async () => {
    try {
      setLoading(true)
      const response = await apiClient.get('/faculty-approvals/hr-teaching/ready-for-printing')
      
      if (response.success) {
        setFaculty(response.data || [])
      } else {
        setError('Failed to fetch faculty ready for printing')
      }
    } catch (err: any) {
      console.error('Error fetching faculty:', err)
      setError(err.response?.data?.error || 'Failed to fetch faculty')
    } finally {
      setLoading(false)
    }
  }

  const handlePrint = async (employeeId: string) => {
    setPrinting(employeeId)
    try {
      const res = await apiClient.request({
        url: `/faculty-approvals/hr-teaching/mark-printed/${employeeId}`,
        method: 'post'
      })
      
      if (res && res.success) {
        alert('Card marked as printed successfully')
        fetchFacultyForPrinting()
      } else {
        setError('Failed to mark card as printed')
      }
    } catch (err: any) {
      setError(err.message || 'Failed to print card')
    } finally {
      setPrinting(null)
    }
  }

  if (loading) {
    return (
      <div className="flex justify-center items-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    )
  }

  return (
    <div className="max-w-7xl mx-auto">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-gray-900">🖨️ Faculty Card Printing</h1>
        <p className="text-gray-600 mt-1">Print RFID cards for faculty with captured photos</p>
      </div>

      {error && (
        <div className="mb-4 p-4 bg-red-50 border border-red-200 rounded-lg">
          <p className="text-red-700">{error}</p>
        </div>
      )}

      <Card>
        <div className="p-6">
          <h3 className="text-lg font-semibold mb-4">Faculty Ready for Card Printing ({faculty.length})</h3>
          
          {faculty.length === 0 ? (
            <div className="text-center py-12">
              <p className="text-gray-500">No faculty members ready for card printing</p>
            </div>
          ) : (
            <div className="space-y-4">
              {faculty.map((f) => (
                <div key={f.id} className="border border-gray-200 rounded-lg p-4 hover:shadow-md transition-shadow">
                  <div className="flex items-center justify-between">
                    <div>
                      <h3 className="font-semibold text-lg">
                        {f.employee?.userLogin?.firstName} {f.employee?.userLogin?.lastName}
                      </h3>
                      <p className="text-sm text-gray-600">📋 Employee ID: {f.employeeId}</p>
                      <p className="text-sm text-gray-600">🏢 {f.employee?.department?.name}</p>
                    </div>
                    <button
                      onClick={() => handlePrint(f.employeeId)}
                      disabled={printing === f.employeeId}
                      className="px-6 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 disabled:opacity-50"
                    >
                      {printing === f.employeeId ? 'Printing...' : 'Print Card'}
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </Card>
    </div>
  )
}
