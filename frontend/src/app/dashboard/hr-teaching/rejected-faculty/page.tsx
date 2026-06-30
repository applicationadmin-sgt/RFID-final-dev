'use client';

import dynamic from 'next/dynamic';

const RejectedFaculty = dynamic(() => import('@/components/dashboard/RejectedFaculty'), {
  ssr: false,
  loading: () => <div className="p-4">Loading...</div>
});

export default function RejectedFacultyPage() {
  return <RejectedFaculty />;
}
