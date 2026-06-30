# Leaderboard Setup Script
# Run this from the backend directory

Write-Host "================================" -ForegroundColor Cyan
Write-Host "  Leaderboard System Setup" -ForegroundColor Cyan
Write-Host "================================" -ForegroundColor Cyan
Write-Host ""

# Step 1: Run migration
Write-Host "[1/3] Running database migration..." -ForegroundColor Yellow
$migrationFile = ".\prisma\migrations\add_workflow_tracking\migration.sql"

if (Test-Path $migrationFile) {
    Write-Host "Migration file found. Please run manually:" -ForegroundColor Green
    Write-Host "psql -U your_username -d your_database -f $migrationFile" -ForegroundColor White
    Write-Host ""
    Write-Host "OR use Prisma:" -ForegroundColor Green
    Write-Host "Copy the SQL content and run: npx prisma db execute --file $migrationFile" -ForegroundColor White
} else {
    Write-Host "Migration file not found!" -ForegroundColor Red
    exit 1
}

Write-Host ""
Read-Host "Press Enter after running the migration above"

# Step 2: Generate Prisma Client
Write-Host ""
Write-Host "[2/3] Generating Prisma Client..." -ForegroundColor Yellow
npx prisma generate

if ($LASTEXITCODE -eq 0) {
    Write-Host "✓ Prisma client generated successfully!" -ForegroundColor Green
} else {
    Write-Host "✗ Prisma generation failed!" -ForegroundColor Red
    exit 1
}

# Step 3: Verify
Write-Host ""
Write-Host "[3/3] Verifying schema..." -ForegroundColor Yellow
npx prisma validate

if ($LASTEXITCODE -eq 0) {
    Write-Host "✓ Schema is valid!" -ForegroundColor Green
} else {
    Write-Host "✗ Schema validation failed!" -ForegroundColor Red
    exit 1
}

# Summary
Write-Host ""
Write-Host "================================" -ForegroundColor Cyan
Write-Host "  Setup Complete!" -ForegroundColor Green
Write-Host "================================" -ForegroundColor Cyan
Write-Host ""
Write-Host "Next steps:" -ForegroundColor Yellow
Write-Host "1. Restart your backend server: npm run dev" -ForegroundColor White
Write-Host "2. Go to Analytics page in your app" -ForegroundColor White
Write-Host "3. Click the 'Leaderboard' button" -ForegroundColor White
Write-Host ""
Write-Host "The leaderboard will show data as staff perform actions:" -ForegroundColor Cyan
Write-Host "  • Data Entry    - When creating students/staff" -ForegroundColor White
Write-Host "  • Data Approval - When approving records" -ForegroundColor White
Write-Host "  • Photo Capture - When capturing photos" -ForegroundColor White
Write-Host "  • Card Print    - When printing cards" -ForegroundColor White
Write-Host "  • Card Issue    - When issuing cards" -ForegroundColor White
Write-Host ""
