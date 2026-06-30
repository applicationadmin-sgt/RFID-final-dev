import React from 'react'
import dynamic from 'next/dynamic'

const StaffCardPrinting = dynamic(() => import('@/components/dashboard/StaffCardPrinting'), { ssr: false })

export default function StaffCardPrintingPage() {
  return (
    <div className="p-6">
      <StaffCardPrinting />
    </div>
  )
}
