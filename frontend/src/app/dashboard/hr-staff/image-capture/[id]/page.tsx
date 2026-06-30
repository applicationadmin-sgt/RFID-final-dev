"use client"

import { useEffect, useRef, useState } from 'react'
import { useParams, useRouter, useSearchParams } from 'next/navigation'
import { apiClient } from '@/lib/api'

interface Staff { 
  id: string
  employeeId: string
  employee: {
    empId?: string
    firstName?: string
    lastName?: string
    userLogin?: {
      firstName: string
      lastName?: string
      email: string
    }
  }
}

export default function StaffImageCapturePage() {
  const router = useRouter()
  const params = useParams()
  const searchParams = useSearchParams()
  const staffId = params?.id as string
  const initialMode = searchParams?.get('mode') === 'upload' ? 'upload' : 'camera'

  const [staff, setStaff] = useState<Staff | null>(null)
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
      try { 
        setLoading(true)
        const res = await apiClient.get(`/staff-approvals/hr-non-teaching/${staffId}`)
        if (res.success) setStaff(res.data)
        else setError('Staff not found')
      } catch (e:any) { 
        setError('Failed to load staff')
      } finally { 
        setLoading(false)
      }
    }
    if (staffId) f()
  }, [staffId])

  useEffect(() => setDetectorReady(true), [])

  useEffect(() => {
    const startCam = async () => {
      if (!staff || uploadMode !== 'camera') return
      try { 
        const s = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'user' }, audio: false })
        streamRef.current = s
        if (videoRef.current) videoRef.current.srcObject = s
      } catch (err) { 
        setError('Camera access error')
      }
    }
    startCam()
    return () => { if (streamRef.current) streamRef.current.getTracks().forEach(t=>t.stop()) }
  }, [staff, uploadMode])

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
    
    let skinPixels = 0
    let totalPixelsInOval = 0
    let minX = Infinity, maxX = -Infinity
    let minY = Infinity, maxY = -Infinity
    
    const step = 4
    
    for (let y = 0; y < h; y += step) {
      for (let x = 0; x < w; x += step) {
        const dx = (left + x) - centerX
        const dy = (top + y) - centerY
        
        if ((dx * dx) / (rx * rx) + (dy * dy) / (ry * ry) > 1) continue
        
        totalPixelsInOval++
        
        const idx = (y * w + x) * 4
        const r = data[idx]
        const g = data[idx + 1]
        const b = data[idx + 2]
        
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
    
    const widthCoverage = ovalW > 0 ? faceWidth / ovalW : 0
    const heightCoverage = ovalH > 0 ? faceHeight / ovalH : 0
    
    const ovalLeft = centerX - rx
    const ovalRight = centerX + rx
    const ovalTop = centerY - ry
    const ovalBottom = centerY + ry
    
    const leftMargin = minX !== Infinity ? (minX - ovalLeft) / ovalW : 0
    const rightMargin = maxX !== -Infinity ? (ovalRight - maxX) / ovalW : 0
    const topMargin = minY !== Infinity ? (minY - ovalTop) / ovalH : 0
    const bottomMargin = maxY !== -Infinity ? (ovalBottom - maxY) / ovalH : 0
    
    const isFaceInside = minX > ovalLeft && maxX < ovalRight && minY > ovalTop && maxY < ovalBottom
    const hasGoodCoverage = widthCoverage >= 0.6 && widthCoverage <= 0.95 && 
                           heightCoverage >= 0.6 && heightCoverage <= 0.95
    const hasGoodMargins = leftMargin >= 0.03 && rightMargin >= 0.03 && 
                          topMargin >= 0.03 && bottomMargin >= 0.03
    const hasGoodSkin = skinRatio >= 0.10 && skinRatio <= 0.45
    
    const isAligned = isFaceInside && hasGoodCoverage && hasGoodMargins && hasGoodSkin
    
    if (isAligned) {
      alignCounter.current = Math.min(alignCounter.current + 1, 8)
    } else {
      alignCounter.current = Math.max(alignCounter.current - 1, 0)
    }
    
    setFaceDetected(alignCounter.current >= 4)
    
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

  useEffect(()=>{ 
    let mounted=true
    const loop=()=>{ 
      if (!mounted) return
      analyze()
      rafRef.current=requestAnimationFrame(loop)
    }
    rafRef.current=requestAnimationFrame(loop)
    return ()=>{ 
      mounted=false
      if (rafRef.current) cancelAnimationFrame(rafRef.current)
    }
  },[detectorReady, capturedImage])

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

  const upload = async () => { 
    if (!staff || !capturedImage) return
    try { 
      setUploading(true)
      const r = await fetch(capturedImage)
      const blob = await r.blob()
      const f = new Blob([blob], { type: 'image/jpeg' })
      const form = new FormData()
      form.append('photo', f, `${staff.employeeId}-photo.jpg`)
      
      const res = await apiClient.post(`/staff-approvals/hr-non-teaching/upload-photo/${staff.id}`, form, {
        headers: {
          'Content-Type': 'multipart/form-data',
        },
      })
      
      if (res.success) {
        router.push('/dashboard/hr-staff/card-printing')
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
      setRawCapturedImage(null)
    }
    
    img.src = sourceImage
  }

  if (loading) return <div className="min-h-screen flex items-center justify-center">Loading...</div>
  if (error || !staff) return <div className="min-h-screen flex items-center justify-center">{error || 'No staff'} <button onClick={()=>router.back()}>Back</button></div>

  return (
    <div className="p-6 max-w-7xl mx-auto">
      {/* Header with gradient */}
      <div className="bg-gradient-to-r from-[#005b96] to-[#6497b1] p-6 rounded-lg shadow-lg mb-6">
        <h1 className="text-2xl font-bold text-white">
          📸 Staff Photo Capture
        </h1>
        <p className="text-white/90 mt-2">
          {staff.employee?.userLogin?.firstName} {staff.employee?.userLogin?.lastName}
        </p>
      </div>

      {/* Mode Selector */}
      <div className="flex gap-4 mb-6">
        <button
          onClick={() => setUploadMode('camera')}
          className={`flex-1 py-3 px-6 rounded-lg font-semibold transition-all ${
            uploadMode === 'camera'
              ? 'bg-[#005b96] text-white shadow-lg'
              : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
          }`}
        >
          📷 Camera Capture
        </button>
        <button
          onClick={() => setUploadMode('upload')}
          className={`flex-1 py-3 px-6 rounded-lg font-semibold transition-all ${
            uploadMode === 'upload'
              ? 'bg-[#005b96] text-white shadow-lg'
              : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
          }`}
        >
          📤 Upload Image
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 bg-black rounded overflow-hidden relative" style={{ aspectRatio: '16/9' }}>
          {uploadMode === 'camera' ? (
            <>
              {!rawCapturedImage ? (
                <>
                  <video ref={videoRef} autoPlay muted playsInline className="w-full h-full object-cover" />
                  <canvas ref={detectCanvasRef} style={{display:'none'}} />
                  <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                    <div ref={ovalRef} className={`border-4 rounded-full ${faceDetected? 'border-green-400':'border-white'}`} style={{ width: 340, height: 460 }} />
                    <div className="absolute left-4 top-4 bg-black/60 text-white p-2 rounded text-sm">
                      Detector: {detectorReady? 'Ready':'Loading'}<br/>
                      Face: {faceDetected? 'Aligned':'Not Aligned'}
                    </div>
                  </div>
                </>
              ) : (
                <div 
                  ref={uploadContainerRef}
                  className="w-full h-full flex items-center justify-center cursor-move relative overflow-hidden"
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
                    <p className="font-semibold mb-2">Adjust Image Position</p>
                    <p className="text-xs">• Drag the image to position</p>
                    <p className="text-xs">• Use zoom slider to resize</p>
                  </div>
                  {/* Zoom Controls */}
                  <div className="absolute bottom-4 left-1/2 transform -translate-x-1/2 bg-black/70 px-6 py-3 rounded-lg z-20 pointer-events-auto">
                    <div className="flex items-center gap-4" onMouseDown={(e) => e.stopPropagation()}>
                      <span className="text-white text-sm font-medium">Zoom:</span>
                      <input
                        type="range"
                        min="0.5"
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
              )}
            </>
          ) : (
            <div className="w-full h-full flex items-center justify-center relative overflow-hidden bg-gray-900">
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                onChange={handleFileUpload}
                className="hidden"
              />
              
              {!uploadedImageUrl && !capturedImage ? (
                <div className="text-center">
                  <button
                    onClick={() => fileInputRef.current?.click()}
                    className="px-8 py-4 bg-blue-600 hover:bg-blue-700 text-white rounded-lg font-semibold transition-all shadow-lg"
                  >
                    <div className="flex items-center gap-3">
                      <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12"/>
                      </svg>
                      Choose Image File
                    </div>
                  </button>
                  <p className="mt-4 text-gray-400 text-sm">Click to select an image from your device</p>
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
                        min="0.5"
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
        <div className="bg-white p-4 rounded shadow-lg">
          {!capturedImage ? (
            <>
              {uploadMode === 'camera' ? (
                <>
                  {!rawCapturedImage ? (
                    <>
                      <button 
                        onClick={capture}
                        className="w-full bg-blue-600 hover:bg-blue-700 text-white px-4 py-3 rounded-lg font-semibold transition-all"
                      >
                        📸 Capture Photo
                      </button>
                      <div className="mt-3 text-sm text-gray-600">
                        <strong>Debug:</strong> {debugInfo ? JSON.stringify(debugInfo) : '—'}
                      </div>
                    </>
                  ) : (
                    <>
                      <button
                        onClick={cropAndCaptureImage}
                        className="w-full bg-purple-600 hover:bg-purple-700 text-white px-4 py-3 rounded-lg font-semibold transition-all shadow-md mb-2"
                      >
                        ✂️ Crop & Preview
                      </button>
                      <button
                        onClick={() => window.location.reload()}
                        className="w-full bg-gray-600 hover:bg-gray-700 text-white px-4 py-3 rounded-lg font-semibold transition-all shadow-md"
                      >
                        🔄 Retake
                      </button>
                    </>
                  )}
                </>
              ) : (
                <>
                  {uploadedImageUrl && !capturedImage ? (
                    <button
                      onClick={cropAndCaptureImage}
                      className="w-full bg-purple-600 hover:bg-purple-700 text-white px-4 py-3 rounded-lg font-semibold transition-all shadow-md"
                    >
                      ✂️ Crop & Preview
                    </button>
                  ) : (
                    <button
                      onClick={() => fileInputRef.current?.click()}
                      className="w-full bg-blue-600 hover:bg-blue-700 text-white px-4 py-3 rounded-lg font-semibold transition-all shadow-md"
                    >
                      📁 Select Image
                    </button>
                  )}
                  <div className="mt-4 p-4 bg-blue-50 border border-blue-200 rounded-lg text-sm text-blue-800">
                    <p className="font-semibold mb-2">📝 Instructions:</p>
                    <ol className="list-decimal list-inside space-y-1">
                      <li>Click to upload an image</li>
                      <li>Drag the image to position</li>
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
                      const firstName = staff?.employee?.firstName || staff?.employee?.userLogin?.firstName || '';
                      const lastName = staff?.employee?.lastName || staff?.employee?.userLogin?.lastName || '';
                      const name = `${firstName} ${lastName}`.trim();
                      const empId = staff?.employee?.empId || staff?.employeeId || 'ID';
                      return `
                        <!DOCTYPE html>
                        <html>
                          <head>
                            <style>
                              * { margin: 0; padding: 0; box-sizing: border-box; }
                              html, body { width: 86mm; height: 54mm; margin: 0; padding: 0; overflow: hidden; font-family: Arial, sans-serif; }
                              .card-container { width: 86mm; height: 54mm; position: relative; }
                              .card-side { width: 86mm; height: 54mm; position: relative; background-size: 100% 100%; background-position: center center; background-repeat: no-repeat; }
                              .front-card { background-image: url('/background/staff_card_front.png'); }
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
                                    <img src="${capturedImage}" alt="${name}" />
                                  </div>
                                  <div class="front-name">${name}</div>
                                  <div class="front-id">Staff ID: ${empId}</div>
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
                {uploadMode === 'upload' && uploadedImageUrl && (
                  <button 
                    onClick={() => {
                      setCapturedImage(null)
                    }}
                    className="w-full bg-purple-600 hover:bg-purple-700 text-white px-4 py-3 rounded-lg font-semibold transition-all shadow-md"
                  >
                    ✂️ Re-Crop Image
                  </button>
                )}
                <button 
                  onClick={upload} 
                  disabled={uploading}
                  className="w-full bg-green-600 hover:bg-green-700 text-white px-4 py-3 rounded-lg font-semibold transition-all disabled:bg-gray-400 disabled:cursor-not-allowed"
                >
                  {uploading ? '⏳ Submitting...' : '✓ Submit & Go to Card Printing'}
                </button>
                <button 
                  onClick={() => window.location.reload()}
                  disabled={uploading}
                  className="w-full bg-gray-600 hover:bg-gray-700 text-white px-4 py-3 rounded-lg font-semibold transition-all disabled:bg-gray-400 disabled:cursor-not-allowed"
                >
                  🔄 Retake/Reupload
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
