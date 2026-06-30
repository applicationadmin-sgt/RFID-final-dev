'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import CardPrinting from '@/components/dashboard/CardPrinting'

export default function CardPrintingPage() {
  const router = useRouter()

  return (
    <div className="min-h-screen bg-gradient-to-br from-[#f8fafc] via-white to-[#f1f5f9]">
      <div className="p-6">
        <div className="flex justify-end items-start">
          
          
        </div>
        
        <CardPrinting />
      </div>
    </div>
  )
}