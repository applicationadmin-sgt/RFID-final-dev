const fs = require('fs');
const path = require('path');

const frontendSrc = 'c:\\Users\\pawan\\Downloads\\idcard\\rfid\\rfid_stable\\frontend\\src';

// Recursively find all .tsx files
function findAllTsxFiles(dir) {
    let files = [];
    const items = fs.readdirSync(dir);
    
    items.forEach(item => {
        const fullPath = path.join(dir, item);
        const stat = fs.statSync(fullPath);
        
        if (stat.isDirectory()) {
            files = files.concat(findAllTsxFiles(fullPath));
        } else if (item.endsWith('.tsx')) {
            files.push(fullPath);
        }
    });
    
    return files;
}

const tsxFiles = findAllTsxFiles(frontendSrc);
let fixed = 0;

console.log(`\nFound ${tsxFiles.length} .tsx files to check\n`);

tsxFiles.forEach(filePath => {
    let content = fs.readFileSync(filePath, 'utf8');
    const original = content;
    const fileName = filePath.replace(frontendSrc, '');
    
    // Check if file uses getBackendUrl
    if (!content.includes('getBackendUrl')) {
        return; // Skip files that don't use getBackendUrl
    }
    
    // Check if already imported
    if (content.includes("from '@/lib/config'")) {
        // Already has config import, make sure it includes getBackendUrl
        if (!content.includes('getBackendUrl')) {
            // Add getBackendUrl to existing import
            content = content.replace(
                /import\s*\{([^}]*)\}\s*from\s*['"]@\/lib\/config['"]/,
                (match, imports) => {
                    if (imports.includes('getBackendUrl')) return match;
                    return `import { getApiEndpoint, getBackendUrl, ${imports.trim()} } from '@/lib/config'`;
                }
            );
        }
    } else {
        // Add the import
        if (content.includes("'use client'")) {
            content = content.replace(
                /('use client';?\n\n)/,
                "$1import { getApiEndpoint, getBackendUrl } from '@/lib/config';\n"
            );
        } else {
            // Add after first import
            content = content.replace(
                /(import\s+.*?from\s+['"][^'"]+['"];?\n)/,
                "$1import { getApiEndpoint, getBackendUrl } from '@/lib/config';\n"
            );
        }
    }
    
    if (content !== original) {
        fs.writeFileSync(filePath, content, 'utf8');
        console.log(`✅ ${fileName}`);
        fixed++;
    }
});

console.log(`\n🎉 Fixed ${fixed} files that use getBackendUrl\n`);
