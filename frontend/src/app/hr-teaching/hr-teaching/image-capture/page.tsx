import React from 'react'
import dynamic from 'next/dynamic'

const FacultyImageCapture = dynamic(() => import('@/components/dashboard/FacultyImageCapture'), { ssr: false })

export default function FacultyImageCapturePage() {
  return (
    <div className="p-6">
      <FacultyImageCapture />
    </div>
  )
}
