# Wuhan GeoHub Verification Script
# Run: powershell -ExecutionPolicy Bypass -File scripts/verify.ps1

$ErrorActionPreference = "Continue"
$BASE_URL = "http://localhost:8081"
$GEO_URL = "http://localhost:8080/geoserver"
$PASS = 0
$FAIL = 0

function Test-Endpoint {
    param($Name, $Url, $Method = "GET", $Body = $null, $Port = 8081)
    try {
        $uri = if ($Port -eq 8080) { "$GEO_URL$Url" } else { "$BASE_URL$Url" }
        $params = @{ Uri = $uri; Method = $Method; TimeoutSec = 10 }
        if ($Body) { $params.Body = $Body; $params.ContentType = "application/json" }
        $response = Invoke-WebRequest @params
        if ($response.StatusCode -eq 200) {
            Write-Host "[PASS] $Name" -ForegroundColor Green
            $global:PASS++
        } else {
            Write-Host "[FAIL] $Name (HTTP $($response.StatusCode))" -ForegroundColor Red
            $global:FAIL++
        }
    } catch {
        Write-Host "[FAIL] $Name : $_" -ForegroundColor Red
        $global:FAIL++
    }
}

Write-Host "=== Wuhan GeoHub Verification ===" -ForegroundColor Cyan

Test-Endpoint "Backend Health" "/api/health"
Test-Endpoint "Districts" "/api/districts"
Test-Endpoint "Districts GeoJSON" "/api/districts/geojson"
Test-Endpoint "Category Stats" "/api/statistics/categories"
Test-Endpoint "District Stats" "/api/statistics/districts"
Test-Endpoint "Density Stats" "/api/statistics/density"
Test-Endpoint "POI Query" "/api/pois?bbox=114.2,30.4,114.5,30.7&page=1&size=3"
Test-Endpoint "CSV Export" "/api/export/pois.csv?bbox=114.2,30.4,114.5,30.7"
Test-Endpoint "GeoServer WMS" "/wuhan/wms?service=WMS&version=1.3.0&request=GetCapabilities" -Port 8080
Test-Endpoint "Buffer (3km)" "/api/spatial/buffer" -Method "POST" -Body '{"centerLon":114.3643,"centerLat":30.5377,"radiusMeters":3000}'

Write-Host ""
Write-Host "Results: $PASS passed, $FAIL failed" -ForegroundColor $(if ($FAIL -eq 0) { "Green" } else { "Red" })
if ($FAIL -gt 0) { exit 1 }
