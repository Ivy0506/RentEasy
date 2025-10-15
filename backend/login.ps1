$loginData = @{
    email = "client@example.com"
    motDePasse = "client123"
} | ConvertTo-Json

Write-Host "Logging in to get a new JWT token..."
try {
    $response = Invoke-RestMethod -Uri "http://localhost:3000/api/auth/login" -Method Post -Body $loginData -ContentType "application/json"
    Write-Host "Login successful!"
    Write-Host "Your new JWT token:" 
    Write-Host $response.access_token
    
    # Save token to a file for easy access
    $response.access_token | Out-File -FilePath "jwt-token.txt"
    Write-Host "Token saved to jwt-token.txt"
} catch {
    Write-Host "Login failed!"
    Write-Host "Status code: $($_.Exception.Response.StatusCode)"
    if ($_.ErrorDetails.Message) {
        Write-Host "Error message: $($_.ErrorDetails.Message)"
    }
} 