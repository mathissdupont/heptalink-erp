# Test Personnel APIs
$baseUrl = "http://localhost:3000/api/personnel"
$headers = @{ "Content-Type" = "application/json" }

function Test-API {
    param([string]$name, [string]$method, [string]$url, [object]$body)
    
    try {
        $params = @{
            Uri = $url
            Method = $method
            Headers = $headers
            UseBasicParsing = $true
        }
        if ($body) {
            $params['Body'] = $body | ConvertTo-Json
        }
        
        $response = Invoke-WebRequest @params
        Write-Host "✓ $name - $($response.StatusCode)" -ForegroundColor Green
        return $response.Content | ConvertFrom-Json
    }
    catch {
        Write-Host "✗ $name - $($_.Exception.Response.StatusCode)" -ForegroundColor Red
        return $null
    }
}

# Test Employees
Write-Host "`n--- Testing Employees ---"
$emps = Test-API "GET /employees" "GET" "$baseUrl/employees"
if ($emps) { Write-Host "Found $($emps.count) employees" }

# Test Stats
Write-Host "`n--- Testing Stats ---"
$stats = Test-API "GET /stats" "GET" "$baseUrl/stats"

# Test Shift Presets
Write-Host "`n--- Testing Shift Presets ---"
$presets = Test-API "GET /shift-presets" "GET" "$baseUrl/shift-presets?activeOnly=true"
if ($presets) { Write-Host "Found $($presets.count) presets" }

# Test Leaves
Write-Host "`n--- Testing Leaves ---"
$leaves = Test-API "GET /leaves" "GET" "$baseUrl/leaves"
if ($leaves) { Write-Host "Found $($leaves.count) leaves" }

# Test Shifts
Write-Host "`n--- Testing Shifts ---"
$shifts = Test-API "GET /shifts" "GET" "$baseUrl/shifts"
if ($shifts) { Write-Host "Found $($shifts.count) shifts" }

Write-Host "`n✓ All API tests completed!" -ForegroundColor Green
