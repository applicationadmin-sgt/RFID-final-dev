'use client'

import { Card } from '@/components/ui/Card'

export default function StaffReissueManagement() {
  return (
    <div className="max-w-7xl mx-auto">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-gray-900">🔄 Staff Reissue Management</h1>
        <p className="text-gray-600 mt-1">Handle card reissue requests for non-teaching staff</p>
      </div>

      <Card>
        <div className="p-8 text-center text-gray-500">
          <p className="mb-2">Reissue management functionality coming soon</p>
          <p className="text-sm">This will allow you to handle lost/damaged card replacement requests</p>
        </div>
      </Card>
    </div>
  )
}
