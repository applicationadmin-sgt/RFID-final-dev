'use client'

import dynamic from 'next/dynamic'

const ProfileSettings = dynamic(() => import('@/components/dashboard/ProfileSettings'), { ssr: false })

export default function ProfilePage() {
  return <ProfileSettings />
}
