import React from 'react'
import dynamic from 'next/dynamic'

const FacultyCardPrinting = dynamic(() => import('@/components/dashboard/FacultyCardPrinting'), { ssr: false })

export default function FacultyCardPrintingPage() {
  return (
    <div className="p-6">
      <FacultyCardPrinting />
    </div>
  )
}
