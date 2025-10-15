$headers = @{
    "Authorization" = "Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpZCI6IjgyMTViYjZkLTA1ZDAtNDBmYy05ZDFmLTRkMzQ2NDQyOTFlMCIsImVtYWlsIjoiZGVsaW9AZXhhbXBsZS5jb20iLCJyb2xlIjoiY2xpZW50IiwiaWF0IjoxNzQ2NDUzNjI5LCJleHAiOjE3NDY0NTcyMjl9.0FN6WNQEY-g8F321RA6PC_ZKRMp6JD9xbLWsOxXvfeQ";
    "Content-Type" = "application/json"
}

$body = @{
    cardNumber = "4242424242424242"
    expDate = "12/25"
    cvc = "123"
} | ConvertTo-Json

$result = Invoke-RestMethod -Uri "http://localhost:3000/api/payments/simulate-payment/2" -Method Post -Headers $headers -Body $body
$result | Format-List 