'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import CardPrinting from '@/components/dashboard/CardPrinting'

export default function RegistrarCardPrintingPage() {
  const router = useRouter()

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="p-6">
        <div className="flex justify-between items-center mb-6">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Card Printing</h1>
            <p className="text-gray-600 mt-1">
              Print ID cards for students with approved data and captured photos
            </p>
          </div>
          <button
            onClick={() => router.back()}
            className="px-4 py-2 bg-gray-600 text-white rounded-md hover:bg-gray-700 transition-colors"
          >
            Back
          </button>
        </div>
        
        <CardPrinting />
      </div>
    </div>
  )
}
