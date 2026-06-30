const axios = require('axios');
const FormData = require('form-data');
const fs = require('fs');
const path = require('path');

// Configuration
const BASE_URL = 'http://localhost:5000/api';
const TEST_IMAGE_PATH = path.join(__dirname, 'test-image.jpg');

// Create a simple test image if it doesn't exist
if (!fs.existsSync(TEST_IMAGE_PATH)) {
  // Create a minimal JPEG file (1x1 pixel black image)
  const minimalJpeg = Buffer.from([
    0xFF, 0xD8, 0xFF, 0xE0, 0x00, 0x10, 0x4A, 0x46, 0x49, 0x46, 0x00, 0x01,
    0x01, 0x01, 0x00, 0x48, 0x00, 0x48, 0x00, 0x00, 0xFF, 0xDB, 0x00, 0x43,
    0x00, 0x08, 0x06, 0x06, 0x07, 0x06, 0x05, 0x08, 0x07, 0x07, 0x07, 0x09,
    0x09, 0x08, 0x0A, 0x0C, 0x14, 0x0D, 0x0C, 0x0B, 0x0B, 0x0C, 0x19, 0x12,
    0x13, 0x0F, 0x14, 0x1D, 0x1A, 0x1F, 0x1E, 0x1D, 0x1A, 0x1C, 0x1C, 0x20,
    0x24, 0x2E, 0x27, 0x20, 0x22, 0x2C, 0x23, 0x1C, 0x1C, 0x28, 0x37, 0x29,
    0x2C, 0x30, 0x31, 0x34, 0x34, 0x34, 0x1F, 0x27, 0x39, 0x3D, 0x38, 0x32,
    0x3C, 0x2E, 0x33, 0x34, 0x32, 0xFF, 0xC0, 0x00, 0x11, 0x08, 0x00, 0x01,
    0x00, 0x01, 0x01, 0x01, 0x11, 0x00, 0x02, 0x11, 0x01, 0x03, 0x11, 0x01,
    0xFF, 0xC4, 0x00, 0x14, 0x00, 0x01, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00,
    0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x08, 0xFF, 0xC4,
    0x00, 0x14, 0x10, 0x01, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00,
    0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0xFF, 0xDA, 0x00, 0x0C,
    0x03, 0x01, 0x00, 0x02, 0x11, 0x03, 0x11, 0x00, 0x3F, 0x00, 0x8A, 0x00,
    0xFF, 0xD9
  ]);
  
  fs.writeFileSync(TEST_IMAGE_PATH, minimalJpeg);
  console.log('✓ Created test image file');
}

let authToken = '';
let testStudentId = '';

// Test functions
async function login() {
  try {
    console.log('\n🔐 Testing authentication...');
    
    const response = await axios.post(`${BASE_URL}/auth/login`, {
      uid: process.env.SUPERADMIN_UID || 'superadmin123',
      password: process.env.SUPERADMIN_PASSWORD || 'SuperAdmin@123'
    });

    if (response.data.success) {
      authToken = response.data.data.token;
      console.log('✅ Authentication successful');
      return true;
    } else {
      console.log('❌ Authentication failed:', response.data.error);
      return false;
    }
  } catch (error) {
    console.log('❌ Authentication error:', error.response?.data?.error || error.message);
    return false;
  }
}

async function getApprovedStudents() {
  try {
    console.log('\n📋 Testing GET /api/students/approved...');
    
    const response = await axios.get(`${BASE_URL}/students/approved?page=1&limit=5`, {
      headers: {
        'Authorization': `Bearer ${authToken}`
      }
    });

    if (response.data.success) {
      console.log('✅ Successfully fetched approved students');
      console.log(`   Found ${response.data.data.students.length} approved students`);
      console.log(`   Total: ${response.data.data.pagination.total}`);
      
      // Store first student ID for photo upload test
      if (response.data.data.students.length > 0) {
        testStudentId = response.data.data.students[0].id;
        const student = response.data.data.students[0];
        console.log(`   Test student: ${student.firstName} ${student.lastName} (${student.registrationNo})`);
        console.log(`   Has photo: ${student.photoPath ? 'Yes' : 'No'}`);
      } else {
        console.log('   No approved students found for testing photo upload');
      }
      
      return true;
    } else {
      console.log('❌ Failed to fetch approved students:', response.data.error);
      return false;
    }
  } catch (error) {
    console.log('❌ Error fetching approved students:', error.response?.data?.error || error.message);
    return false;
  }
}

