# Exchanges a Zoho "Self Client" grant code for a long-lived refresh token.
# Run on your own computer (PowerShell):   .\scripts\zoho-refresh-token.ps1
#
# Before running:
#   1. Open https://api-console.zoho.in  →  Self Client  →  "Generate Code" tab
#   2. Scope:  ZohoCRM.modules.leads.ALL      Time duration: 10 minutes
#      Description: website leads  →  Create  →  copy the code
#   3. Run this script within 10 minutes and paste the values when asked.
#
# Nothing is saved to disk. Put the printed refresh token into Vercel as
# ZOHO_REFRESH_TOKEN (with ZOHO_CLIENT_ID / ZOHO_CLIENT_SECRET) and redeploy.

$ErrorActionPreference = 'Stop'

$accounts = Read-Host 'Zoho accounts URL [press Enter for https://accounts.zoho.in]'
if ([string]::IsNullOrWhiteSpace($accounts)) { $accounts = 'https://accounts.zoho.in' }

$clientId = (Read-Host 'Client ID').Trim()
$secure   = Read-Host 'Client Secret' -AsSecureString
$secret   = [Runtime.InteropServices.Marshal]::PtrToStringAuto([Runtime.InteropServices.Marshal]::SecureStringToBSTR($secure))
$code     = (Read-Host 'Grant code (from Self Client)').Trim()

$body = @{
  grant_type    = 'authorization_code'
  client_id     = $clientId
  client_secret = $secret
  code          = $code
}

try {
  $res = Invoke-RestMethod -Method Post -Uri "$accounts/oauth/v2/token" -Body $body -ContentType 'application/x-www-form-urlencoded'
} catch {
  Write-Host "Request failed: $($_.Exception.Message)" -ForegroundColor Red
  exit 1
}

if ($res.refresh_token) {
  Write-Host ''
  Write-Host 'Success. Add these in Vercel → Settings → Environment Variables:' -ForegroundColor Green
  Write-Host "  ZOHO_REFRESH_TOKEN = $($res.refresh_token)"
  Write-Host "  ZOHO_ACCOUNTS_URL  = $accounts"
  if ($res.api_domain) { Write-Host "  ZOHO_API_DOMAIN    = $($res.api_domain)" }
  Write-Host '  (plus ZOHO_CLIENT_ID and ZOHO_CLIENT_SECRET)'
} else {
  Write-Host "Zoho did not return a refresh token: $($res | ConvertTo-Json -Compress)" -ForegroundColor Yellow
  Write-Host 'Common causes: code expired (10 min) or already used, wrong data centre (.in/.com), wrong client ID/secret.'
  exit 1
}
