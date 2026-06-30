'use client'

import { useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { LoginForm } from '@/components/auth/LoginForm'
import dynamic from 'next/dynamic'

// Dynamically import the 3D component to avoid SSR issues
const AnimatedCard = dynamic(() => import('@/components/AnimatedCard'), { 
  ssr: false,
  loading: () => (
    <div className="w-full h-full flex items-center justify-center">
      <div className="w-32 h-48 bg-white/10 rounded-lg animate-pulse"></div>
    </div>
  )
})

export default function Home() {
  const router = useRouter()

  useEffect(() => {
    // Check if user is already logged in
    const token = localStorage.getItem('token')
    if (token) {
      // Verify token and redirect to dashboard
      router.push('/dashboard')
    }
  }, [router])

  return (
    <main className="min-h-screen bg-gradient-to-br from-[#b3cde0] via-[#6497b1] to-[#005b96] flex">
      {/* Left Side - 3D Animation */}
      <div className="hidden lg:flex lg:w-1/2 items-center justify-center relative overflow-hidden">
        <div className="w-full h-full">
          <AnimatedCard />
        </div>
      
      </div>

      {/* Right Side - Login Form */}
      <div className="w-full lg:w-1/2 flex items-center justify-center p-8">
        <div className="w-full max-w-md">
          {/* Glass-morphism card with professional styling */}
          <div className="bg-white/95 bg-gradient-to-br from-[#f6fbff] via-[#eaf3fa] to-[#b3cde0]/30 backdrop-blur-2xl rounded-3xl shadow-2xl border border-white/60 p-10 relative overflow-hidden">
            {/* More distinct glass-morphism gradient overlay */}
            <div className="absolute inset-0 bg-gradient-to-br from-white/80 via-[#b3cde0]/20 to-[#005b96]/10 pointer-events-none"></div>
            
            {/* Content */}
            <div className="relative z-10">
              {/* Header with University Logo */}
              <div className="text-center mb-8">
                {/* University Logo */}
                <div className="flex justify-center mb-6">
                  <div className="relative">
                    <img 
                      src="/images/sgt_logo1.png" 
                      alt="SGT University" 
                      className="h-20 w-auto object-contain drop-shadow-lg"
                    />
                  </div>
                </div>
                
                {/* System Title */}
                <h1 className="text-2xl font-bold text-[#011f4b] mb-2">
                  RFID Management System
                </h1>
                <div className="w-16 h-1 bg-gradient-to-r from-[#005b96] to-[#6497b1] mx-auto rounded-full mb-4"></div>
                <p className="text-[#03396c]/70 text-sm font-medium">
                  Secure Access Portal
                </p>
              </div>
            
              <LoginForm />
              
              {/* Footer */}
              <div className="mt-1 pt-3 border-t border-[#b3cde0]/20">
                
                <div className="mt-2 text-center text-xs text-[#03396c]/60">
                  <p>© 2025 SGT University. All rights reserved.</p>
                </div>
              </div>
            </div>
          </div>
          
          {/* Security badge */}
          <div className="mt-6 text-center">
            
          </div>
        </div>
      </div>
    </main>
  )
}