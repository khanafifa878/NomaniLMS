# Starts the student app with this PC's current Wi-Fi address as the API address.
$ip = (Get-NetIPAddress -AddressFamily IPv4 |
  Where-Object { $_.PrefixOrigin -eq "Dhcp" -and $_.IPAddress -notlike "169.*" -and $_.InterfaceAlias -match "Wi-Fi|Ethernet" } |
  Select-Object -First 1).IPAddress

if (-not $ip) { throw "Could not find this PC's network address. Check that you are connected to Wi-Fi." }

Set-Content .env.local "EXPO_PUBLIC_API_URL=http://${ip}:4000/api/v1"
Write-Host "API address set to http://${ip}:4000/api/v1" -ForegroundColor Green
pnpm start --clear
