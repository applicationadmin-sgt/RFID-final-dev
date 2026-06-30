'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import ImageCapture from '@/components/dashboard/ImageCapture'

export default function RegistrarImageCapturePage() {
  const router = useRouter()

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="p-6">
        
        <div className="flex justify-between items-center mb-6">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Image Capture</h1>
            <p className="text-gray-600 mt-1">
              Capture photos for approved students
            </p>
          </div>
          <button
            onClick={() => router.back()}
            className="px-4 py-2 bg-gray-600 text-white rounded-md hover:bg-gray-700 transition-colors"
          >
            Back
          </button>
        </div>
        
        <ImageCapture />
      </div>
    </div>
  )
}
