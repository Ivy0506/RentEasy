$token = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpZCI6IjgyMTViYjZkLTA1ZDAtNDBmYy05ZDFmLTRkMzQ2NDQyOTFlMCIsImVtYWlsIjoiZGVsaW9AZXhhbXBsZS5jb20iLCJyb2xlIjoiY2xpZW50IiwiaWF0IjoxNzQ2NDUzNjI5LCJleHAiOjE3NDY0NTcyMjl9.0FN6WNQEY-g8F321RA6PC_ZKRMp6JD9xbLWsOxXvfeQ"

# Create headers hashtable
$headers = @{
    "Authorization" = "Bearer $token"
}

Write-Host "Testing API authentication..."
try {
    $response = Invoke-RestMethod -Uri "http://localhost:3000/api/users/profile" -Method Get -Headers $headers
    Write-Host "Authentication successful!"
    Write-Host "User profile:" 
    $response | ConvertTo-Json
} catch {
    Write-Host "Authentication failed!"
    Write-Host "Status code: $($_.Exception.Response.StatusCode)"
    if ($_.ErrorDetails.Message) {
        Write-Host "Error message: $($_.ErrorDetails.Message)"
    }
} 