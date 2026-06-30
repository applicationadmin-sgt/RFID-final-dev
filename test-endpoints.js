const axios = require('axios');
const FormData = require('form-data');

async function testImageCaptureEndpoints() {
  try {
    console.log('🔐 Testing authentication...');
    
    // Login first with correct format
    const loginResponse = await axios.post('http://localhost:5000/api/auth/login', {
      login: '12345',
      password: '12345'
    });

    if (!loginResponse.data.success) {
      console.log('❌ Login failed:', loginResponse.data);
      return;
    }

    const token = loginResponse.data.token;
    console.log('✅ Login successful');

    // Test approved students endpoint
    console.log('\n📋 Testing approved students endpoint...');
    try {
      const studentsResponse = await axios.get('http://localhost:5000/api/students/approved?limit=5', {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });

      console.log('✅ Approved students endpoint working');
      console.log(`   Response structure:`, {
        success: studentsResponse.data.success,
        dataExists: !!studentsResponse.data.data,
        studentsCount: studentsResponse.data.data?.students?.length || 0,
        pagination: studentsResponse.data.data?.pagination
      });

      if (studentsResponse.data.data?.students?.length > 0) {
        console.log(`   First student:`, {
          id: studentsResponse.data.data.students[0].id,
          name: studentsResponse.data.data.students[0].firstName,
          status: studentsResponse.data.data.students[0].dataEntryStatus
        });
      } else {
        console.log('   No approved students found');
      }
    } catch (error) {
      console.log('❌ Approved students endpoint error:', error.response?.data || error.message);
    }

    // Test creating a simple image file for upload
    console.log('\n📸 Testing photo upload capability...');
    
    // Create a minimal test image (1x1 pixel JPEG)
    const testImageBuffer = Buffer.from([
      0xFF, 0xD8, 0xFF, 0xE0, 0x00, 0x10, 0x4A, 0x46, 0x49, 0x46, 0x00, 0x01,
      0x01, 0x01, 0x00, 0x48, 0x00, 0x48, 0x00, 0x00, 0xFF, 0xDB, 0x00, 0x43,
      0x00, 0xFF, 0xC0, 0x00, 0x11, 0x08, 0x00, 0x01, 0x00, 0x01, 0x01, 0x01,
      0x11, 0x00, 0x02, 0x11, 0x01, 0x03, 0x11, 0x01, 0xFF, 0xC4, 0x00, 0x14,
      0x00, 0x01, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00,
      0x00, 0x00, 0x00, 0x00, 0x00, 0x08, 0xFF, 0xDA, 0x00, 0x08, 0x01, 0x01,
      0x00, 0x00, 0x3F, 0x00, 0xD2, 0xFF, 0xD9
    ]);

    // Test with a fake student ID (this will fail but shows if the endpoint works)
    const formData = new FormData();
    formData.append('photo', testImageBuffer, {
      filename: 'test-photo.jpg',
      contentType: 'image/jpeg'
    });

    try {
      const uploadResponse = await axios.post(
        'http://localhost:5000/api/students/fake-id/photo', 
        formData,
        {
          headers: {
            'Authorization': `Bearer ${token}`,
            ...formData.getHeaders()
          }
        }
      );
      console.log('✅ Photo upload endpoint accessible');
    } catch (error) {
      if (error.response?.status === 404) {
        console.log('✅ Photo upload endpoint accessible (student not found as expected)');
      } else if (error.response?.status === 400 && error.response?.data?.error === 'Student data must be approved before uploading photo') {
        console.log('✅ Photo upload endpoint working (validation working)');
      } else {
        console.log('❌ Photo upload error:', error.response?.data || error.message);
      }
    }

    console.log('\n🎯 Backend endpoints are ready for testing!');
    
  } catch (error) {
    console.error('❌ Test error:', error.response?.data || error.message);
  }
}

testImageCaptureEndpoints();