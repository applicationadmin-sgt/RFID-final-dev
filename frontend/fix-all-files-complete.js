const fs = require('fs');
const path = require('path');

const frontendSrc = 'c:\\Users\\pawan\\Downloads\\idcard\\rfid\\rfid_stable\\frontend\\src';

// Add ALL possible files that might need fixing
const filesToFix = [
    'components/dashboard/UserManagement.tsx',
    'components/dashboard/StudentManagement.tsx',
    'components/dashboard/StudentEntry.tsx',
    'components/dashboard/StaffManagement.tsx',
    'components/dashboard/StaffEntry.tsx',
    'components/dashboard/FacultyManagement.tsx',
    'components/dashboard/FacultyEntry.tsx',
    'components/dashboard/HierarchyManagement.tsx',
    'components/dashboard/CardPrinting.tsx',
    'components/dashboard/FacultyCardPrinting.tsx',
    'components/dashboard/StaffCardPrinting.tsx',
    'components/dashboard/MyCard.tsx',
    'components/dashboard/ApproveStaffData.tsx',
    'components/dashboard/ApproveStaffData.new.tsx',
    'components/dashboard/AnalyticsDashboard.tsx',
    'components/dashboard/ApproveStudentData.tsx',
    'components/dashboard/ApproveFacultyData.tsx',
    'components/layout/Sidebar.tsx'
];

let fixed = 0;

filesToFix.forEach(file => {
    const filePath = path.join(frontendSrc, file);
    
    if (!fs.existsSync(filePath)) {
        console.log(`⚠️  Skip: ${file} (not found)`);
        return;
    }
    
    let content = fs.readFileSync(filePath, 'utf8');
    const original = content;
    
    // Fix 1: Ensure BOTH functions are imported
    if (content.includes("from '@/lib/config'")) {
        // Replace any existing config import with complete one
        content = content.replace(
            /import\s*\{[^}]*\}\s*from\s*['"]@\/lib\/config['"]/g,
            "import { getApiEndpoint, getBackendUrl } from '@/lib/config'"
        );
    } else {
        // Add the import if it doesn't exist at the top after 'use client'
        if (content.includes("'use client'")) {
            content = content.replace(
                /('use client';?\n\n)/,
                "$1import { getApiEndpoint, getBackendUrl } from '@/lib/config';\n"
            );
        } else {
            // If no 'use client', add after first import
            content = content.replace(
                /(import.*from.*['"]\n)/,
                "$1import { getApiEndpoint, getBackendUrl } from '@/lib/config';\n"
            );
        }
    }
    
    // Fix 2: Replace any remaining hardcoded localhost:5000 URLs
    const beforeReplace = content;
    content = content.replace(/http:\/\/localhost:5000\/api\//g, '${getBackendUrl()}/api/');
    content = content.replace(/http:\/\/localhost:5000\//g, '${getBackendUrl()}/');
    content = content.replace(/'http:\/\/localhost:5000'/g, 'getBackendUrl()');
    content = content.replace(/"http:\/\/localhost:5000"/g, 'getBackendUrl()');
    
    if (content !== original) {
        fs.writeFileSync(filePath, content, 'utf8');
        console.log(`✅ Fixed: ${file}`);
        fixed++;
    } else {
        console.log(`⏭️  Skip: ${file} (no changes)`);
    }
});

console.log(`\n🎉 Fixed ${fixed} files!`);
console.log('\nNow restart the frontend server to apply changes.');
