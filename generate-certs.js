const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');

// Create certificates directory
const certDir = path.join(__dirname, 'certificates');
if (!fs.existsSync(certDir)) {
    fs.mkdirSync(certDir);
}

// Generate private key and certificate using Node.js
const forge = require('node-forge');

console.log('Generating SSL certificates...');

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
    value: 'IN'
}, {
    shortName: 'ST',
    value: 'Delhi'
}, {
    name: 'localityName',
    value: 'Delhi'
}, {
    name: 'organizationName',
    value: 'SGT University'
}, {
    shortName: 'OU',
    value: 'IT Department'
}];

cert.setSubject(attrs);
cert.setIssuer(attrs);

// Add extensions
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
    clientAuth: true,
    codeSigning: true,
    emailProtection: true,
    timeStamping: true
}, {
    name: 'nsCertType',
    client: true,
    server: true,
    email: true,
    objsign: true,
    sslCA: true,
    emailCA: true,
    objCA: true
}, {
    name: 'subjectAltName',
    altNames: [{
        type: 6, // URI
        value: 'http://localhost'
    }, {
        type: 7, // IP
        ip: '127.0.0.1'
    }, {
        type: 2, // DNS
        value: 'localhost'
    }]
}]);

// Self-sign certificate
cert.sign(keys.privateKey);

// Convert to PEM format
const pem = {
    privateKey: forge.pki.privateKeyToPem(keys.privateKey),
    certificate: forge.pki.certificateToPem(cert)
};

// Write files
fs.writeFileSync(path.join(certDir, 'key.pem'), pem.privateKey);
fs.writeFileSync(path.join(certDir, 'cert.pem'), pem.certificate);

console.log('SSL certificates generated successfully!');
console.log('Certificate: ' + path.join(certDir, 'cert.pem'));
console.log('Private Key: ' + path.join(certDir, 'key.pem'));