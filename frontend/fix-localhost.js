const fs = require('fs');
const path = require('path');

const frontendSrc = 'c:\\Users\\pawan\\Downloads\\idcard\\rfid\\rfid_stable\\frontend\\src';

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
    
    // Add import if not exists
    if (!content.includes("from '@/lib/config'")) {
        content = content.replace(
            /('use client';?\n\nimport)/,
            "$1 { getApiEndpoint, getBackendUrl } from '@/lib/config';\nimport"
        );
    }
    
    // Replace all localhost:5000 references
    content = content.replace(/http:\/\/localhost:5000/g, '${getBackendUrl()}');
    
    if (content !== original) {
        fs.writeFileSync(filePath, content, 'utf8');
        console.log(`✅ Fixed: ${file}`);
        fixed++;
    } else {
        console.log(`⏭️  Skip: ${file} (no changes)`);
    }
});

console.log(`\n🎉 Fixed ${fixed} files!`);
