param(
  [switch]$RetainData = $true,
  [switch]$DeletePersistentData = $false,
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
$MigrationJob = if ($cfg["MIGRATION_JOB"]) { $cfg["MIGRATION_JOB"] } else { "utsavly-migrate" }
$RepoName = $cfg["ARTIFACT_REPOSITORY"]
$DbInstance = $cfg["DB_INSTANCE"]
$BucketName = $cfg["GCS_BUCKET_NAME"]
$SaName = $cfg["RUNTIME_SERVICE_ACCOUNT"]

$willDeleteData = $DeletePersistentData.IsPresent

Write-Host "`n================================================================" -ForegroundColor Red
Write-Host "  DANGER: UTSAVLY GOOGLE CLOUD RESOURCE TEARDOWN" -ForegroundColor Red
Write-Host "================================================================" -ForegroundColor Red
Write-Host "Project : $ProjectId ($Region)"
Write-Host "`nResources scheduled for deletion:"
Write-Host "  - Cloud Run Service  : $FrontendService"
Write-Host "  - Cloud Run Service  : $BackendService"
Write-Host "  - Cloud Run Job      : $MigrationJob"
Write-Host "  - Artifact Registry  : $RepoName ($Region)"

if ($willDeleteData) {
  Write-Host "`n[WARNING] -DeletePersistentData WAS SPECIFIED!" -ForegroundColor Red
  Write-Host "  - Cloud SQL Instance : $DbInstance  (PERMANENTLY DESTROYS ALL USERS, EVENTS, RSVPS)" -ForegroundColor Red
  Write-Host "  - Cloud Storage      : gs://$BucketName (PERMANENTLY DESTROYS ALL UPLOADED PHOTOS)" -ForegroundColor Red
  Write-Host "  - Secret Manager     : utsavly-db-password, utsavly-jwt-access, utsavly-jwt-refresh, utsavly-invite-pepper, utsavly-csrf-secret" -ForegroundColor Yellow
  Write-Host "  - Service Account    : $SaName@$ProjectId.iam.gserviceaccount.com" -ForegroundColor Yellow
} else {
  Write-Host "`nSafe Retention Mode (Default):" -ForegroundColor Green
  Write-Host "  - Cloud SQL Instance ($DbInstance) will be RETAINED."
  Write-Host "  - Cloud Storage Bucket (gs://$BucketName) will be RETAINED."
  Write-Host "  - Secret Manager secrets & Runtime Service Account will be RETAINED."
  Write-Host "  (Pass -DeletePersistentData only if you intend to permanently erase all customer data.)"
}

$typedProject = Read-Host "`nType the exact GCP Project ID '$ProjectId' to confirm teardown"
if ($typedProject -ne $ProjectId) {
  Write-Host "Aborted: Project ID did not match." -ForegroundColor Yellow
  exit 1
}

if ($willDeleteData) {
  $typedConfirm = Read-Host "Type 'PERMANENTLY DELETE DATA' to confirm Cloud SQL & GCS deletion"
  if ($typedConfirm -ne "PERMANENTLY DELETE DATA") {
    Write-Host "Aborted data deletion." -ForegroundColor Yellow
    exit 1
  }
}

Write-Host "`nDeleting Cloud Run services and job..."
gcloud run services delete $FrontendService --project=$ProjectId --region=$Region --quiet 2>$null
gcloud run services delete $BackendService --project=$ProjectId --region=$Region --quiet 2>$null
gcloud run jobs delete $MigrationJob --project=$ProjectId --region=$Region --quiet 2>$null
gcloud artifacts repositories delete $RepoName --project=$ProjectId --location=$Region --quiet 2>$null

if ($willDeleteData) {
  Write-Host "Deleting Cloud Storage bucket and Cloud SQL instance..."
  gcloud storage rm -r "gs://$BucketName" --project=$ProjectId 2>$null
  gcloud sql instances delete $DbInstance --project=$ProjectId --quiet 2>$null
  foreach ($sec in @("utsavly-db-password", "utsavly-jwt-access", "utsavly-jwt-refresh", "utsavly-invite-pepper", "utsavly-csrf-secret", "utsavly-database-url")) {
    gcloud secrets delete $sec --project=$ProjectId --quiet 2>$null
  }
  gcloud iam service-accounts delete "$SaName@$ProjectId.iam.gserviceaccount.com" --project=$ProjectId --quiet 2>$null
}

Write-Host "`nTeardown complete." -ForegroundColor Green
