'use client'

import { useState } from 'react'
import Link from 'next/link'
import Image from 'next/image'
import { User } from '@/types'

interface HeaderProps {
  user: User
  onMenuClick: () => void
}

export function Header({ user, onMenuClick }: HeaderProps) {
  const [showUserMenu, setShowUserMenu] = useState(false)

  const formatRole = (role: string) => {
    return role.replace('_', ' ').replace(/\b\w/g, l => l.toUpperCase())
  }

  const getRoleBadgeColor = (role: string) => {
    switch (role) {
      case 'SUPER_ADMIN':
      case 'superadmin':
        return 'bg-purple-100 text-purple-800'
      case 'ADMIN':
      case 'admin':
        return 'bg-blue-100 text-blue-800'
      case 'HEAD':
        return 'bg-green-100 text-green-800'
      case 'EXECUTIVE':
        return 'bg-orange-100 text-orange-800'
      case 'CARD_HOLDER':
        return 'bg-gray-100 text-gray-800'
      default:
        return 'bg-gray-100 text-gray-800'
    }
  }

  return (
    <header className="fixed top-0 left-0 right-0 z-50 shadow-lg" style={{
      background: 'linear-gradient(to right, #005b96, #03396c, #011f4b)'
    }}>
      <div className="flex items-center justify-between px-6 py-1.5">
        {/* Left side - Logo */}
        <div className="flex items-center">
          <Image 
            src="/images/logo_sgt.png" 
            alt="SGT University Logo" 
            width={140} 
            height={50}
            className="object-contain"
          />
        </div>

        {/* Right side - User menu */}
        <div className="flex items-center">
          <div className="relative">
            {/* User Circle Button with 3D effect */}
            <button
              onClick={() => setShowUserMenu(!showUserMenu)}
              className="flex items-center gap-2 group"
              title={user.displayName || user.name || `${user.firstName || ''} ${user.lastName || ''}`.trim()}
            >
              <div className="relative">
                {/* Outer circle - white border with gradient background */}
                <div className="w-11 h-11 rounded-full border-2 border-white flex items-center justify-center" style={{
                  background: 'linear-gradient(to right, #005b96, #03396c, #011f4b)'
                }}>
                  {/* Inner Circle with gradient */}
                  <div className="w-8 h-8 bg-gradient-to-br from-white via-gray-50 to-gray-100 rounded-full flex items-center justify-center text-[#005b96] font-bold text-base shadow-md border border-white/50 relative overflow-hidden">
                    {/* User initial */}
                    <span className="relative z-10">
                      {(user.displayName || user.name || user.firstName || 'U')[0].toUpperCase()}
                    </span>
                  </div>
                </div>
              </div>
              {/* Dropdown arrow */}
              <svg 
                className={`w-4 h-4 text-white transition-transform duration-200 ${showUserMenu ? 'rotate-180' : ''}`} 
                fill="none" 
                stroke="currentColor" 
                viewBox="0 0 24 24"
              >
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M19 9l-7 7-7-7" />
              </svg>
            </button>

            {/* Dropdown menu */}
            {showUserMenu && (
              <>
                {/* Backdrop to close menu when clicking outside */}
                <div 
                  className="fixed inset-0 z-40" 
                  onClick={() => setShowUserMenu(false)}
                />
                
                <div className="absolute right-0 mt-2 w-56 bg-white rounded-xl shadow-2xl py-2 z-50 border border-gray-200 overflow-hidden">
                  {/* Menu Items */}
                  <div className="py-1">
                    <Link
                      href="/dashboard/profile"
                      className="flex items-center px-4 py-3 text-sm text-gray-700 hover:bg-gradient-to-r hover:from-[#b3cde0]/20 hover:to-[#6497b1]/20 transition-all duration-200 group"
                      onClick={() => setShowUserMenu(false)}
                    >
                      <svg className="w-5 h-5 mr-3 text-[#005b96] group-hover:text-[#03396c]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                      </svg>
                      <span className="font-medium">Profile Settings</span>
                    </Link>
                    
                    <Link
                      href="/dashboard/change-password"
                      className="flex items-center px-4 py-3 text-sm text-gray-700 hover:bg-gradient-to-r hover:from-[#b3cde0]/20 hover:to-[#6497b1]/20 transition-all duration-200 group"
                      onClick={() => setShowUserMenu(false)}
                    >
                      <svg className="w-5 h-5 mr-3 text-[#005b96] group-hover:text-[#03396c]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
                      </svg>
                      <span className="font-medium">Change Password</span>
                    </Link>
                  </div>
                  
                  {/* Sign Out */}
                  <div className="border-t border-gray-200 mt-1 pt-1">
                    <button
                      onClick={() => {
                        localStorage.clear()
                        window.location.href = '/'
                      }}
                      className="flex items-center w-full px-4 py-3 text-sm text-red-600 hover:bg-red-50 transition-all duration-200 group"
                    >
                      <svg className="w-5 h-5 mr-3 group-hover:transform group-hover:translate-x-1 transition-transform" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
                      </svg>
                      <span className="font-semibold">Sign Out</span>
                    </button>
                  </div>
                </div>
              </>
            )}
          </div>
        </div>
      </div>
    </header>
  )
}