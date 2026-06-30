'use client'

import { useState, useRef, useEffect } from 'react'

export default function AnimatedCard() {
  const [isDragging, setIsDragging] = useState(false)
  const [position, setPosition] = useState({ x: 0, y: 0 })
  const [rotation, setRotation] = useState({ x: 0, y: 0 })
  const [velocity, setVelocity] = useState({ x: 0, y: 0 })
  const [containerWidth, setContainerWidth] = useState(0)
  const cardRef = useRef<HTMLDivElement>(null)
  const containerRef = useRef<HTMLDivElement>(null)
  const animationRef = useRef<number>()
  const lastMousePos = useRef({ x: 0, y: 0 })

  // Get container width on mount and resize
  useEffect(() => {
    const updateWidth = () => {
      if (containerRef.current) {
        setContainerWidth(containerRef.current.offsetWidth)
      }
    }
    
    updateWidth()
    window.addEventListener('resize', updateWidth)
    return () => window.removeEventListener('resize', updateWidth)
  }, [])

  // Physics simulation
  useEffect(() => {
    const animate = () => {
      if (!isDragging) {
        // Apply pendulum physics - spring back to center
        const springForce = 0.02
        const damping = 0.95
        
        // Calculate restoring force towards center
        setVelocity(prev => ({
          x: prev.x * damping - position.x * springForce,
          y: prev.y * damping - position.y * springForce
        }))
        
        // Update position based on velocity
        setPosition(prev => ({
          x: prev.x + velocity.x,
          y: prev.y + velocity.y
        }))
        
        // Limit how far the card can move (lanyard length constraint)
        setPosition(prev => {
          const maxDistance = 200
          const distance = Math.sqrt(prev.x * prev.x + prev.y * prev.y)
          if (distance > maxDistance) {
            const ratio = maxDistance / distance
            return {
              x: prev.x * ratio,
              y: prev.y * ratio
            }
          }
          return prev
        })
        
        // Apply rotation based on position and movement
        setRotation({
          x: position.y * 0.1 + velocity.y * 0.05,
          y: position.x * 0.1 + velocity.x * 0.05
        })
      }
      
      animationRef.current = requestAnimationFrame(animate)
    }
    
    animationRef.current = requestAnimationFrame(animate)
    
    return () => {
      if (animationRef.current) {
        cancelAnimationFrame(animationRef.current)
      }
    }
  }, [isDragging, velocity, position])

  const handleMouseDown = (e: React.MouseEvent) => {
    setIsDragging(true)
    lastMousePos.current = { x: e.clientX, y: e.clientY }
    e.preventDefault()
  }

  // Global mouse events
  useEffect(() => {
    const handleGlobalMouseMove = (e: MouseEvent) => {
      if (isDragging) {
        const deltaX = e.clientX - lastMousePos.current.x
        const deltaY = e.clientY - lastMousePos.current.y
        
        setPosition(prev => ({
          x: prev.x + deltaX,
          y: prev.y + deltaY
        }))
        
        setRotation(prev => ({
          x: prev.x + deltaY * 0.1,
          y: prev.y + deltaX * 0.1
        }))
        
        setVelocity({
          x: deltaX * 0.3,
          y: deltaY * 0.3
        })
        
        lastMousePos.current = { x: e.clientX, y: e.clientY }
      }
    }

    const handleGlobalMouseUp = () => {
      setIsDragging(false)
    }

    if (isDragging) {
      document.addEventListener('mousemove', handleGlobalMouseMove)
      document.addEventListener('mouseup', handleGlobalMouseUp)
    }

    return () => {
      document.removeEventListener('mousemove', handleGlobalMouseMove)
      document.removeEventListener('mouseup', handleGlobalMouseUp)
    }
  }, [isDragging])

  return (
    <div ref={containerRef} className="animated-card-container w-full h-full relative overflow-hidden">
      {/* Background elements */}
      <div className="absolute inset-0">
        <div className="absolute top-1/4 left-1/4 w-32 h-32 bg-[#011f4b]/10 rounded-full blur-3xl animate-pulse"></div>
        <div className="absolute bottom-1/4 right-1/4 w-24 h-24 bg-[#005b96]/20 rounded-full blur-2xl animate-pulse delay-1000"></div>
        <div className="absolute top-3/4 left-1/2 w-20 h-20 bg-[#6497b1]/15 rounded-full blur-xl animate-pulse delay-500"></div>
      </div>
      
      {/* Lanyard/String */}
      {containerWidth > 0 && (
        <svg 
          className="absolute inset-0 w-full h-full pointer-events-none"
          style={{ 
            zIndex: 50,
            position: 'absolute',
            top: 0,
            left: 0
          }}
          xmlns="http://www.w3.org/2000/svg"
        >
          {/* Fixed attachment point at the top center */}
          <g>
            {/* Outer ring */}
            <circle
              cx={containerWidth / 2}
              cy={120}
              r={10}
              fill="#011f4b"
              stroke="#011f4b"
              strokeWidth={2}
              opacity={1}
            />
            {/* Inner circle */}
            <circle
              cx={containerWidth / 2}
              cy={120}
              r={5}
              fill="#6497b1"
              stroke="#005b96"
              strokeWidth={1}
              opacity={1}
            />
            {/* Highlight */}
            <circle
              cx={containerWidth / 2}
              cy={120}
              r={2}
              fill="#b3cde0"
              opacity={1}
            />
          </g>
          {/* String/Lanyard line connecting to the top of the card */}
          <line
            x1={containerWidth / 2}
            y1={120}
            x2={containerWidth / 2 + position.x}
            y2={200 + position.y}
            stroke="#6497b1"
            strokeWidth={3}
            strokeLinecap="round"
            opacity={1}
          />
          {/* Small attachment point on the card */}
          <circle
            cx={containerWidth / 2 + position.x}
            cy={200 + position.y}
            r={6}
            fill="#005b96"
            stroke="#011f4b"
            strokeWidth={1}
            opacity={1}
          />
        </svg>
      )}
      
      {/* Draggable Card */}
      <div 
        ref={cardRef}
        className={`absolute ${isDragging ? 'cursor-grabbing' : 'cursor-grab'} select-none`}
        style={{
          left: `calc(50% + ${position.x}px)`,
          top: `${200 + position.y}px`,
          transform: `translate(-50%, 0) rotateX(${rotation.x}deg) rotateY(${rotation.y}deg)`,
          transformStyle: 'preserve-3d',
          zIndex: 10,
          transition: isDragging ? 'none' : 'transform 0.3s ease-out'
        }}
        onMouseDown={handleMouseDown}
      >
        {/* ID Card */}
        <div className="w-48 h-72 bg-gradient-to-br from-white via-[#f8fafc] to-[#e2e8f0] rounded-xl shadow-2xl border border-[#b3cde0]/30 relative overflow-hidden">
          {/* Card Header */}
          <div className="bg-gradient-to-r from-[#011f4b] to-[#03396c] p-4 rounded-t-xl">
            <div className="text-center">
              <div className="w-12 h-12 mx-auto mb-2 bg-white/20 rounded-full flex items-center justify-center">
                <svg className="w-6 h-6 text-white" fill="currentColor" viewBox="0 0 24 24">
                  <path d="M12 2L2 7l10 5 10-5-10-5zM2 17l10 5 10-5M2 12l10 5 10-5"/>
                </svg>
              </div>
              <h3 className="text-white text-sm font-bold">SGT UNIVERSITY</h3>
              <p className="text-[#b3cde0] text-xs">Student ID Card</p>
            </div>
          </div>
          
          {/* Card Body */}
          <div className="p-4 space-y-3">
            {/* Photo placeholder */}
            <div className="w-20 h-24 mx-auto bg-gradient-to-br from-[#b3cde0] to-[#6497b1] rounded-lg flex items-center justify-center">
              <svg className="w-8 h-8 text-[#011f4b]" fill="currentColor" viewBox="0 0 24 24">
                <path d="M12 12c2.21 0 4-1.79 4-4s-1.79-4-4-4-4 1.79-4 4 1.79 4 4 4zm0 2c-2.67 0-8 1.34-8 4v2h16v-2c0-2.66-5.33-4-8-4z"/>
              </svg>
            </div>
            
            {/* Card details */}
            <div className="space-y-2 text-center">
              <div className="h-3 bg-[#011f4b]/20 rounded mx-4"></div>
              <div className="h-2 bg-[#005b96]/15 rounded mx-6"></div>
              <div className="h-2 bg-[#6497b1]/20 rounded mx-8"></div>
            </div>
          </div>
          
          {/* Card Footer */}
          <div className="absolute bottom-0 left-0 right-0 bg-gradient-to-r from-[#b3cde0]/20 to-[#6497b1]/20 p-2 rounded-b-xl">
            <div className="text-center">
              <div className="w-16 h-1.5 bg-[#005b96]/30 rounded mx-auto"></div>
            </div>
          </div>
          {/* Holographic effect */}
          <div className="absolute inset-0 bg-gradient-to-br from-transparent via-white/10 to-transparent rounded-xl pointer-events-none"></div>
        </div>
        {/* Glow effect */}
        <div className="absolute -inset-1 bg-gradient-to-r from-[#6497b1]/20 via-[#005b96]/20 to-[#011f4b]/20 rounded-xl blur-sm -z-10 opacity-60"></div>
      </div>
    </div>
  )
}