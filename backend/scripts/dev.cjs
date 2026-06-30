const { spawn } = require('child_process');
const os = require('os');

// Get the LAN IPv4 address
function getLanIp() {
  const interfaces = os.networkInterfaces();
  for (const name of Object.keys(interfaces)) {
    for (const iface of interfaces[name]) {
      // Skip internal (loopback) and non-IPv4 addresses
      if (iface.family === 'IPv4' && !iface.internal) {
        return iface.address;
      }
    }
  }
  return 'localhost';
}

const lanIp = getLanIp();
const port = process.env.PORT || 5000;

console.log(`\n🌐 Backend will be available on network at: http://${lanIp}:${port}\n`);

// Run nodemon with ts-node
const child = spawn('npx', ['nodemon', 'src/index.ts'], {
  cwd: process.cwd(),
  stdio: 'inherit',
  shell: true,
  env: {
    ...process.env,
    NETWORK_IP: lanIp
  }
});

child.on('error', (err) => {
  console.error('Failed to start backend:', err);
  process.exit(1);
});

child.on('close', (code) => {
  process.exit(code || 0);
});