async function uploadStudentPhoto() {
  if (!testStudentId) {
    console.log('\n📸 Skipping photo upload test - no approved student available');
    return false;
  }

  try {
    console.log(`\n📸 Testing POST /api/students/${testStudentId}/photo...`);
    
    // Create form data with the test image
    const formData = new FormData();
    formData.append('photo', fs.createReadStream(TEST_IMAGE_PATH), {
      filename: 'test-student-photo.jpg',
      contentType: 'image/jpeg'
    });

    const response = await axios.post(
      `${BASE_URL}/students/${testStudentId}/photo`,
      formData,
      {
        headers: {
          'Authorization': `Bearer ${authToken}`,
          ...formData.getHeaders()
        }
      }
    );

    if (response.data.success) {
      console.log('✅ Photo uploaded successfully');
      console.log(`   Student: ${response.data.data.firstName} ${response.data.data.lastName}`);
      console.log(`   Registration: ${response.data.data.registrationNo}`);
      console.log(`   Photo path: ${response.data.data.photoPath}`);
      return true;
    } else {
      console.log('❌ Photo upload failed:', response.data.error);
      return false;
    }
  } catch (error) {
    console.log('❌ Photo upload error:', error.response?.data?.error || error.message);
    return false;
  }
}

async function testSearchFunctionality() {
  try {
    console.log('\n🔍 Testing search functionality...');
    
    const response = await axios.get(`${BASE_URL}/students/approved?search=test&page=1&limit=5`, {
      headers: {
        'Authorization': `Bearer ${authToken}`
      }
    });

    if (response.data.success) {
      console.log('✅ Search functionality working');
      console.log(`   Search results: ${response.data.data.students.length} students`);
      return true;
    } else {
      console.log('❌ Search failed:', response.data.error);
      return false;
    }
  } catch (error) {
    console.log('❌ Search error:', error.response?.data?.error || error.message);
    return false;
  }
}

async function testImageAccess() {
  if (!testStudentId) {
    console.log('\n🖼️ Skipping image access test - no test student');
    return false;
  }

  try {
    console.log('\n🖼️ Testing image file access...');
    
    // First get the student to see if they have a photo
    const studentResponse = await axios.get(`${BASE_URL}/students/${testStudentId}`, {
      headers: {
        'Authorization': `Bearer ${authToken}`
      }
    });

    if (studentResponse.data.success && studentResponse.data.data.photoPath) {
      const photoPath = studentResponse.data.data.photoPath;
      console.log(`   Photo path: ${photoPath}`);
      
      // Try to access the image via the static route
      const imageResponse = await axios.get(`http://localhost:5000/${photoPath}`, {
        responseType: 'arraybuffer'
      });

      if (imageResponse.status === 200) {
        console.log('✅ Image file accessible via static route');
        console.log(`   Image size: ${imageResponse.data.length} bytes`);
        return true;
      } else {
        console.log('❌ Image not accessible');
        return false;
      }
    } else {
      console.log('   No photo available for access test');
      return false;
    }
  } catch (error) {
    console.log('❌ Image access error:', error.response?.status || error.message);
    return false;
  }
}

// Main test execution
async function runTests() {
  console.log('🧪 Starting Image Capture API Tests');
  console.log('=====================================');

  const results = {
    auth: false,
    approvedStudents: false,
    photoUpload: false,
    search: false,
    imageAccess: false
  };

  // Test authentication
  results.auth = await login();
  if (!results.auth) {
    console.log('\n❌ Cannot proceed without authentication');
    return;
  }

  // Test approved students endpoint
  results.approvedStudents = await getApprovedStudents();

  // Test photo upload
  results.photoUpload = await uploadStudentPhoto();

  // Test search functionality
  results.search = await testSearchFunctionality();

  // Test image access
  results.imageAccess = await testImageAccess();

  // Summary
  console.log('\n📊 Test Results Summary');
  console.log('========================');
  console.log(`Authentication: ${results.auth ? '✅ PASS' : '❌ FAIL'}`);
  console.log(`Approved Students: ${results.approvedStudents ? '✅ PASS' : '❌ FAIL'}`);
  console.log(`Photo Upload: ${results.photoUpload ? '✅ PASS' : '❌ FAIL'}`);
  console.log(`Search: ${results.search ? '✅ PASS' : '❌ FAIL'}`);
  console.log(`Image Access: ${results.imageAccess ? '✅ PASS' : '❌ FAIL'}`);

  const passedTests = Object.values(results).filter(Boolean).length;
  const totalTests = Object.keys(results).length;
  
  console.log(`\n🎯 Overall: ${passedTests}/${totalTests} tests passed`);
  
  if (passedTests === totalTests) {
    console.log('🎉 All tests passed! Image capture system is working correctly.');
  } else {
    console.log('⚠️  Some tests failed. Check the logs above for details.');
  }

  // Cleanup
  if (fs.existsSync(TEST_IMAGE_PATH)) {
    fs.unlinkSync(TEST_IMAGE_PATH);
    console.log('\n🧹 Cleaned up test image file');
  }
}

// Run tests
runTests().catch(error => {
  console.error('💥 Test execution failed:', error);
  process.exit(1);
});