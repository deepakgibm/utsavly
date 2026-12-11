param(
  [string]$EnvFile = ""
)

$ErrorActionPreference = "Stop"

$ScriptDir = Split-Path -Parent $MyInvocation.MyCommand.Path
$RepoRoot = (Resolve-Path (Join-Path $ScriptDir "..\..")).Path
if ([string]::IsNullOrWhiteSpace($EnvFile)) {
  $EnvFile = Join-Path $RepoRoot "deployment\.env.deploy"
}

if (-not (Test-Path $EnvFile)) {
  Write-Error "Missing deployment config file: $EnvFile`nCopy deployment\.env.deploy.example to deployment\.env.deploy and fill your Google Cloud values."
  exit 1
}

$cfg = @{}
Get-Content $EnvFile | ForEach-Object {
  $line = $_.Trim()
  if ($line -and -not $line.StartsWith("#")) {
    $eqIdx = $line.IndexOf("=")
    if ($eqIdx -gt 0) {
      $k = $line.Substring(0, $eqIdx).Trim()
      $v = $line.Substring($eqIdx + 1).Trim().Trim('"').Trim("'")
      $cfg[$k] = $v
    }
  }
}

$requiredKeys = @(
  "GCP_PROJECT_ID",
  "GCP_REGION",
  "DEPLOY_ENV",
  "APP_NAME",
  "FRONTEND_SERVICE",
  "BACKEND_SERVICE",
  "ARTIFACT_REPOSITORY",
  "DB_INSTANCE",
  "DB_NAME",
  "DB_USER",
  "DB_TIER_PROFILE",
  "GCS_BUCKET_NAME",
  "RUNTIME_SERVICE_ACCOUNT",
  "MIN_INSTANCES",
  "MAX_INSTANCES",
  "FRONTEND_MEMORY",
  "BACKEND_MEMORY",
  "FRONTEND_CPU",
  "BACKEND_CPU"
)

$errors = @()
foreach ($key in $requiredKeys) {
  if (-not $cfg.ContainsKey($key) -or [string]::IsNullOrWhiteSpace($cfg[$key])) {
    $errors += "Missing required key: $key"
  } elseif ($cfg[$key] -match "YOUR_|REPLACE_|CHANGE_ME|EXAMPLE") {
    $errors += "Placeholder value still present for $key ($($cfg[$key]))"
  }
}

if ($cfg["GCP_PROJECT_ID"] -and ($cfg["GCP_PROJECT_ID"] -notmatch "^[a-z][a-z0-9-]{4,28}[a-z0-9]$")) {
  $errors += "Invalid GCP_PROJECT_ID format: '$($cfg['GCP_PROJECT_ID'])'"
}

if ($cfg["GCS_BUCKET_NAME"] -and ($cfg["GCS_BUCKET_NAME"] -notmatch "^[a-z0-9][a-z0-9._-]{1,61}[a-z0-9]$")) {
  $errors += "Invalid GCS_BUCKET_NAME format (must be 3-63 lowercase chars/digits/hyphens): '$($cfg['GCS_BUCKET_NAME'])'"
}

if ($cfg["DB_TIER_PROFILE"] -notin @("mvp", "production")) {
  $errors += "DB_TIER_PROFILE must be 'mvp' or 'production' (found '$($cfg['DB_TIER_PROFILE'])')"
}

if ([int]($cfg["MIN_INSTANCES"]) -lt 0 -or [int]($cfg["MAX_INSTANCES"]) -lt 1 -or [int]($cfg["MIN_INSTANCES"]) -gt [int]($cfg["MAX_INSTANCES"])) {
  $errors += "Invalid Cloud Run scaling range: MIN_INSTANCES=$($cfg['MIN_INSTANCES']), MAX_INSTANCES=$($cfg['MAX_INSTANCES'])"
}

foreach ($secretLike in @("DB_PASSWORD", "JWT_ACCESS_SECRET", "JWT_REFRESH_SECRET", "INVITE_TOKEN_PEPPER", "GOOGLE_APPLICATION_CREDENTIALS")) {
  if ($cfg.ContainsKey($secretLike) -and -not [string]::IsNullOrWhiteSpace($cfg[$secretLike])) {
    $errors += "Security violation: '$secretLike' must NOT be stored in .env.deploy; use Google Secret Manager / ADC."
  }
}

if ($errors.Count -gt 0) {
  Write-Host "`n[FAIL] deployment/.env.deploy validation failed:" -ForegroundColor Red
  $errors | ForEach-Object { Write-Host "  - $_" -ForegroundColor Red }
  exit 1
}

Write-Host "[OK] deployment/.env.deploy validated cleanly:" -ForegroundColor Green
Write-Host "  Project     : $($cfg['GCP_PROJECT_ID'])"
Write-Host "  Region      : $($cfg['GCP_REGION'])"
Write-Host "  Services    : $($cfg['FRONTEND_SERVICE']), $($cfg['BACKEND_SERVICE'])"
Write-Host "  Cloud SQL   : $($cfg['DB_INSTANCE']) (profile: $($cfg['DB_TIER_PROFILE']))"
Write-Host "  GCS Bucket  : gs://$($cfg['GCS_BUCKET_NAME'])"
exit 0
