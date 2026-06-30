'use client'

import dynamic from 'next/dynamic'

const RejectedStudents = dynamic(() => import('@/components/dashboard/RejectedStudents'), { ssr: false })

export default function RegistrarRejectedStudentsPage() {
  return (
    <RejectedStudents />
  )
}
