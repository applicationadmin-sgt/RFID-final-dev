// Debug script to test camera functionality
console.log('🎥 Testing Camera Access...');

async function testCameraAccess() {
  try {
    const stream = await navigator.mediaDevices.getUserMedia({
      video: {
        width: { ideal: 640 },
        height: { ideal: 480 },
        facingMode: 'user'
      },
      audio: false
    });
    
    console.log('✅ Camera access granted');
    console.log('Stream details:', {
      id: stream.id,
      active: stream.active,
      videoTracks: stream.getVideoTracks().length,
      audioTracks: stream.getAudioTracks().length
    });
    
    // Create a video element to test display
    const video = document.createElement('video');
    video.srcObject = stream;
    video.autoplay = true;
    video.playsInline = true;
    video.muted = true;
    video.style.width = '320px';
    video.style.height = '240px';
    video.style.border = '2px solid green';
    
    document.body.appendChild(video);
    
    console.log('✅ Video element created and added to page');
    
    // Test photo capture after 3 seconds
    setTimeout(() => {
      const canvas = document.createElement('canvas');
      const context = canvas.getContext('2d');
      
      canvas.width = video.videoWidth || 640;
      canvas.height = video.videoHeight || 480;
      
      if (context) {
        context.drawImage(video, 0, 0);
        const dataURL = canvas.toDataURL('image/jpeg', 0.8);
        
        console.log('✅ Photo captured, data URL length:', dataURL.length);
        
        // Show captured image
        const img = document.createElement('img');
        img.src = dataURL;
        img.style.width = '320px';
        img.style.border = '2px solid blue';
        document.body.appendChild(img);
        
        console.log('✅ Captured image displayed');
      }
      
      // Stop the stream
      stream.getTracks().forEach(track => track.stop());
      console.log('✅ Camera stream stopped');
      
    }, 3000);
    
  } catch (error) {
    console.error('❌ Camera access failed:', error);
    console.log('Error details:', {
      name: error.name,
      message: error.message,
      constraint: error.constraint
    });
  }
}

// Also test if we're in a secure context
console.log('Secure context:', window.isSecureContext);
console.log('Protocol:', window.location.protocol);
console.log('Hostname:', window.location.hostname);

// Test camera access
testCameraAccess();