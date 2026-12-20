param(
  [string]$EnvFile = "",
  [switch]$AutoApprove = $false,
  [switch]$SkipSmokeTests = $false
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

function New-RandomHex([int]$Bytes = 32) {
  $buf = New-Object byte[] $Bytes
  [System.Security.Cryptography.RandomNumberGenerator]::Create().GetBytes($buf)
  return -join ($buf | ForEach-Object { $_.ToString("x2") })
}

function Invoke-NativeQuiet([scriptblock]$Action) {
  $prevPref = $ErrorActionPreference
  $ErrorActionPreference = "Continue"
  try {
    & $Action 2>&1 | Out-Null
  } finally {
    $ErrorActionPreference = $prevPref
  }
}

function Invoke-NativeValue([scriptblock]$Action) {
  $prevPref = $ErrorActionPreference
  $ErrorActionPreference = "Continue"
  try {
    & $Action 2>$null
  } finally {
    $ErrorActionPreference = $prevPref
  }
}

function Ensure-SecretValue([string]$ProjectId, [string]$SecretName, [string]$PlainValue, [string]$SaEmail) {
  $exists = $false
  Invoke-NativeQuiet { gcloud secrets describe $SecretName --project=$ProjectId }
  if ($LASTEXITCODE -eq 0) { $exists = $true }

  if (-not $exists) {
    Invoke-NativeQuiet { gcloud secrets create $SecretName --project=$ProjectId --replication-policy="automatic" }
    if ($LASTEXITCODE -ne 0) { throw "Failed creating secret $SecretName" }
  }

  $hasVersion = Invoke-NativeValue { gcloud secrets versions list $SecretName --project=$ProjectId --filter="state=ENABLED" --format="value(name)" }
  if ([string]::IsNullOrWhiteSpace($hasVersion) -or -not [string]::IsNullOrWhiteSpace($PlainValue)) {
    $secretToStore = if ([string]::IsNullOrWhiteSpace($PlainValue)) { New-RandomHex 32 } else { $PlainValue }
    $tmp = [System.IO.Path]::GetTempFileName()
    try {
      [System.IO.File]::WriteAllText($tmp, $secretToStore, (New-Object System.Text.UTF8Encoding($false)))
      Invoke-NativeQuiet { gcloud secrets versions add $SecretName --project=$ProjectId --data-file="$tmp" }
      if ($LASTEXITCODE -ne 0) { throw "Failed adding secret version for $SecretName" }
    } finally {
      Remove-Item -Force -ErrorAction SilentlyContinue $tmp
    }
  }

  Invoke-NativeQuiet {
    gcloud secrets add-iam-policy-binding $SecretName `
      --project=$ProjectId `
      --member="serviceAccount:$SaEmail" `
      --role="roles/secretmanager.secretAccessor"
  }
  if ($LASTEXITCODE -ne 0) { throw "Failed granting secret accessor IAM for $SecretName" }
}

try {
  Write-Host "=== Utsavly One-Click Google Cloud Deployment (Stage 2) ===" -ForegroundColor Cyan

  # 1-3. Load & validate deployment/.env.deploy
  $resolvedEnv = if ($EnvFile) { $EnvFile } else { Join-Path $RepoRoot "deployment\.env.deploy" }
  & (Join-Path $ScriptDir "validate-config.ps1") -EnvFile $resolvedEnv
  if ($LASTEXITCODE -ne 0) { exit 1 }
  $cfg = Load-DeployEnv $resolvedEnv

  $ProjectId = $cfg["GCP_PROJECT_ID"]
  $Region = $cfg["GCP_REGION"]
  $DeployEnv = $cfg["DEPLOY_ENV"]
  $FrontendService = $cfg["FRONTEND_SERVICE"]
  $BackendService = $cfg["BACKEND_SERVICE"]
  $MigrationJob = if ($cfg["MIGRATION_JOB"]) { $cfg["MIGRATION_JOB"] } else { "utsavly-migrate" }
  $RepoName = $cfg["ARTIFACT_REPOSITORY"]
  $DbInstance = $cfg["DB_INSTANCE"]
  $DbName = $cfg["DB_NAME"]
  $DbUser = $cfg["DB_USER"]
  $DbProfile = $cfg["DB_TIER_PROFILE"]
  $DbHa = ($cfg["DB_ENABLE_HA"] -eq "true")
  $BucketName = $cfg["GCS_BUCKET_NAME"]
  $SaName = $cfg["RUNTIME_SERVICE_ACCOUNT"]
  $SaEmail = "$SaName@$ProjectId.iam.gserviceaccount.com"
  $MinInstances = [int]$cfg["MIN_INSTANCES"]
  $MaxInstances = [int]$cfg["MAX_INSTANCES"]
  $FrontendMem = $cfg["FRONTEND_MEMORY"]
  $BackendMem = $cfg["BACKEND_MEMORY"]
  $FrontendCpu = $cfg["FRONTEND_CPU"]
  $BackendCpu = $cfg["BACKEND_CPU"]
  $FrontendConcurrency = if ($cfg["FRONTEND_CONCURRENCY"]) { $cfg["FRONTEND_CONCURRENCY"] } else { "80" }
  $BackendConcurrency = if ($cfg["BACKEND_CONCURRENCY"]) { $cfg["BACKEND_CONCURRENCY"] } else { "40" }
  $TimeoutSec = if ($cfg["REQUEST_TIMEOUT"]) { $cfg["REQUEST_TIMEOUT"] } else { "300" }
  $CustomDomain = $cfg["CUSTOM_DOMAIN"]

  # 4. Confirm Stage 1 Docker tests passed
  $stage1Stamp = Join-Path $RepoRoot "deployment\.runtime\stage1-passed.txt"
  if (-not (Test-Path $stage1Stamp)) {
    throw "Stage 1 Docker acceptance has not been stamped yet. Run .\deployment\scripts\docker-test.ps1 first."
  }
  Write-Host "[OK] Stage 1 Docker stamp found: $(Get-Content $stage1Stamp -Raw).Trim()" -ForegroundColor Green

  # 5. Check Docker availability
  Invoke-NativeQuiet { docker info }
  if ($LASTEXITCODE -ne 0) { throw "Docker Desktop is not running." }

  # 6. Check gcloud CLI
  if (-not (Get-Command gcloud -ErrorAction SilentlyContinue)) {
    throw "Google Cloud CLI (gcloud) is not installed. Install via 'winget install Google.CloudSDK', run 'gcloud auth login', then rerun deploy.ps1."
  }

  # 7. Active gcloud account
  $activeAccount = (Invoke-NativeValue { gcloud auth list --filter="status:ACTIVE" --format="value(account)" } | Select-Object -First 1)
  if ([string]::IsNullOrWhiteSpace($activeAccount)) {
    throw "No active gcloud account found. Run 'gcloud auth login' first."
  }
  Write-Host "[OK] Active gcloud account : $activeAccount"

  # 8. Select project
  Invoke-NativeQuiet { gcloud config set project $ProjectId }
  Invoke-NativeQuiet { gcloud projects describe $ProjectId }
  if ($LASTEXITCODE -ne 0) { throw "Cannot access project '$ProjectId'. Check project ID and permissions." }

  # 9. Check billing enabled
  $billingEnabled = (Invoke-NativeValue { gcloud billing projects describe $ProjectId --format="value(billingEnabled)" })
  if ($billingEnabled -ne "True") {
    throw "Billing is NOT enabled on project '$ProjectId'. Enable billing in Google Cloud Console before deploying."
  }
  Write-Host "[OK] Billing enabled on    : $ProjectId"

  # 10. Check IAM permission sanity
  $iamCheck = Invoke-NativeValue { gcloud projects get-iam-policy $ProjectId --format="value(bindings.role)" }
  if ($LASTEXITCODE -ne 0) {
    Write-Warning "Unable to inspect project IAM policy directly; ensure '$activeAccount' holds Owner or Editor + Security Admin + Cloud Run Admin."
  }

  # 11-12. Proposed resources & cost warning
  $DbMachineTier = if ($DbProfile -eq "production") { "db-custom-1-3840" } else { "db-f1-micro" }
  $DbAvailability = if ($DbProfile -eq "production" -and $DbHa) { "REGIONAL" } else { "ZONAL" }
  $DbStorageGb = if ($DbProfile -eq "production") { 20 } else { 10 }
  $EstDbCost = if ($DbProfile -eq "production") {
    if ($DbHa) { "~USD $90-$120 / mo (~INR 7,500-10,000 / mo)" } else { "~USD $45-$60 / mo (~INR 3,800-5,000 / mo)" }
  } else {
    "~USD $9-$14 / mo (~INR 750-1,200 / mo)"
  }

  Write-Host "`n==================== PROPOSED GOOGLE CLOUD RESOURCES ====================" -ForegroundColor Yellow
  Write-Host "  Project / Region    : $ProjectId / $Region (Mumbai)"
  Write-Host "  Artifact Registry   : $RepoName (Docker, $Region)"
  Write-Host "  Cloud Storage       : gs://$BucketName (Private Regional, Public Access Prevention ON)"
  Write-Host "  Runtime Identity    : $SaEmail (Least-privilege IAM, no key files)"
  Write-Host "  Cloud SQL Postgres  : $DbInstance (PostgreSQL 16, tier: $DbMachineTier, $DbAvailability, ${DbStorageGb}GB SSD)"
  Write-Host "  Migration Job       : $MigrationJob (controlled one-off prisma migrate deploy)"
  Write-Host "  Cloud Run Backend   : $BackendService ($BackendCpu vCPU, $BackendMem, min=$MinInstances, max=$MaxInstances)"
  Write-Host "  Cloud Run Frontend  : $FrontendService ($FrontendCpu vCPU, $FrontendMem, min=$MinInstances, max=$MaxInstances)"
  Write-Host "`nEstimated Recurring Monthly Cost:" -ForegroundColor Yellow
  Write-Host "  - Cloud SQL ($DbMachineTier, $DbAvailability) : $EstDbCost"
  Write-Host "  - Cloud Run (min=$MinInstances)                : Scale-to-zero when idle (free tier eligible + pay-per-request)"
  Write-Host "  - Cloud Storage + Artifact Registry    : ~USD $0.50-$3 / mo for low MVP media & images"
  if ($DbProfile -eq "mvp") {
    Write-Host "`n[SLA WARNING] DB_TIER_PROFILE=mvp uses shared-core 'db-f1-micro', which has NO Cloud SQL SLA and is recommended for MVP/early traffic only." -ForegroundColor Magenta
  }
  Write-Host "Note: Actual billing depends on usage, storage, network egress, and Google Cloud regional pricing."
  Write-Host "=========================================================================`n" -ForegroundColor Yellow

  # 13. Explicit approval gate
  if (-not $AutoApprove) {
    $approval = Read-Host "Type DEPLOY to approve provisioning & deploying these Google Cloud resources"
    if ($approval -ne "DEPLOY") {
      Write-Host "Deployment cancelled by user before creating any cloud resources." -ForegroundColor Yellow
      exit 0
    }
  }

  # 14. Enable required APIs
  Write-Host "`n[Step 1/9] Enabling Google Cloud APIs..." -ForegroundColor Cyan
  $prevPref = $ErrorActionPreference
  $ErrorActionPreference = "Continue"
  try {
    gcloud services enable `
      run.googleapis.com `
      sqladmin.googleapis.com `
      secretmanager.googleapis.com `
      artifactregistry.googleapis.com `
      storage.googleapis.com `
      iam.googleapis.com `
      cloudbilling.googleapis.com `
      billingbudgets.googleapis.com `
      --project=$ProjectId
    if ($LASTEXITCODE -ne 0) { throw "Failed enabling Google Cloud APIs" }
  } finally {
    $ErrorActionPreference = $prevPref
  }

  # 15. Artifact Registry
  Write-Host "`n[Step 2/9] Ensuring Artifact Registry repository '$RepoName'..." -ForegroundColor Cyan
  Invoke-NativeQuiet { gcloud artifacts repositories describe $RepoName --location=$Region --project=$ProjectId }
  if ($LASTEXITCODE -ne 0) {
    gcloud artifacts repositories create $RepoName `
      --repository-format=docker `
      --location=$Region `
      --project=$ProjectId `
      --description="Utsavly production container images"
    if ($LASTEXITCODE -ne 0) { throw "Failed creating Artifact Registry repository" }
  }

  # 16. Private Cloud Storage bucket
  Write-Host "`n[Step 3/9] Ensuring private Cloud Storage bucket 'gs://$BucketName'..." -ForegroundColor Cyan
  Invoke-NativeQuiet { gcloud storage buckets describe "gs://$BucketName" --project=$ProjectId }
  if ($LASTEXITCODE -ne 0) {
    gcloud storage buckets create "gs://$BucketName" `
      --project=$ProjectId `
      --location=$Region `
      --uniform-bucket-level-access `
      --public-access-prevention
    if ($LASTEXITCODE -ne 0) { throw "Failed creating GCS bucket gs://$BucketName" }
  } else {
    Invoke-NativeQuiet { gcloud storage buckets update "gs://$BucketName" --public-access-prevention }
  }

  # 17-18. Runtime Service Account & least-privilege IAM
  Write-Host "`n[Step 4/9] Ensuring runtime service account '$SaEmail' and least-privilege IAM..." -ForegroundColor Cyan
  Invoke-NativeQuiet { gcloud iam service-accounts describe $SaEmail --project=$ProjectId }
  if ($LASTEXITCODE -ne 0) {
    gcloud iam service-accounts create $SaName `
      --project=$ProjectId `
      --display-name="Utsavly Cloud Run Runtime Service Account"
    if ($LASTEXITCODE -ne 0) { throw "Failed creating service account" }
    Start-Sleep -Seconds 5
  }

  Invoke-NativeQuiet {
    gcloud projects add-iam-policy-binding $ProjectId `
      --member="serviceAccount:$SaEmail" `
      --role="roles/cloudsql.client"
  }

  Invoke-NativeQuiet {
    gcloud storage buckets add-iam-policy-binding "gs://$BucketName" `
      --member="serviceAccount:$SaEmail" `
      --role="roles/storage.objectAdmin"
  }

  # 19-20. Cloud SQL PostgreSQL (reuses existing instance; never auto-upgrades or deletes)
  Write-Host "`n[Step 5/9] Ensuring Cloud SQL PostgreSQL instance '$DbInstance'..." -ForegroundColor Cyan
  $sqlExists = $false
  Invoke-NativeQuiet { gcloud sql instances describe $DbInstance --project=$ProjectId }
  if ($LASTEXITCODE -eq 0) { $sqlExists = $true }

  if (-not $sqlExists) {
    $createArgs = @(
      "sql", "instances", "create", $DbInstance,
      "--project=$ProjectId",
      "--database-version=POSTGRES_16",
      "--region=$Region",
      "--tier=$DbMachineTier",
      "--availability-type=$DbAvailability",
      "--storage-type=SSD",
      "--storage-size=$DbStorageGb",
      "--storage-auto-increase",
      "--backup-start-time=20:30"
    )
    if ($DbProfile -eq "production") {
      $createArgs += "--enable-point-in-time-recovery"
    }
    & gcloud @createArgs
    if ($LASTEXITCODE -ne 0) { throw "Failed creating Cloud SQL instance $DbInstance" }
  }

  $ConnectionName = (Invoke-NativeValue { gcloud sql instances describe $DbInstance --project=$ProjectId --format="value(connectionName)" }).Trim()
  if ([string]::IsNullOrWhiteSpace($ConnectionName)) { throw "Could not resolve Cloud SQL connectionName" }

  Invoke-NativeQuiet { gcloud sql databases describe $DbName --instance=$DbInstance --project=$ProjectId }
  if ($LASTEXITCODE -ne 0) {
    gcloud sql databases create $DbName --instance=$DbInstance --project=$ProjectId
    if ($LASTEXITCODE -ne 0) { throw "Failed creating database $DbName" }
  }

  # 21. Secret Manager secrets (never printed)
  Write-Host "`n[Step 6/9] Provisioning Secret Manager credentials..." -ForegroundColor Cyan
  $existingDbPass = Invoke-NativeValue { gcloud secrets versions access latest --secret="utsavly-db-password" --project=$ProjectId }
  if ($LASTEXITCODE -ne 0 -or [string]::IsNullOrWhiteSpace($existingDbPass)) {
    $dbPass = New-RandomHex 24
    Ensure-SecretValue -ProjectId $ProjectId -SecretName "utsavly-db-password" -PlainValue $dbPass -SaEmail $SaEmail
    $existingDbPass = $dbPass
  } else {
    Ensure-SecretValue -ProjectId $ProjectId -SecretName "utsavly-db-password" -PlainValue "" -SaEmail $SaEmail
  }

  $userExists = Invoke-NativeValue { gcloud sql users list --instance=$DbInstance --project=$ProjectId --filter="name=$DbUser" --format="value(name)" }
  if ([string]::IsNullOrWhiteSpace($userExists)) {
    gcloud sql users create $DbUser --instance=$DbInstance --project=$ProjectId --password="$existingDbPass"
    if ($LASTEXITCODE -ne 0) { throw "Failed creating Cloud SQL user $DbUser" }
  }

  $dbUrl = "postgresql://${DbUser}:${existingDbPass}@localhost/${DbName}?host=/cloudsql/${ConnectionName}&schema=public"
  Ensure-SecretValue -ProjectId $ProjectId -SecretName "utsavly-database-url" -PlainValue $dbUrl -SaEmail $SaEmail
  Ensure-SecretValue -ProjectId $ProjectId -SecretName "utsavly-jwt-access" -PlainValue "" -SaEmail $SaEmail
  Ensure-SecretValue -ProjectId $ProjectId -SecretName "utsavly-jwt-refresh" -PlainValue "" -SaEmail $SaEmail
  Ensure-SecretValue -ProjectId $ProjectId -SecretName "utsavly-invite-pepper" -PlainValue "" -SaEmail $SaEmail
  Ensure-SecretValue -ProjectId $ProjectId -SecretName "utsavly-csrf-secret" -PlainValue "" -SaEmail $SaEmail

  # 22-23. Build linux/amd64 images and push with immutable Git/timestamp tag
  Write-Host "`n[Step 7/9] Building & pushing linux/amd64 Docker images..." -ForegroundColor Cyan
  $gitSha = (Invoke-NativeValue { git rev-parse --short HEAD })
  if ($LASTEXITCODE -ne 0 -or [string]::IsNullOrWhiteSpace($gitSha)) { $gitSha = "nogit" }
  $ImageTag = "v$(Get-Date -Format 'yyyyMMdd-HHmmss')-$gitSha"
  $RegistryBase = "$Region-docker.pkg.dev/$ProjectId/$RepoName"

  $ApiImage = "${RegistryBase}/utsavly-api:${ImageTag}"
  $MigratorImage = "${RegistryBase}/utsavly-migrator:${ImageTag}"
  $WebImage = "${RegistryBase}/utsavly-web:${ImageTag}"

  $prevPref = $ErrorActionPreference
  $ErrorActionPreference = "Continue"
  try {
    gcloud auth configure-docker "$Region-docker.pkg.dev" --quiet
    if ($LASTEXITCODE -ne 0) { throw "Failed configuring Docker authentication for Artifact Registry" }
  } finally {
    $ErrorActionPreference = $prevPref
  }

  # Stage clean context when inside Windows OneDrive so BuildKit linux/amd64 cross-builds reliably
  $BuildCtx = $RepoRoot
  $TmpCtx = $null
  if ($RepoRoot -match "OneDrive") {
    $TmpCtx = Join-Path $env:TEMP "utsavly-gcp-ctx-$PID"
    New-Item -ItemType Directory -Force -Path $TmpCtx | Out-Null
    robocopy $RepoRoot $TmpCtx /E /XD node_modules .next dist .git .runtime apps\api\uploads playwright-report test-results coverage docs /XF .env .env.local .env.docker .env.deploy *.log *.pid | Out-Null
    $BuildCtx = $TmpCtx
  }

  $prevPref = $ErrorActionPreference
  $ErrorActionPreference = "Continue"
  try {
    docker build --platform linux/amd64 -f "$BuildCtx/apps/api/Dockerfile" --target runner -t $ApiImage $BuildCtx
    if ($LASTEXITCODE -ne 0) { throw "Failed building backend runner image" }
    docker build --platform linux/amd64 -f "$BuildCtx/apps/api/Dockerfile" --target migrator -t $MigratorImage $BuildCtx
    if ($LASTEXITCODE -ne 0) { throw "Failed building migrator image" }
    docker build --platform linux/amd64 -f "$BuildCtx/apps/web/Dockerfile" -t $WebImage $BuildCtx
    if ($LASTEXITCODE -ne 0) { throw "Failed building frontend web image" }
  } finally {
    $ErrorActionPreference = $prevPref
    if ($TmpCtx -and (Test-Path $TmpCtx)) { Remove-Item -Recurse -Force -ErrorAction SilentlyContinue $TmpCtx }
  }

  $prevPref = $ErrorActionPreference
  $ErrorActionPreference = "Continue"
  try {
    docker push $ApiImage
    if ($LASTEXITCODE -ne 0) { throw "Failed pushing backend image" }
    docker push $MigratorImage
    if ($LASTEXITCODE -ne 0) { throw "Failed pushing migrator image" }
    docker push $WebImage
    if ($LASTEXITCODE -ne 0) { throw "Failed pushing frontend image" }
  } finally {
    $ErrorActionPreference = $prevPref
  }

  # 24. Controlled one-off database migration Job
  Write-Host "`n[Step 8/9] Executing controlled database migrations via Cloud Run Job '$MigrationJob'..." -ForegroundColor Cyan
  $jobExists = $false
  Invoke-NativeQuiet { gcloud run jobs describe $MigrationJob --region=$Region --project=$ProjectId }
  if ($LASTEXITCODE -eq 0) { $jobExists = $true }

  $jobCmd = "npx --no-install prisma migrate deploy --schema=apps/api/prisma/schema.prisma && node apps/api/dist/prisma/seed-reference.js && node apps/api/dist/prisma/seed-save-the-date.js"
  $prevPref = $ErrorActionPreference
  $ErrorActionPreference = "Continue"
  try {
    if (-not $jobExists) {
      gcloud run jobs create $MigrationJob `
        --project=$ProjectId `
        --region=$Region `
        --image=$MigratorImage `
        --service-account=$SaEmail `
        --set-cloudsql-instances=$ConnectionName `
        --set-secrets="DATABASE_URL=utsavly-database-url:latest" `
        --command="sh" `
        --args="-c,$jobCmd" `
        --max-retries=0
      if ($LASTEXITCODE -ne 0) { throw "Failed creating migration job" }
    } else {
      gcloud run jobs update $MigrationJob `
        --project=$ProjectId `
        --region=$Region `
        --image=$MigratorImage `
        --service-account=$SaEmail `
        --set-cloudsql-instances=$ConnectionName `
        --set-secrets="DATABASE_URL=utsavly-database-url:latest" `
        --command="sh" `
        --args="-c,$jobCmd"
      if ($LASTEXITCODE -ne 0) { throw "Failed updating migration job" }
    }
    gcloud run jobs execute $MigrationJob --region=$Region --project=$ProjectId --wait
    if ($LASTEXITCODE -ne 0) { throw "Database migration job failed! Stopping deployment before updating traffic." }

    # 25-26. Deploy backend Cloud Run service
    Write-Host "`n[Step 9/9] Deploying Cloud Run services ($BackendService -> $FrontendService)..." -ForegroundColor Cyan
    gcloud run deploy $BackendService `
      --project=$ProjectId `
      --region=$Region `
      --image=$ApiImage `
      --platform=managed `
      --allow-unauthenticated `
      --port=4000 `
      --cpu=$BackendCpu `
      --memory=$BackendMem `
      --min-instances=$MinInstances `
      --max-instances=$MaxInstances `
      --concurrency=$BackendConcurrency `
      --timeout=$TimeoutSec `
      --service-account=$SaEmail `
      --add-cloudsql-instances=$ConnectionName `
      --set-env-vars="NODE_ENV=production,DEPLOY_ENV=$DeployEnv,STORAGE_DRIVER=gcs,GCS_BUCKET_NAME=$BucketName,ENABLE_SWAGGER=false,EMAIL_PROVIDER=console,WHATSAPP_PROVIDER=none,UPLOAD_MAX_BYTES=5242880,FIREBASE_PROJECT_ID=$ProjectId,SAVE_THE_DATE_ENABLED=true,SAVE_THE_DATE_CATALOG_V2_ENABLED=true" `
      --set-secrets="DATABASE_URL=utsavly-database-url:latest,JWT_ACCESS_SECRET=utsavly-jwt-access:latest,JWT_REFRESH_SECRET=utsavly-jwt-refresh:latest,INVITE_TOKEN_PEPPER=utsavly-invite-pepper:latest,CSRF_COOKIE_SECRET=utsavly-csrf-secret:latest"
    if ($LASTEXITCODE -ne 0) { throw "Backend Cloud Run deployment failed." }

    $ApiUrl = (gcloud run services describe $BackendService --project=$ProjectId --region=$Region --format="value(status.url)").Trim()

    # 27-29. Deploy frontend Cloud Run service pointing dynamically to $ApiUrl
    gcloud run deploy $FrontendService `
      --project=$ProjectId `
      --region=$Region `
      --image=$WebImage `
      --platform=managed `
      --allow-unauthenticated `
      --port=3000 `
      --cpu=$FrontendCpu `
      --memory=$FrontendMem `
      --min-instances=$MinInstances `
      --max-instances=$MaxInstances `
      --concurrency=$FrontendConcurrency `
      --timeout=$TimeoutSec `
      --service-account=$SaEmail `
      --set-env-vars="NODE_ENV=production,HOSTNAME=0.0.0.0,API_URL=$ApiUrl,INTERNAL_API_URL=$ApiUrl,NEXT_PUBLIC_API_URL=/api/v1,NEXT_PUBLIC_ENABLE_SAVE_THE_DATE=true"
    if ($LASTEXITCODE -ne 0) { throw "Frontend Cloud Run deployment failed." }

    $WebUrl = (gcloud run services describe $FrontendService --project=$ProjectId --region=$Region --format="value(status.url)").Trim()
    $bareDomain = ($CustomDomain -replace '^https?://', '' -replace '/.*$', '').Trim().TrimEnd('.').ToLowerInvariant()
    $CanonicalPublicUrl = if ([string]::IsNullOrWhiteSpace($bareDomain)) { $WebUrl } else { "https://$bareDomain" }
    $CorsOrigins = if ([string]::IsNullOrWhiteSpace($bareDomain)) {
      $WebUrl
    } elseif ($bareDomain.StartsWith("www.")) {
      $apex = $bareDomain.Substring(4)
      "https://$bareDomain,https://$apex"
    } else {
      "https://$bareDomain,https://www.$bareDomain"
    }

    # 30. Sync backend CORS & public share URL origin to canonical public HTTPS URL (use ^@^ so commas in CORS_ORIGINS work)
    Invoke-NativeQuiet {
      gcloud run services update $BackendService `
        --project=$ProjectId `
        --region=$Region `
        --update-env-vars="^@^APP_URL=$CanonicalPublicUrl@PUBLIC_APP_URL=$CanonicalPublicUrl@CORS_ORIGINS=$CorsOrigins"
    }
    if ($LASTEXITCODE -ne 0) { throw "Failed updating backend Cloud Run environment variables" }

    $frontendUpdateVars = @(
      "APP_URL=$CanonicalPublicUrl",
      "NEXT_PUBLIC_APP_URL=$CanonicalPublicUrl"
    )
    foreach ($fbKey in @("FIREBASE_WEB_API_KEY", "FIREBASE_WEB_AUTH_DOMAIN", "FIREBASE_WEB_PROJECT_ID", "FIREBASE_WEB_APP_ID", "FIREBASE_WEB_MESSAGING_SENDER_ID", "FIREBASE_WEB_STORAGE_BUCKET")) {
      if (-not [string]::IsNullOrWhiteSpace($cfg[$fbKey])) {
        $frontendUpdateVars += "$fbKey=$($cfg[$fbKey])"
      }
    }
    $frontendEnvArg = "^@^" + ($frontendUpdateVars -join "@")
    Invoke-NativeQuiet {
      gcloud run services update $FrontendService `
        --project=$ProjectId `
        --region=$Region `
        --update-env-vars="$frontendEnvArg"
    }
    if ($LASTEXITCODE -ne 0) { throw "Failed updating frontend Cloud Run environment variables" }
  } finally {
    $ErrorActionPreference = $prevPref
  }

  if (-not [string]::IsNullOrWhiteSpace($bareDomain)) {
    try {
      $token = (Invoke-NativeValue { gcloud auth print-access-token }).Trim()
      $dmUri = "https://${Region}-run.googleapis.com/apis/domains.cloudrun.com/v1/namespaces/${ProjectId}/domainmappings/${bareDomain}"
      $null = Invoke-RestMethod -Uri $dmUri -Headers @{ Authorization = "Bearer $token" } -Method Get
    } catch {
      Write-Warning "No Cloud Run domain mapping found for '$bareDomain' in $Region. Run '.\deployment\scripts\map-domain.ps1' and update DNS records."
    }
  }

  # 31-32. Health checks & smoke tests against live public URL
  Write-Host "`nRunning live health checks and smoke tests against $WebUrl..." -ForegroundColor Cyan
  $wh = Invoke-RestMethod -Uri "$WebUrl/api/health" -Method Get
  $ah = Invoke-RestMethod -Uri "$WebUrl/api/v1/health" -Method Get
  if ($wh.status -ne "ok" -or $ah.status -ne "ok") { throw "Cloud Run health check failed" }

  $smokeStatus = "SKIPPED"
  if (-not $SkipSmokeTests) {
    node deployment/scripts/verify-docker-stack.mjs $WebUrl
    if ($LASTEXITCODE -ne 0) { throw "Live Cloud Run smoke & security verification failed!" }
    $smokeStatus = "PASSED"
  }

  # 33. Write GOOGLE_CLOUD_DEPLOYMENT_REPORT.md
  $reportPath = Join-Path $RepoRoot "deployment\reports\GOOGLE_CLOUD_DEPLOYMENT_REPORT.md"
  New-Item -ItemType Directory -Force -Path (Split-Path -Parent $reportPath) | Out-Null
  @"
# Utsavly Google Cloud Deployment Report

- **Deployment Date (UTC):** $([DateTime]::UtcNow.ToString("o"))
- **Environment:** $DeployEnv
- **Project / Region:** $ProjectId / $Region
- **Frontend Service:** $FrontendService -> $WebUrl
- **Backend Service:** $BackendService -> $ApiUrl
- **Canonical Public URL:** $CanonicalPublicUrl
- **Cloud SQL Instance:** $DbInstance ($DbMachineTier, $DbAvailability, ${DbStorageGb}GB SSD)
- **Cloud Storage Bucket:** gs://$BucketName (Private Regional)
- **Image Tag:** $ImageTag
- **Migrations:** Applied cleanly via Cloud Run Job ($MigrationJob)
- **Health Checks:** /api/health & /api/v1/health -> 200 OK
- **Smoke & Security Tests:** $smokeStatus

## Rollback Command
``````powershell
.\deployment\scripts\rollback.ps1 -Target both
``````
"@ | Set-Content -Path $reportPath -Encoding UTF8

  Write-Host "`n==================== DEPLOYMENT COMPLETE ====================" -ForegroundColor Green
  Write-Host "  Public Website URL : $CanonicalPublicUrl" -ForegroundColor Green
  Write-Host "  Frontend Service   : $WebUrl"
  Write-Host "  Backend Service    : $ApiUrl"
  Write-Host "  Image Tag          : $ImageTag"
  Write-Host "  Deployment Report  : deployment\reports\GOOGLE_CLOUD_DEPLOYMENT_REPORT.md"
  Write-Host "=============================================================" -ForegroundColor Green
} finally {
  Pop-Location
}
