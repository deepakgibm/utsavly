param(
  [string]$EnvFile = ""
)

$ErrorActionPreference = "Stop"

$ScriptDir = Split-Path -Parent $MyInvocation.MyCommand.Path
$RepoRoot = (Resolve-Path (Join-Path $ScriptDir "..\..")).Path
& (Join-Path $ScriptDir "validate-config.ps1") -EnvFile $EnvFile
if ($LASTEXITCODE -ne 0) { exit 1 }

$resolvedEnv = if ($EnvFile) { $EnvFile } else { Join-Path $RepoRoot "deployment\.env.deploy" }
$cfg = @{}
Get-Content $resolvedEnv | ForEach-Object {
  $line = $_.Trim()
  if ($line -and -not $line.StartsWith("#") -and $line.Contains("=")) {
    $idx = $line.IndexOf("=")
    $cfg[$line.Substring(0, $idx).Trim()] = $line.Substring($idx + 1).Trim().Trim('"').Trim("'")
  }
}

$ProjectId = $cfg["GCP_PROJECT_ID"]
$Region = $cfg["GCP_REGION"]
$FrontendService = $cfg["FRONTEND_SERVICE"]
$BackendService = $cfg["BACKEND_SERVICE"]
$DbInstance = $cfg["DB_INSTANCE"]
$BucketName = $cfg["GCS_BUCKET_NAME"]

Write-Host "`n=== Utsavly Google Cloud Status ($ProjectId / $Region) ===" -ForegroundColor Cyan

Write-Host "`n[Cloud Run Services]"
gcloud run services list --project=$ProjectId --region=$Region --filter="metadata.name=($FrontendService OR $BackendService)"

$webUrl = gcloud run services describe $FrontendService --project=$ProjectId --region=$Region --format="value(status.url)" 2>$null
$apiUrl = gcloud run services describe $BackendService --project=$ProjectId --region=$Region --format="value(status.url)" 2>$null

if ($webUrl) {
  Write-Host "`nFrontend URL : $webUrl" -ForegroundColor Green
  try {
    $wh = Invoke-RestMethod -Uri "$webUrl/api/health" -Method Get
    Write-Host "  /api/health    : $($wh | ConvertTo-Json -Compress)" -ForegroundColor Green
  } catch {
    Write-Host "  /api/health    : FAILED ($($_.Exception.Message))" -ForegroundColor Red
  }
  try {
    $ah = Invoke-RestMethod -Uri "$webUrl/api/v1/health" -Method Get
    Write-Host "  /api/v1/health : $($ah | ConvertTo-Json -Compress)" -ForegroundColor Green
  } catch {
    Write-Host "  /api/v1/health : FAILED ($($_.Exception.Message))" -ForegroundColor Red
  }
}

if ($apiUrl) {
  Write-Host "Backend URL  : $apiUrl" -ForegroundColor Cyan
}

Write-Host "`n[Cloud SQL Instance]"
gcloud sql instances describe $DbInstance --project=$ProjectId --format="table(name,region,settings.tier,state,settings.availabilityType)" 2>$null

Write-Host "`n[Cloud Storage Bucket]"
gcloud storage buckets describe "gs://$BucketName" --project=$ProjectId --format="table(name,location,iamConfiguration.publicAccessPrevention)" 2>$null
