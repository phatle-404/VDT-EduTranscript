$PSScriptRoot = Split-Path -Parent -Path $MyInvocation.MyCommand.Definition
Set-Location $PSScriptRoot

Write-Host "==================================================" -ForegroundColor Cyan
Write-Host " Starting JMeter Performance Test CLI Mode" -ForegroundColor Cyan
Write-Host "==================================================" -ForegroundColor Cyan

# Check if jmeter command exists
$jmeterCheck = Get-Command jmeter -ErrorAction SilentlyContinue
if ($null -eq $jmeterCheck) {
    Write-Error "jmeter command not found. Please make sure JMeter is installed and added to PATH."
    exit 1
}

# Clean old results
if (Test-Path results.jtl) { Remove-Item results.jtl -Force }
if (Test-Path dashboard-report) { Remove-Item dashboard-report -Recurse -Force }

# Execute load test
& jmeter -n -t edutranscript_test_plan.jmx -l results.jtl -e -o dashboard-report

Write-Host "==================================================" -ForegroundColor Green
Write-Host " Test completed! Results dashboard: jmeter/dashboard-report/index.html" -ForegroundColor Green
Write-Host "==================================================" -ForegroundColor Green
