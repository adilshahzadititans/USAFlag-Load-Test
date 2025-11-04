# PowerShell script to install k6 on Windows

Write-Host "Installing k6..." -ForegroundColor Green

# Check if Chocolatey is installed
if (Get-Command choco -ErrorAction SilentlyContinue) {
    Write-Host "Installing k6 using Chocolatey..." -ForegroundColor Yellow
    choco install k6 -y
}
# Check if Winget is available
elseif (Get-Command winget -ErrorAction SilentlyContinue) {
    Write-Host "Installing k6 using Winget..." -ForegroundColor Yellow
    winget install k6
}
# Check if Scoop is installed
elseif (Get-Command scoop -ErrorAction SilentlyContinue) {
    Write-Host "Installing k6 using Scoop..." -ForegroundColor Yellow
    scoop install k6
}
else {
    Write-Host "No package manager found. Please install k6 manually:" -ForegroundColor Red
    Write-Host "1. Download from: https://github.com/grafana/k6/releases" -ForegroundColor Yellow
    Write-Host "2. Or install one of: Chocolatey, Winget, or Scoop" -ForegroundColor Yellow
    exit 1
}

# Verify installation
Write-Host "`nVerifying installation..." -ForegroundColor Green
if (Get-Command k6 -ErrorAction SilentlyContinue) {
    $version = k6 version
    Write-Host "k6 installed successfully!" -ForegroundColor Green
    Write-Host $version -ForegroundColor Cyan
} else {
    Write-Host "k6 installation failed. Please install manually." -ForegroundColor Red
    exit 1
}

