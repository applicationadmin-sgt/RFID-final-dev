const forge = require('node-forge');
const fs = require('fs');
const path = require('path');

console.log('Creating valid SSL certificates...');

// Generate a keypair
const keys = forge.pki.rsa.generateKeyPair(2048);

// Create a certificate
const cert = forge.pki.createCertificate();
cert.publicKey = keys.publicKey;
cert.serialNumber = '01';
cert.validity.notBefore = new Date();
cert.validity.notAfter = new Date();
cert.validity.notAfter.setFullYear(cert.validity.notBefore.getFullYear() + 1);

const attrs = [{
    name: 'commonName',
    value: 'localhost'
}, {
    name: 'countryName', 
    value: 'US'
}, {
    shortName: 'ST',
    value: 'CA'
}, {
    name: 'localityName',
    value: 'San Francisco'
}, {
    name: 'organizationName',
    value: 'Dev Corp'
}, {
    shortName: 'OU',
    value: 'IT'
}];

cert.setSubject(attrs);
cert.setIssuer(attrs);

// Add subject alt names for localhost and IP
cert.setExtensions([{
    name: 'basicConstraints',
    cA: true
}, {
    name: 'keyUsage',
    keyCertSign: true,
    digitalSignature: true,
    nonRepudiation: true,
    keyEncipherment: true,
    dataEncipherment: true
}, {
    name: 'extKeyUsage',
    serverAuth: true,
    clientAuth: true
}, {
    name: 'subjectAltName',
    altNames: [{
        type: 2, // DNS name
        value: 'localhost'
    }, {
        type: 7, // IP address
        ip: '127.0.0.1'
    }, {
        type: 7, // Network IP
        ip: '10.20.53.17'
    }]
}]);

// Self-sign certificate
cert.sign(keys.privateKey);

// Convert to PEM format
const pem = {
    privateKey: forge.pki.privateKeyToPem(keys.privateKey),
    certificate: forge.pki.certificateToPem(cert)
};

// Ensure certificates directory exists
const certDir = path.join(__dirname, 'certificates');
if (!fs.existsSync(certDir)) {
    fs.mkdirSync(certDir);
}

// Write files
fs.writeFileSync(path.join(certDir, 'key.pem'), pem.privateKey);
fs.writeFileSync(path.join(certDir, 'cert.pem'), pem.certificate);

// Copy to frontend and backend
const frontendCertDir = path.join(__dirname, 'frontend', 'certificates');
const backendCertDir = path.join(__dirname, 'backend', 'certificates');

if (!fs.existsSync(frontendCertDir)) fs.mkdirSync(frontendCertDir);
if (!fs.existsSync(backendCertDir)) fs.mkdirSync(backendCertDir);

fs.writeFileSync(path.join(frontendCertDir, 'key.pem'), pem.privateKey);
fs.writeFileSync(path.join(frontendCertDir, 'cert.pem'), pem.certificate);
fs.writeFileSync(path.join(backendCertDir, 'key.pem'), pem.privateKey);
fs.writeFileSync(path.join(backendCertDir, 'cert.pem'), pem.certificate);

console.log('✅ Valid SSL certificates created successfully!');
console.log('📁 Created in: certificates/, frontend/certificates/, backend/certificates/');
console.log('🔧 Files: key.pem, cert.pem');
console.log('🌐 Valid for: localhost, 127.0.0.1, 10.20.53.17');