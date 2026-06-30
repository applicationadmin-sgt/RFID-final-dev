const axios = require('axios');

(async () => {
  try {
    const LOGIN = { login: '12345', password: '12345' };
    console.log('Logging in...');
    const loginRes = await axios.post('http://localhost:5000/api/auth/login', LOGIN);
    const token = loginRes.data.token;

    console.log('Getting pending students...');
    const pendingRes = await axios.get('http://localhost:5000/api/students/pending-approval', {
      headers: { 'Authorization': `Bearer ${token}` }
    });

    const students = pendingRes.data.data.students || [];
    console.log('Found pending count:', students.length);
    if (students.length === 0) return console.log('No pending students to approve');

    const student = students[0];
    console.log('Approving student:', student.registrationNo, student.id);

    const approveRes = await axios.post(`http://localhost:5000/api/students/${student.id}/approve`, null, {
      headers: { 'Authorization': `Bearer ${token}` }
    });

    console.log('Approve response:', approveRes.data);
  } catch (error) {
    console.error('Error:', error.response ? error.response.data : error.message);
  }
})();
