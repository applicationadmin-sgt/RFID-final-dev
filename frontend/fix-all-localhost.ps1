# COMPREHENSIVE FIX: Replace ALL localhost:5000 references in entire frontend

$frontendDir = "c:\Users\pawan\Downloads\idcard\rfid\rfid_stable\frontend\src"

# Files that need fixing
$filesToFix = @(
    "components/dashboard/UserManagement.tsx",
    "components/dashboard/StudentManagement.tsx",
    "components/dashboard/StudentEntry.tsx",
    "components/dashboard/StaffManagement.tsx",
    "components/dashboard/StaffEntry.tsx",
    "components/dashboard/FacultyManagement.tsx",
    "components/dashboard/FacultyEntry.tsx",
    "components/dashboard/HierarchyManagement.tsx",
    "components/dashboard/CardPrinting.tsx",
    "components/dashboard/FacultyCardPrinting.tsx",
    "components/dashboard/StaffCardPrinting.tsx",
    "components/dashboard/MyCard.tsx",
    "components/dashboard/ApproveStaffData.tsx",
    "components/dashboard/ApproveStaffData.new.tsx",
    "components/layout/Sidebar.tsx"
)

$replacements = 0

foreach ($file in $filesToFix) {
    $fullPath = Join-Path $frontendDir $file
    
    if (Test-Path $fullPath) {
        Write-Host "Processing: $file" -ForegroundColor Cyan
        
        $content = Get-Content $fullPath -Raw
        $originalLength = $content.Length
        
        # Simple string replacements
        $content = $content -replace 'http://localhost:5000/', '${getBackendUrl()}/'
        
        if ($content.Length -ne $originalLength) {
            Set-Content $fullPath $content -NoNewline
            $replacements++
            Write-Host "  Done: $file" -ForegroundColor Green
        } else {
            Write-Host "  Skip: $file" -ForegroundColor Yellow
        }
    }
}

Write-Host "`nFixed $replacements files" -ForegroundColor Green
