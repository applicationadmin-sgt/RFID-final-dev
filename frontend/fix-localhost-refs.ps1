# PowerShell script to replace all localhost:5000 references with config utility

$filePath = "c:\Users\pawan\Downloads\idcard\rfid\rfid_stable\frontend\src\components\dashboard\UserManagement.tsx"

$content = Get-Content $filePath -Raw

# Replace all API endpoint URLs
$content = $content -replace "fetch\('http://localhost:5000/api/", "fetch(getApiEndpoint('/"
$content = $content -replace 'fetch\("http://localhost:5000/api/', 'fetch(getApiEndpoint("/'
$content = $content -replace "fetch\(`http://localhost:5000/api/", "fetch(getApiEndpoint(`/"

# Replace all base URL references
$content = $content -replace "'http://localhost:5000/api/", "getApiEndpoint('/"
$content = $content -replace '"http://localhost:5000/api/', 'getApiEndpoint("/'
$content = $content -replace "`http://localhost:5000/api/", "getApiEndpoint(`/"

# Save the file
Set-Content $filePath $content -NoNewline

Write-Host "✅ Fixed UserManagement.tsx" -ForegroundColor Green
Write-Host "All localhost:5000 references replaced with getApiEndpoint()" -ForegroundColor Cyan
