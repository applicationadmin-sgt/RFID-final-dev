'use client'

import dynamic from 'next/dynamic'

const MyCard = dynamic(() => import('@/components/dashboard/MyCard'), { ssr: false })

export default function MyCardPage() {
  return (
    <MyCard />
  )
}