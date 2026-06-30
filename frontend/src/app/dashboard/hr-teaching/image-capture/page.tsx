'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import FacultyImageCapture from '@/components/dashboard/FacultyImageCapture'

export default function FacultyImageCapturePage() {
  const router = useRouter()

  return (
    <div className="min-h-screen bg-gradient-to-br from-[#f8fafc] via-white to-[#f1f5f9]">
      
      <div className="p-6">
        {/* Header Section */}
        <div className="mb-8 bg-gradient-to-r from-[#011f4b] to-[#005b96] rounded-2xl p-6 shadow-2xl">
  <div className="flex items-center justify-between">
    
    {/* ✅ LEFT SIDE (Icon + Title + Subtitle) */}
    <div className="flex items-center space-x-3">
      <div className="w-12 h-12 bg-white/20 rounded-xl flex items-center justify-center backdrop-blur-sm">
        <span className="text-2xl">📸</span>
      </div>

      <div>
        <h1 className="text-3xl font-bold text-white">
          Image Capture Studio
        </h1>

        <p className="text-[#b3cde0] text-sm mt-1">
          Professional photo capture system for approved faculty ID cards
        </p>
      </div>
    </div>

    {/* ✅ RIGHT SIDE (Back Button aligned perfectly) */}
    <div className="flex gap-3">
      <button
        onClick={() => router.back()}
        className="px-6 py-3 bg-gradient-to-r from-[#005b96] to-[#6497b1] hover:from-[#6497b1] hover:to-[#b3cde0] text-white rounded-xl font-semibold transition-all duration-200 transform hover:scale-105 shadow-lg flex items-center gap-2"
      >
        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 19l-7-7m0 0l7-7m-7 7h18" />
        </svg>
        Back
      </button>
    </div>

  </div>
</div>

        
        {/* Image Capture Component */}
        <div className="bg-white/80 backdrop-blur-sm rounded-2xl shadow-xl border border-[#b3cde0]/30 p-6">
          <FacultyImageCapture />
        </div>
      </div>
    </div>
  )
}
