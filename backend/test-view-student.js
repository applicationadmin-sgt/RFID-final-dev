const axios = require('axios');

(async () => {
  try {
    const loginRes = await axios.post('http://localhost:5000/api/auth/login', { login: '12345', password: '12345' });
    const token = loginRes.data.token;

    const pending = await axios.get('http://localhost:5000/api/students/pending-approval', { headers: { 'Authorization': `Bearer ${token}` } });
    const students = pending.data.data.students || [];
    console.log('Pending count:', students.length);
    if (students.length === 0) return console.log('No pending students');

    const s = students[0];
    console.log('Fetching details for', s.registrationNo, s.id);

    const details = await axios.get(`http://localhost:5000/api/students/${s.id}`, { headers: { 'Authorization': `Bearer ${token}` } });
    console.log('Details:', JSON.stringify(details.data, null, 2));
  } catch (err) {
    console.error('Error:', err.response ? err.response.data : err.message);
  }
})();
