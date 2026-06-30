'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import CardPrinting from '@/components/dashboard/CardPrinting'

export default function RegistrarCardPrintingPage() {
  const router = useRouter()

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="p-6">
        
        
        <CardPrinting />
      </div>
    </div>
  )
}
