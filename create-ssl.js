const fs = require('fs');
const forge = require('node-forge');

// Create certificates using node-forge (proper way)
console.log('Generating proper SSL certificates...');

// Generate RSA key pair
const keys = forge.pki.rsa.generateKeyPair(2048);

// Create certificate
const cert = forge.pki.createCertificate();
cert.publicKey = keys.publicKey;
cert.serialNumber = '01';
cert.validity.notBefore = new Date();
cert.validity.notAfter = new Date();
cert.validity.notAfter.setFullYear(cert.validity.notBefore.getFullYear() + 1);

// Certificate attributes
const attrs = [
  { name: 'commonName', value: 'localhost' },
  { name: 'countryName', value: 'IN' },
  { name: 'stateOrProvinceName', value: 'Delhi' },
  { name: 'localityName', value: 'Delhi' },
  { name: 'organizationName', value: 'SGT University' }
];

cert.setSubject(attrs);
cert.setIssuer(attrs);

// Add extensions for modern browsers
cert.setExtensions([
  { name: 'basicConstraints', cA: true },
  { name: 'keyUsage', keyCertSign: true, digitalSignature: true, nonRepudiation: true, keyEncipherment: true, dataEncipherment: true },
  { name: 'extKeyUsage', serverAuth: true, clientAuth: true },
  { name: 'subjectAltName', altNames: [
    { type: 2, value: 'localhost' },
    { type: 7, ip: '127.0.0.1' },
    { type: 7, ip: '10.20.53.17' },
    { type: 2, value: '*.localhost' }
  ]}
]);

// Self-sign certificate
cert.sign(keys.privateKey, forge.md.sha256.create());

// Convert to PEM
const privateKeyPem = forge.pki.privateKeyToPem(keys.privateKey);
const certPem = forge.pki.certificateToPem(cert);

// Write certificate files
fs.writeFileSync('certificates/key.pem', privateKeyPem);
fs.writeFileSync('certificates/cert.pem', certPem);

// Copy to both frontend and backend
fs.writeFileSync('frontend/certificates/key.pem', privateKeyPem);
fs.writeFileSync('frontend/certificates/cert.pem', certPem);
fs.writeFileSync('backend/certificates/key.pem', privateKeyPem);
fs.writeFileSync('backend/certificates/cert.pem', certPem);

console.log('✅ SSL certificates generated successfully!');
console.log('📁 Certificate files created in:');
console.log('   - certificates/');
console.log('   - frontend/certificates/');
console.log('   - backend/certificates/');
console.log('🔒 Certificates include SAN for localhost and your network IP');