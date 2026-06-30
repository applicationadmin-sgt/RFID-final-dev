"use client"

import { useEffect, useRef, useState } from 'react'
import { useParams, useRouter, useSearchParams } from 'next/navigation'
import { apiClient } from '@/lib/api'

interface Student { id: string; firstName: string; middleName?: string; lastName?: string; registrationNo: string }

export default function StudentImageCapturePage() {
  const router = useRouter()
  const params = useParams()
  const searchParams = useSearchParams()
  const studentId = params?.studentId as string
  const initialMode = searchParams?.get('mode') === 'upload' ? 'upload' : 'camera'

  const [student, setStudent] = useState<Student | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [capturedImage, setCapturedImage] = useState<string | null>(null)
  const [rawCapturedImage, setRawCapturedImage] = useState<string | null>(null)
  const [uploading, setUploading] = useState(false)
  const [faceDetected, setFaceDetected] = useState(false)
  const [detectorReady, setDetectorReady] = useState(false)
  const [debugInfo, setDebugInfo] = useState<any>(null)
  const [uploadMode, setUploadMode] = useState<'camera' | 'upload'>(initialMode)
  
  // Upload mode states
  const [uploadedImageUrl, setUploadedImageUrl] = useState<string | null>(null)
  const [imagePosition, setImagePosition] = useState({ x: 0, y: 0 })
  const [isDragging, setIsDragging] = useState(false)
  const [dragStart, setDragStart] = useState({ x: 0, y: 0 })
  const [imageScale, setImageScale] = useState(1)

  const videoRef = useRef<HTMLVideoElement | null>(null)
  const captureCanvasRef = useRef<HTMLCanvasElement | null>(null)
  const detectCanvasRef = useRef<HTMLCanvasElement | null>(null)
  const ovalRef = useRef<HTMLDivElement | null>(null)
  const uploadContainerRef = useRef<HTMLDivElement | null>(null)
  const streamRef = useRef<MediaStream | null>(null)
  const rafRef = useRef<number | null>(null)
  const alignCounter = useRef<number>(0)
  const fileInputRef = useRef<HTMLInputElement | null>(null)

  useEffect(() => {
    const f = async () => {
      try { setLoading(true); const res = await apiClient.get(`/students/${studentId}`); if (res.success) setStudent(res.data); else setError('Student not found') } catch (e:any) { setError('Failed') } finally { setLoading(false) }
    }
    if (studentId) f()
  }, [studentId])

  useEffect(() => setDetectorReady(true), [])

  useEffect(() => {
    const startCam = async () => {
      if (!student || uploadMode !== 'camera') return
      try { 
        const s = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'user', width: { ideal: 1280 }, height: { ideal: 720 } }, audio: false })
        streamRef.current = s
        if (videoRef.current) {
          videoRef.current.srcObject = s
          // Ensure video plays after stream is assigned
          videoRef.current.onloadedmetadata = () => {
            videoRef.current?.play().catch(e => console.error('Play error:', e))
          }
          // Attempt immediate play
          videoRef.current.play().catch(e => console.error('Initial play error:', e))
        }
      } catch (err) { 
        console.error('Camera error:', err)
        setError('Camera access denied or not available')
      }
    }
    startCam()
    return () => { 
      if (streamRef.current) {
        streamRef.current.getTracks().forEach(t => t.stop())
        streamRef.current = null
      }
    }
  }, [student, uploadMode])

  const analyze = () => {
    const v = videoRef.current, c = detectCanvasRef.current
    if (!v || !c) return
    if (v.videoWidth === 0) return
    
    c.width = v.videoWidth
    c.height = v.videoHeight
    const ctx = c.getContext('2d')
    if (!ctx) return
    
    ctx.drawImage(v, 0, 0, c.width, c.height)
    
    const rect = ovalRef.current?.getBoundingClientRect()
    const vRect = v.getBoundingClientRect()
    const centerX = Math.round(v.videoWidth / 2)
    const centerY = Math.round(v.videoHeight / 2)
    const ovalW = rect ? Math.round(rect.width * (v.videoWidth / vRect.width)) : Math.round(v.videoWidth * 0.4)
    const ovalH = rect ? Math.round(rect.height * (v.videoHeight / vRect.height)) : Math.round(v.videoHeight * 0.65)
    const rx = ovalW / 2
    const ry = ovalH / 2
    
    const left = Math.max(0, Math.floor(centerX - rx))
    const top = Math.max(0, Math.floor(centerY - ry))
    const w = Math.min(c.width, Math.ceil(centerX + rx)) - left
    const h = Math.min(c.height, Math.ceil(centerY + ry)) - top
    
    if (w <= 0 || h <= 0) return
    
    const data = ctx.getImageData(left, top, w, h).data
    
    // Track face boundaries
    let skinPixels = 0
    let totalPixelsInOval = 0
    let minX = Infinity, maxX = -Infinity
    let minY = Infinity, maxY = -Infinity
    
    const step = 4
    
    for (let y = 0; y < h; y += step) {
      for (let x = 0; x < w; x += step) {
        const dx = (left + x) - centerX
        const dy = (top + y) - centerY
        
        // Check if pixel is inside the oval
        if ((dx * dx) / (rx * rx) + (dy * dy) / (ry * ry) > 1) continue
        
        totalPixelsInOval++
        
        const idx = (y * w + x) * 4
        const r = data[idx]
        const g = data[idx + 1]
        const b = data[idx + 2]
        
        // Skin detection
        const isSkin = r > 95 && g > 40 && b > 20 && 
                       (Math.max(r, g, b) - Math.min(r, g, b)) > 15 && 
                       r > g && r > b && (r - g) > 15
        
        if (isSkin) {
          skinPixels++
          const actualX = left + x
          const actualY = top + y
          minX = Math.min(minX, actualX)
          maxX = Math.max(maxX, actualX)
          minY = Math.min(minY, actualY)
          maxY = Math.max(maxY, actualY)
        }
      }
    }
    
    const skinRatio = totalPixelsInOval > 0 ? skinPixels / totalPixelsInOval : 0
    const faceWidth = maxX > minX ? maxX - minX : 0
    const faceHeight = maxY > minY ? maxY - minY : 0
    
    // Calculate how much of the oval is filled by the detected face
    const widthCoverage = ovalW > 0 ? faceWidth / ovalW : 0
    const heightCoverage = ovalH > 0 ? faceHeight / ovalH : 0
    
    // Calculate margins (how far face edges are from oval edges)
    const ovalLeft = centerX - rx
    const ovalRight = centerX + rx
    const ovalTop = centerY - ry
    const ovalBottom = centerY + ry
    
    const leftMargin = minX !== Infinity ? (minX - ovalLeft) / ovalW : 0
    const rightMargin = maxX !== -Infinity ? (ovalRight - maxX) / ovalW : 0
    const topMargin = minY !== Infinity ? (minY - ovalTop) / ovalH : 0
    const bottomMargin = maxY !== -Infinity ? (ovalBottom - maxY) / ovalH : 0
    
    // Check if face is fully inside the oval
    const isFaceInside = minX > ovalLeft && maxX < ovalRight && minY > ovalTop && maxY < ovalBottom
    
    // Check if face has good coverage (fills most of the oval)
    const hasGoodCoverage = widthCoverage >= 0.6 && widthCoverage <= 0.95 && 
                           heightCoverage >= 0.6 && heightCoverage <= 0.95
    
    // Check if face is well-centered (margins are reasonable on all sides)
    const hasGoodMargins = leftMargin >= 0.03 && rightMargin >= 0.03 && 
                          topMargin >= 0.03 && bottomMargin >= 0.03
    
    // Check skin ratio is good
    const hasGoodSkin = skinRatio >= 0.10 && skinRatio <= 0.45
    
    // All conditions must be met
    const isAligned = isFaceInside && hasGoodCoverage && hasGoodMargins && hasGoodSkin
    
    // Update alignment counter with smoothing
    if (isAligned) {
      alignCounter.current = Math.min(alignCounter.current + 1, 8)
    } else {
      alignCounter.current = Math.max(alignCounter.current - 1, 0)
    }
    
    // Require sustained alignment (4 out of 8 frames)
    setFaceDetected(alignCounter.current >= 4)
    
    // Debug info
    setDebugInfo({
      skin: skinRatio.toFixed(3),
      wCov: widthCoverage.toFixed(2),
      hCov: heightCoverage.toFixed(2),
      lM: leftMargin.toFixed(2),
      rM: rightMargin.toFixed(2),
      tM: topMargin.toFixed(2),
      bM: bottomMargin.toFixed(2),
      inside: isFaceInside ? 'Y' : 'N',
      cnt: alignCounter.current
    })
  }

  useEffect(()=>{ let mounted=true; const loop=()=>{ if (!mounted) return; analyze(); rafRef.current=requestAnimationFrame(loop) }; rafRef.current=requestAnimationFrame(loop); return ()=>{ mounted=false; if (rafRef.current) cancelAnimationFrame(rafRef.current) } },[detectorReady, capturedImage])

  const capture = () => { 
    if (!videoRef.current || !captureCanvasRef.current) return
    const v = videoRef.current
    const c = captureCanvasRef.current
    const ctx = c.getContext('2d')
    if (!ctx) return
    c.width = v.videoWidth
    c.height = v.videoHeight
    ctx.drawImage(v, 0, 0, c.width, c.height)
    const rawImage = c.toDataURL('image/jpeg', 0.9)
    setRawCapturedImage(rawImage)
    setImagePosition({ x: 0, y: 0 })
    setImageScale(1)
  }

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    
    if (!file.type.startsWith('image/')) {
      setError('Please upload an image file')
      return
    }
    
    const reader = new FileReader()
    reader.onload = (event) => {
      setUploadedImageUrl(event.target?.result as string)
      setImagePosition({ x: 0, y: 0 })
      setImageScale(1)
    }
    reader.readAsDataURL(file)
  }

  const handleMouseDown = (e: React.MouseEvent) => {
    const hasImage = uploadMode === 'camera' ? rawCapturedImage : uploadedImageUrl
    if (!hasImage) return
    e.preventDefault()
    setIsDragging(true)
    setDragStart({
      x: e.clientX - imagePosition.x,
      y: e.clientY - imagePosition.y
    })
  }

  const handleMouseMove = (e: React.MouseEvent) => {
    if (!isDragging) return
    e.preventDefault()
    setImagePosition({
      x: e.clientX - dragStart.x,
      y: e.clientY - dragStart.y
    })
  }

  const handleMouseUp = () => {
    setIsDragging(false)
  }

  const cropAndCaptureImage = () => {
    const sourceImage = uploadMode === 'camera' ? rawCapturedImage : uploadedImageUrl
    if (!sourceImage || !captureCanvasRef.current || !uploadContainerRef.current) return
    
    const canvas = captureCanvasRef.current
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    // Set canvas to oval dimensions
    const ovalWidth = 340
    const ovalHeight = 460
    canvas.width = ovalWidth
    canvas.height = ovalHeight

    // Create temporary image
    const img = new Image()
    img.onload = () => {
      // Get container dimensions
      const container = uploadContainerRef.current!
      const containerRect = container.getBoundingClientRect()
      
      // Calculate center of container
      const containerCenterX = containerRect.width / 2
      const containerCenterY = containerRect.height / 2
      
      // Calculate scaled image dimensions
      const scaledWidth = img.width * imageScale
      const scaledHeight = img.height * imageScale
      
      // Calculate image position relative to container center
      const imgLeft = containerCenterX + imagePosition.x - scaledWidth / 2
      const imgTop = containerCenterY + imagePosition.y - scaledHeight / 2
      
      // Calculate oval position (center of container)
      const ovalLeft = containerCenterX - ovalWidth / 2
      const ovalTop = containerCenterY - ovalHeight / 2
      
      // Calculate source coordinates (what part of the image falls within the oval)
      const sourceX = (ovalLeft - imgLeft) / imageScale
      const sourceY = (ovalTop - imgTop) / imageScale
      const sourceWidth = ovalWidth / imageScale
      const sourceHeight = ovalHeight / imageScale
      
      // Clear canvas and draw the cropped portion
      ctx.clearRect(0, 0, ovalWidth, ovalHeight)
      
      // Create elliptical clip path
      ctx.save()
      ctx.beginPath()
      ctx.ellipse(ovalWidth / 2, ovalHeight / 2, ovalWidth / 2, ovalHeight / 2, 0, 0, 2 * Math.PI)
      ctx.clip()
      
      // Draw the cropped image
      ctx.drawImage(
        img,
        sourceX, sourceY, sourceWidth, sourceHeight,
        0, 0, ovalWidth, ovalHeight
      )
      
      ctx.restore()
      
      // Convert to base64
      const croppedImage = canvas.toDataURL('image/jpeg', 0.9)
      setCapturedImage(croppedImage)
    }
    
    img.src = sourceImage
  }

  const upload = async () => { 
    if (!student || !capturedImage) return
    try { 
      setUploading(true)
      const r = await fetch(capturedImage)
      const blob = await r.blob()
      const f = new Blob([blob], { type: 'image/jpeg' })
      const form = new FormData()
      form.append('photo', f, `${student.registrationNo}-photo.jpg`)
      
      // Use apiClient.post with proper headers for FormData
      const res = await apiClient.post(`/students/${student.id}/photo`, form, {
        headers: {
          'Content-Type': 'multipart/form-data',
        },
      })
      
      if (res.success) {
        // Redirect to card printing page after successful upload
        router.push('/dashboard/admission/card-printing')
      } else {
        setError('Upload failed')
      }
    } catch (e: any) { 
      console.error('Upload error:', e)
      setError('Upload failed: ' + (e.message || 'Unknown error'))
    } finally { 
      setUploading(false)
    }
  }

  if (loading) return <div className="min-h-screen flex items-center justify-center">Loading...</div>
  if (error || !student) return <div className="min-h-screen flex items-center justify-center">{error || 'No student'} <button onClick={()=>router.back()}>Back</button></div>

  return (
    <div className="p-6">
      {/* Professional Header Section */}
      <div className="mb-8">
        <button 
          onClick={() => router.back()}
          className="inline-flex items-center gap-2 px-4 py-2 text-[#005b96] hover:bg-[#f0f8ff] rounded-lg font-medium transition-all border border-[#b3cde0]"
        >
          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 19l-7-7m0 0l7-7m-7 7h18"/>
          </svg>
          Back to List
        </button>
      </div>

      {/* Title Card */}
      <div className="bg-gradient-to-r from-[#011f4b] to-[#005b96] rounded-2xl p-6 mb-8 shadow-xl">
        <div className="flex items-center gap-4">
          <div className="w-16 h-16 bg-white/20 rounded-full flex items-center justify-center">
            <svg className="w-8 h-8 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 9a2 2 0 012-2h.93a2 2 0 001.664-.89l.812-1.22A2 2 0 0110.07 4h3.86a2 2 0 011.664.89l.812 1.22A2 2 0 0018.07 7H19a2 2 0 012 2v9a2 2 0 01-2 2H5a2 2 0 01-2-2V9z"/>
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 13a3 3 0 11-6 0 3 3 0 016 0z"/>
            </svg>
          </div>
          <div>
            <h1 className="text-2xl font-bold text-white">Photo Capture</h1>
            <p className="text-[#b3cde0] text-lg">{student.firstName} {student.lastName}</p>
          </div>
        </div>
      </div>
      
      {/* Mode Selector */}
      <div className="bg-white/90 backdrop-blur-sm rounded-2xl shadow-xl border border-[#b3cde0]/30 p-2 mb-8 inline-flex">
        <button
          onClick={() => {
            setUploadMode('camera')
            setCapturedImage(null)
            setUploadedImageUrl(null)
          }}
          className={`px-6 py-3 rounded-xl font-semibold transition-all flex items-center gap-2 ${
            uploadMode === 'camera'
              ? 'bg-gradient-to-r from-[#005b96] to-[#6497b1] text-white shadow-lg transform scale-105'
              : 'text-[#03396c] hover:bg-[#f8fafc]'
          }`}
        >
          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 9a2 2 0 012-2h.93a2 2 0 001.664-.89l.812-1.22A2 2 0 0110.07 4h3.86a2 2 0 011.664.89l.812 1.22A2 2 0 0018.07 7H19a2 2 0 012 2v9a2 2 0 01-2 2H5a2 2 0 01-2-2V9z"/>
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 13a3 3 0 11-6 0 3 3 0 016 0z"/>
          </svg>
          Capture Photo
        </button>
        
        <button
          onClick={() => {
            setUploadMode('upload')
            setCapturedImage(null)
            if (streamRef.current) {
              streamRef.current.getTracks().forEach(t => t.stop())
            }
          }}
          className={`px-6 py-3 rounded-xl font-semibold transition-all flex items-center gap-2 ${
            uploadMode === 'upload'
              ? 'bg-gradient-to-r from-[#005b96] to-[#6497b1] text-white shadow-lg transform scale-105'
              : 'text-[#03396c] hover:bg-[#f8fafc]'
          }`}
        >
          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12"/>
          </svg>
          Upload Photo
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Camera/Upload Preview Area */}
        <div className="lg:col-span-2 bg-gradient-to-br from-gray-900 to-gray-800 rounded-2xl overflow-hidden relative shadow-2xl border border-[#b3cde0]/20" style={{ aspectRatio: '16/9' }}>
          {uploadMode === 'camera' ? (
            <>
              {!rawCapturedImage ? (
                <>
                  <video ref={videoRef} autoPlay muted playsInline className="w-full h-full object-cover bg-black" style={{ display: 'block' }} />
                  <canvas ref={detectCanvasRef} style={{display:'none'}} />
                  <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                    <div ref={ovalRef} className={`border-4 rounded-full transition-all duration-300 ${
                      faceDetected ? 'border-green-400 shadow-[0_0_30px_rgba(34,197,94,0.5)]' : 'border-white/70'
                    }`} style={{ width: 340, height: 460 }} />
                    
                    {/* Modern Status Indicator */}
                    <div className="absolute left-6 top-6 bg-gradient-to-br from-[#011f4b]/90 to-[#005b96]/90 backdrop-blur-sm text-white px-4 py-3 rounded-xl shadow-xl border border-white/10">
                      <div className="flex items-center gap-3 mb-2">
                        <div className={`w-3 h-3 rounded-full ${
                          detectorReady ? 'bg-green-400 animate-pulse' : 'bg-yellow-400'
                        }`}></div>
                        <span className="text-sm font-semibold">{detectorReady ? 'System Ready' : 'Loading...'}</span>
                      </div>
                      <div className="flex items-center gap-3">
                        <div className={`w-3 h-3 rounded-full ${
                          faceDetected ? 'bg-green-400 animate-pulse' : 'bg-red-400'
                        }`}></div>
                        <span className="text-sm font-semibold">{faceDetected ? 'Face Aligned ✓' : 'Align Your Face'}</span>
                      </div>
                    </div>
                  </div>
                </>
              ) : !capturedImage ? (
                <div 
                  ref={uploadContainerRef}
                  className="w-full h-full flex items-center justify-center cursor-move relative"
                  onMouseDown={handleMouseDown}
                  onMouseMove={handleMouseMove}
                  onMouseUp={handleMouseUp}
                  onMouseLeave={handleMouseUp}
                >
                  <img
                    src={rawCapturedImage}
                    alt="Captured"
                    className="absolute max-w-none select-none"
                    style={{
                      transform: `translate(${imagePosition.x}px, ${imagePosition.y}px) scale(${imageScale})`,
                      transformOrigin: 'center',
                      userSelect: 'none',
                      pointerEvents: 'none'
                    }}
                    draggable={false}
                  />
                  <div className="absolute border-4 border-green-400 rounded-full pointer-events-none z-10" style={{ width: 340, height: 460, boxShadow: '0 0 0 9999px rgba(0, 0, 0, 0.5)' }} />
                  <div className="absolute left-4 top-4 bg-black/70 text-white p-3 rounded-lg text-sm z-20">
                    <p className="font-semibold mb-2">Adjust Position</p>
                    <p className="text-xs">• Drag the image to fit inside the oval</p>
                    <p className="text-xs">• Use the zoom slider to resize</p>
                  </div>
                  {/* Zoom Controls */}
                  <div className="absolute bottom-4 left-1/2 transform -translate-x-1/2 bg-black/70 px-6 py-3 rounded-lg z-20 pointer-events-auto">
                    <div className="flex items-center gap-4" onMouseDown={(e) => e.stopPropagation()}>
                      <span className="text-white text-sm font-medium">Zoom:</span>
                      <input
                        type="range"
                        min="0"
                        max="3"
                        step="0.1"
                        value={imageScale}
                        onChange={(e) => setImageScale(parseFloat(e.target.value))}
                        className="w-48"
                        onMouseDown={(e) => e.stopPropagation()}
                      />
                      <span className="text-white text-sm font-mono">{(imageScale * 100).toFixed(0)}%</span>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="w-full h-full flex items-center justify-center">
                  <img
                    src={capturedImage}
                    alt="Cropped preview"
                    className="rounded-[50%] object-cover"
                    style={{ width: 340, height: 460 }}
                  />
                </div>
              )}
            </>
          ) : (
            <div className="w-full h-full flex items-center justify-center relative overflow-hidden bg-gradient-to-br from-gray-900 to-gray-800">
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                onChange={handleFileUpload}
                className="hidden"
              />
              
              {!uploadedImageUrl && !capturedImage ? (
                <div className="text-center">
                  <div className="mb-6">
                    <div className="w-24 h-24 bg-[#005b96]/20 rounded-full flex items-center justify-center mx-auto mb-4">
                      <svg className="w-12 h-12 text-[#6497b1]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z"/>
                      </svg>
                    </div>
                  </div>
                  <button
                    onClick={() => fileInputRef.current?.click()}
                    className="px-8 py-4 bg-gradient-to-r from-[#005b96] to-[#6497b1] hover:from-[#6497b1] hover:to-[#b3cde0] text-white rounded-xl font-semibold transition-all shadow-xl transform hover:scale-105"
                  >
                    <div className="flex items-center gap-3">
                      <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12"/>
                      </svg>
                      Choose Image File
                    </div>
                  </button>
                  <p className="mt-4 text-gray-400 text-sm">Select a professional photo from your device</p>
                </div>
              ) : uploadedImageUrl && !capturedImage ? (
                <div 
                  ref={uploadContainerRef}
                  className="w-full h-full flex items-center justify-center cursor-move relative"
                  onMouseDown={handleMouseDown}
                  onMouseMove={handleMouseMove}
                  onMouseUp={handleMouseUp}
                  onMouseLeave={handleMouseUp}
                >
                  <img
                    src={uploadedImageUrl}
                    alt="Uploaded"
                    className="absolute max-w-none select-none"
                    style={{
                      transform: `translate(${imagePosition.x}px, ${imagePosition.y}px) scale(${imageScale})`,
                      transformOrigin: 'center',
                      userSelect: 'none',
                      pointerEvents: 'none'
                    }}
                    draggable={false}
                  />
                  <div className="absolute border-4 border-green-400 rounded-full pointer-events-none z-10" style={{ width: 340, height: 460, boxShadow: '0 0 0 9999px rgba(0, 0, 0, 0.5)' }} />
                  <div className="absolute left-4 top-4 bg-black/70 text-white p-3 rounded-lg text-sm z-20">
                    <p className="font-semibold mb-2">Drag to Position</p>
                    <p className="text-xs">• Drag the image to fit inside the oval</p>
                    <p className="text-xs">• Use the zoom slider to resize</p>
                  </div>
                  {/* Zoom Controls */}
                  <div className="absolute bottom-4 left-1/2 transform -translate-x-1/2 bg-black/70 px-6 py-3 rounded-lg z-20 pointer-events-auto">
                    <div className="flex items-center gap-4" onMouseDown={(e) => e.stopPropagation()}>
                      <span className="text-white text-sm font-medium">Zoom:</span>
                      <input
                        type="range"
                        min="0"
                        max="3"
                        step="0.1"
                        value={imageScale}
                        onChange={(e) => setImageScale(parseFloat(e.target.value))}
                        className="w-48"
                        onMouseDown={(e) => e.stopPropagation()}
                      />
                      <span className="text-white text-sm font-mono">{(imageScale * 100).toFixed(0)}%</span>
                    </div>
                  </div>
                </div>
              ) : capturedImage ? (
                <div className="w-full h-full flex items-center justify-center">
                  <img
                    src={capturedImage}
                    alt="Cropped preview"
                    className="rounded-[50%] object-cover"
                    style={{ width: 340, height: 460 }}
                  />
                </div>
              ) : null}
            </div>
          )}
        </div>

        {/* Control Panel */}
        <div className="bg-white/90 backdrop-blur-sm rounded-2xl shadow-xl border border-[#b3cde0]/30 p-6">
          {!capturedImage ? (
            <>
              {uploadMode === 'camera' ? (
                <>
                  {!rawCapturedImage ? (
                    <>
                      <button 
                        onClick={capture}
                        className="w-full bg-gradient-to-r from-[#005b96] to-[#6497b1] hover:from-[#6497b1] hover:to-[#b3cde0] text-white px-6 py-4 rounded-xl font-semibold transition-all shadow-lg transform hover:scale-105 flex items-center justify-center gap-2"
                      >
                        <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 9a2 2 0 012-2h.93a2 2 0 001.664-.89l.812-1.22A2 2 0 0110.07 4h3.86a2 2 0 011.664.89l.812 1.22A2 2 0 0018.07 7H19a2 2 0 012 2v9a2 2 0 01-2 2H5a2 2 0 01-2-2V9z"/>
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 13a3 3 0 11-6 0 3 3 0 016 0z"/>
                        </svg>
                        Capture Photo
                      </button>
                      <div className="mt-4 p-4 bg-gradient-to-br from-[#f8fafc] to-[#f1f5f9] rounded-xl border border-[#b3cde0]/30">
                        <div className="flex items-center gap-2 mb-2">
                          <svg className="w-5 h-5 text-[#005b96]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"/>
                          </svg>
                          <strong className="text-[#011f4b] text-sm">Debug Information</strong>
                        </div>
                        <pre className="mt-2 text-xs text-[#03396c] overflow-auto">{debugInfo ? JSON.stringify(debugInfo, null, 2) : 'No data'}</pre>
                      </div>
                    </>
                  ) : (
                    <>
                      <button
                        onClick={cropAndCaptureImage}
                        className="w-full bg-gradient-to-r from-purple-600 to-purple-700 hover:from-purple-700 hover:to-purple-800 text-white px-6 py-4 rounded-xl font-semibold transition-all shadow-lg transform hover:scale-105 flex items-center justify-center gap-2"
                      >
                        <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M14.121 14.121L19 19m-7-7l7-7m-7 7l-2.879 2.879M12 12L9.121 9.121m0 5.758a3 3 0 10-4.243 4.243 3 3 0 004.243-4.243zm0-5.758a3 3 0 10-4.243-4.243 3 3 0 004.243 4.243z"/>
                        </svg>
                        Crop & Preview
                      </button>
                      <button
                        onClick={() => {
                          window.location.reload()
                        }}
                        className="w-full mt-3 bg-gradient-to-r from-gray-600 to-gray-700 hover:from-gray-700 hover:to-gray-800 text-white px-6 py-3 rounded-xl font-semibold transition-all shadow-lg transform hover:scale-105 flex items-center justify-center gap-2"
                      >
                        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15"/>
                        </svg>
                        Recapture
                      </button>
                      <div className="mt-4 p-4 bg-gradient-to-br from-blue-50 to-indigo-50 border-2 border-blue-200 rounded-xl">
                        <div className="flex items-center gap-2 mb-3">
                          <svg className="w-5 h-5 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"/>
                          </svg>
                          <p className="font-semibold text-blue-900 text-sm">Instructions</p>
                        </div>
                        <ol className="list-decimal list-inside space-y-2 text-sm text-blue-800">
                          <li>Drag image to position</li>
                          <li>Use zoom slider to resize</li>
                          <li>Click "Crop & Preview"</li>
                        </ol>
                      </div>
                    </>
                  )}
                </>
              ) : (
                <>
                  {uploadedImageUrl && !capturedImage ? (
                    <button
                      onClick={cropAndCaptureImage}
                      className="w-full bg-gradient-to-r from-purple-600 to-purple-700 hover:from-purple-700 hover:to-purple-800 text-white px-6 py-4 rounded-xl font-semibold transition-all shadow-lg transform hover:scale-105 flex items-center justify-center gap-2"
                    >
                      <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M14.121 14.121L19 19m-7-7l7-7m-7 7l-2.879 2.879M12 12L9.121 9.121m0 5.758a3 3 0 10-4.243 4.243 3 3 0 004.243-4.243zm0-5.758a3 3 0 10-4.243-4.243 3 3 0 004.243 4.243z"/>
                      </svg>
                      Crop & Preview
                    </button>
                  ) : (
                    <button
                      onClick={() => fileInputRef.current?.click()}
                      className="w-full bg-gradient-to-r from-[#005b96] to-[#6497b1] hover:from-[#6497b1] hover:to-[#b3cde0] text-white px-6 py-4 rounded-xl font-semibold transition-all shadow-lg transform hover:scale-105 flex items-center justify-center gap-2"
                    >
                      <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z"/>
                      </svg>
                      Select Image
                    </button>
                  )}
                  <div className="mt-4 p-4 bg-gradient-to-br from-blue-50 to-indigo-50 border-2 border-blue-200 rounded-xl">
                    <div className="flex items-center gap-2 mb-3">
                      <svg className="w-5 h-5 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"/>
                      </svg>
                      <p className="font-semibold text-blue-900 text-sm">Instructions</p>
                    </div>
                    <ol className="list-decimal list-inside space-y-2 text-sm text-blue-800">
                      <li>Click to upload an image</li>
                      <li>Drag image to position</li>
                      <li>Use zoom slider to resize</li>
                      <li>Click "Crop & Preview"</li>
                    </ol>
                  </div>
                </>
              )}
            </>
          ) : (
            <>
              <div className="mb-4">
                <div className="relative rotate-90" style={{ width: '340px', height: '214px', border: '2px solid #e5e7eb', borderRadius: '8px', overflow: 'hidden', margin: '80px auto' }}>
                  <iframe
                    srcDoc={(() => {
                      const firstName = student?.firstName || '';
                      const middleName = student?.middleName || '';
                      const lastName = student?.lastName || '';
                      const regNo = student?.registrationNo || 'ID';
                      return `
                        <!DOCTYPE html>
                        <html>
                          <head>
                            <style>
                              * { margin: 0; padding: 0; box-sizing: border-box; }
                              html, body { width: 86mm; height: 54mm; margin: 0; padding: 0; overflow: hidden; font-family: Arial, sans-serif; }
                              .card-container { width: 86mm; height: 54mm; position: relative; }
                              .card-side { width: 86mm; height: 54mm; position: relative; background-size: 100% 100%; background-position: center center; background-repeat: no-repeat; }
                              .front-card { background-image: url('/background/student_card_front.png'); }
                              .card-overlay { position: absolute; width: 100%; height: 100%; top: 0; left: 0; }
                              .front-photo { position: absolute; top: 10.4mm; left: 24.5mm; width: 21.2mm; height: 21.2mm; border-radius: 90%; overflow: hidden; }
                              .front-photo img { width: 100%; height: 100%; object-fit: cover; transform: rotate(-90deg); }
                              .front-name { position: absolute; top: 40%; left: 26.8mm; transform: translateY(-50%) rotate(-90deg); transform-origin: center; width: 50mm; text-align: center; font-weight: bold; font-size: 8pt; color: #000; white-space: nowrap; }
                              .front-id { position: absolute; top: 40%; left: 36.3mm; transform: translateY(-50%) rotate(-90deg); transform-origin: center; width: 50mm; text-align: center; font-size: 7pt; font-weight: bold; color: #000; white-space: nowrap; }
                              .front-expiry { position: absolute; top: 40%; left: 40mm; transform: translateY(-50%) rotate(-90deg); transform-origin: center; width: 50mm; text-align: center; font-size: 6pt; font-weight: bold; color: #000; white-space: nowrap; }
                            </style>
                          </head>
                          <body>
                            <div class="card-container">
                              <div class="card-side front-card">
                                <div class="card-overlay">
                                  <div class="front-photo">
                                    <img src="${capturedImage}" alt="${firstName} ${lastName}" />
                                  </div>
                                  <div class="front-name">${firstName} ${middleName} ${lastName}</div>
                                  <div class="front-id">Student ID: ${regNo}</div>
                                  <div class="front-expiry">EXP: </div>
                                </div>
                              </div>
                            </div>
                          </body>
                        </html>
                      `;
                    })()}
                    style={{ width: '100%', height: '100%', border: 'none' }}
                    title="Card Preview"
                  />
                </div>
              </div>
              <div className="space-y-3">
                {((uploadMode === 'upload' && uploadedImageUrl) || (uploadMode === 'camera' && rawCapturedImage)) && (
                  <button 
                    onClick={() => {
                      setCapturedImage(null)
                    }}
                    className="w-full bg-gradient-to-r from-purple-600 to-purple-700 hover:from-purple-700 hover:to-purple-800 text-white px-6 py-3 rounded-xl font-semibold transition-all shadow-lg transform hover:scale-105 flex items-center justify-center gap-2"
                  >
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M14.121 14.121L19 19m-7-7l7-7m-7 7l-2.879 2.879M12 12L9.121 9.121m0 5.758a3 3 0 10-4.243 4.243 3 3 0 004.243-4.243zm0-5.758a3 3 0 10-4.243-4.243 3 3 0 004.243 4.243z"/>
                    </svg>
                    Re-Crop Image
                  </button>
                )}
                <button 
                  onClick={upload} 
                  disabled={uploading}
                  className="w-full bg-gradient-to-r from-green-600 to-green-700 hover:from-green-700 hover:to-green-800 text-white px-6 py-3 rounded-xl font-semibold transition-all shadow-lg disabled:opacity-50 disabled:cursor-not-allowed transform hover:scale-105 disabled:transform-none flex items-center justify-center gap-2"
                >
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7"/>
                  </svg>
                  {uploading ? 'Submitting...' : 'Submit & Go to Card Printing'}
                </button>
                <button 
                  onClick={() => {
                    // Stop existing stream first
                    if (streamRef.current) {
                      streamRef.current.getTracks().forEach(t => {
                        t.stop()
                      })
                      streamRef.current = null
                    }
                    if (videoRef.current) {
                      videoRef.current.srcObject = null
                    }
                    // Refresh the page for clean restart
                    window.location.reload()
                  }}
                  disabled={uploading}
                  className="w-full bg-gradient-to-r from-gray-600 to-gray-700 hover:from-gray-700 hover:to-gray-800 text-white px-6 py-3 rounded-xl font-semibold transition-all shadow-lg disabled:opacity-50 disabled:cursor-not-allowed transform hover:scale-105 disabled:transform-none flex items-center justify-center gap-2"
                >
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15"/>
                  </svg>
                  Retake/Reupload
                </button>
              </div>
            </>
          )}
        </div>
      </div>
      <canvas ref={captureCanvasRef} style={{display:'none'}} />
    </div>
  )
}
