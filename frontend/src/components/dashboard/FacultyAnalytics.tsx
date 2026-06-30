'use client'

import { Card } from '@/components/ui/Card'

export default function FacultyAnalytics() {
  return (
    <div className="max-w-7xl mx-auto">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-gray-900">📊 HR Teaching Staff Analytics</h1>
        <p className="text-gray-600 mt-1">Department-specific analytics and statistics</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-6">
        <Card>
          <div className="p-6 text-center">
            <p className="text-gray-500 text-sm mb-2">Total Faculty</p>
            <p className="text-3xl font-bold text-blue-600">--</p>
          </div>
        </Card>
        <Card>
          <div className="p-6 text-center">
            <p className="text-gray-500 text-sm mb-2">Pending Approval</p>
            <p className="text-3xl font-bold text-orange-600">--</p>
          </div>
        </Card>
        <Card>
          <div className="p-6 text-center">
            <p className="text-gray-500 text-sm mb-2">Cards Printed</p>
            <p className="text-3xl font-bold text-green-600">--</p>
          </div>
        </Card>
      </div>

      <Card>
        <div className="p-8 text-center text-gray-500">
          <p>Detailed analytics dashboard coming soon</p>
        </div>
      </Card>
    </div>
  )
}
