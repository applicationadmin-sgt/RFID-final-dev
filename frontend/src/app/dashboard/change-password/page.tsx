'use client'

import dynamic from 'next/dynamic'

const ChangePassword = dynamic(() => import('@/components/dashboard/ChangePassword'), { ssr: false })

export default function ChangePasswordPage() {
  return <ChangePassword />
}
