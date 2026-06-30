import { ReactNode } from 'react'

interface LayoutProps {
  children: ReactNode
}

export default function AdmissionLayout({ children }: LayoutProps) {
  return <>{children}</>
}