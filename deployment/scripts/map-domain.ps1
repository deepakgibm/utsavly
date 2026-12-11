param(
  [string]$EnvFile = "",
  [bool]$IncludeWww = $true,
  [switch]$DryRun = $false,
  [switch]$AutoApprove = $false,
  [switch]$UpdateCloudRunEnv = $false
)

$ErrorActionPreference = "Stop"

$ScriptDir = Split-Path -Parent $MyInvocation.MyCommand.Path
$RepoRoot = (Resolve-Path (Join-Path $ScriptDir "..\..")).Path
Push-Location $RepoRoot

function Load-DeployEnv([string]$Path) {
  $map = @{}
  Get-Content $Path | ForEach-Object {
    $line = $_.Trim()
    if ($line -and -not $line.StartsWith("#") -and $line.Contains("=")) {
      $idx = $line.IndexOf("=")
      $k = $line.Substring(0, $idx).Trim()
      $v = $line.Substring($idx + 1).Trim().Trim('"').Trim("'")
      $map[$k] = $v
    }
  }
  return $map
}

try {
  $resolvedEnv = if ($EnvFile) { $EnvFile } else { Join-Path $RepoRoot "deployment\.env.deploy" }
  & (Join-Path $ScriptDir "validate-config.ps1") -EnvFile $resolvedEnv
  if ($LASTEXITCODE -ne 0) { exit 1 }
  $cfg = Load-DeployEnv $resolvedEnv

  $ProjectId = $cfg["GCP_PROJECT_ID"]
  $Region = $cfg["GCP_REGION"]
  $FrontendService = $cfg["FRONTEND_SERVICE"]
  $BackendService = $cfg["BACKEND_SERVICE"]
  $RawDomain = $cfg["CUSTOM_DOMAIN"]

  $bareDomain = ($RawDomain -replace '^https?://', '' -replace '/.*$', '').Trim().TrimEnd('.').ToLowerInvariant()
  if ([string]::IsNullOrWhiteSpace($bareDomain)) {
    throw "CUSTOM_DOMAIN is empty in $resolvedEnv. Set CUSTOM_DOMAIN=hamarautsav.com first."
  }

  $apexDomain = if ($bareDomain.StartsWith("www.")) { $bareDomain.Substring(4) } else { $bareDomain }
  $domains = @($apexDomain)
  if ($IncludeWww) {
    $domains += "www.$apexDomain"
  }

  $activeAccount = (gcloud auth list --filter="status:ACTIVE" --format="value(account)" 2>$null | Select-Object -First 1)
  if ([string]::IsNullOrWhiteSpace($activeAccount)) {
    throw "No active gcloud account found. Run 'gcloud auth login' first."
  }

  $token = (gcloud auth print-access-token 2>$null).Trim()
  if ([string]::IsNullOrWhiteSpace($token)) {
    throw "Failed to obtain gcloud access token."
  }
  $headers = @{
    Authorization  = "Bearer $token"
    "Content-Type" = "application/json"
  }

  Write-Host "`n=== Utsavly Cloud Run Domain Mapping ($ProjectId / $Region) ===" -ForegroundColor Cyan
  Write-Host "  Account          : $activeAccount"
  Write-Host "  Frontend Service : $FrontendService"
  Write-Host "  Target Domains   : $($domains -join ', ')"

  $verified = (gcloud domains list-user-verified --project=$ProjectId --format="value(id)" 2>$null) -split "`r?`n" | Where-Object { $_ }
  if ($verified -notcontains $apexDomain) {
    Write-Warning "Domain '$apexDomain' is not listed in 'gcloud domains list-user-verified --project=$ProjectId'. Mapping may fail until verified."
  } else {
    Write-Host "  Verified Domain  : $apexDomain (confirmed)" -ForegroundColor Green
  }

  $baseApi = "https://${Region}-run.googleapis.com/apis/domains.cloudrun.com/v1/namespaces/${ProjectId}/domainmappings"
  $existingList = Invoke-RestMethod -Uri $baseApi -Headers $headers -Method Get
  $existingNames = @()
  if ($existingList.items) {
    $existingNames = @($existingList.items | ForEach-Object { $_.metadata.name })
  }

  $missingDomains = @($domains | Where-Object { $existingNames -notcontains $_ })
  if ($missingDomains.Count -gt 0 -and -not $DryRun -and -not $AutoApprove) {
    $ans = Read-Host "Type MAP to create Cloud Run domain mappings for [$($missingDomains -join ', ')] -> $FrontendService"
    if ($ans -ne "MAP") {
      Write-Host "Cancelled before modifying Cloud Run domain mappings." -ForegroundColor Yellow
      exit 0
    }
  }

  foreach ($domain in $domains) {
    if ($existingNames -contains $domain) {
      Write-Host "`n[EXISTS] Domain mapping already present for '$domain'" -ForegroundColor Green
      continue
    }

    $body = @{
      apiVersion = "domains.cloudrun.com/v1"
      kind       = "DomainMapping"
      metadata   = @{
        name      = $domain
        namespace = $ProjectId
      }
      spec       = @{
        routeName       = $FrontendService
        certificateMode = "AUTOMATIC"
      }
    } | ConvertTo-Json -Depth 6

    if ($DryRun) {
      $null = gcloud run services describe $FrontendService --project=$ProjectId --region=$Region --format="value(status.url)" 2>$null
      if ($LASTEXITCODE -ne 0) {
        throw "Target Cloud Run service '$FrontendService' not found in $ProjectId ($Region)."
      }
      Write-Host "[DRY-RUN OK] Ready to map '$domain' -> '$FrontendService' (certificateMode: AUTOMATIC)" -ForegroundColor Green
    } else {
      Write-Host "`n[CREATING] Mapping '$domain' -> '$FrontendService'..." -ForegroundColor Cyan
      try {
        $null = Invoke-RestMethod -Uri $baseApi -Headers $headers -Method Post -Body $body
        Write-Host "[CREATED] Mapping submitted for '$domain'" -ForegroundColor Green
      } catch {
        $errBody = ""
        if ($_.Exception.Response) {
          $sr = New-Object System.IO.StreamReader($_.Exception.Response.GetResponseStream())
          $errBody = $sr.ReadToEnd()
        }
        if ($errBody -match "not allowed in $Region|UNIMPLEMENTED") {
          throw "Cloud Run native Domain Mappings are not supported in region '$Region' ($errBody). Use Firebase Hosting rewrite to '$FrontendService', an External HTTPS Load Balancer (Serverless NEG), or deploy '$FrontendService' to a supported region such as 'asia-southeast1'."
        }
        throw "Failed creating domain mapping for '$domain': $($_.Exception.Message) $errBody"
      }
    }
  }

  if (-not $DryRun) {
    Start-Sleep -Seconds 3
    foreach ($domain in $domains) {
      $detail = Invoke-RestMethod -Uri "${baseApi}/${domain}" -Headers $headers -Method Get
      Write-Host "`n--- Mapping Status: $domain ---" -ForegroundColor Cyan
      if ($detail.status.conditions) {
        $detail.status.conditions | Select-Object type, status, reason, message | Format-Table -AutoSize
      }
      if ($detail.status.resourceRecords) {
        Write-Host "Required DNS Records for ${domain}:" -ForegroundColor Yellow
        $detail.status.resourceRecords | Select-Object type, name, rrdata | Format-Table -AutoSize
      } else {
        Write-Host "No resourceRecords returned yet; re-run this script in 30 seconds to inspect DNS records." -ForegroundColor Yellow
      }
    }
  }

  if ($UpdateCloudRunEnv -and -not $DryRun) {
    $canonicalUrl = "https://$apexDomain"
    $corsOrigins = if ($IncludeWww) { "https://$apexDomain,https://www.$apexDomain" } else { "https://$apexDomain" }
    Write-Host "`nUpdating Cloud Run service environment variables for $canonicalUrl..." -ForegroundColor Cyan
    gcloud run services update $BackendService `
      --project=$ProjectId `
      --region=$Region `
      --update-env-vars="^@^APP_URL=$canonicalUrl@PUBLIC_APP_URL=$canonicalUrl@CORS_ORIGINS=$corsOrigins" | Out-Null
    gcloud run services update $FrontendService `
      --project=$ProjectId `
      --region=$Region `
      --update-env-vars="^@^APP_URL=$canonicalUrl@NEXT_PUBLIC_APP_URL=$canonicalUrl" | Out-Null
    Write-Host "[OK] Updated $BackendService and $FrontendService env vars for $canonicalUrl" -ForegroundColor Green
  }
} finally {
  Pop-Location
}
