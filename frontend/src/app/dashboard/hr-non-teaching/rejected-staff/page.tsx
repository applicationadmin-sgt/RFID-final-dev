'use client';

import dynamic from 'next/dynamic';

const RejectedStaff = dynamic(() => import('@/components/dashboard/RejectedStaff'), {
  ssr: false,
  loading: () => <div className="p-4">Loading...</div>
});

export default function RejectedStaffPage() {
  return <RejectedStaff />;
}
