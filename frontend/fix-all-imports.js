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
    
    // Fix incomplete imports - make sure BOTH functions are imported
    if (content.includes("from '@/lib/config'")) {
        // Replace any existing config import with complete one
        content = content.replace(
            /import\s*\{[^}]*\}\s*from\s*['"]@\/lib\/config['"]/g,
            "import { getApiEndpoint, getBackendUrl } from '@/lib/config'"
        );
    } else {
        // Add the import if it doesn't exist
        content = content.replace(
            /('use client';?\n\n)/,
            "$1import { getApiEndpoint, getBackendUrl } from '@/lib/config';\n"
        );
    }
    
    if (content !== original) {
        fs.writeFileSync(filePath, content, 'utf8');
        console.log(`✅ Fixed: ${file}`);
        fixed++;
    } else {
        console.log(`⏭️  Skip: ${file} (no changes)`);
    }
});

console.log(`\n🎉 Fixed ${fixed} files!`);
