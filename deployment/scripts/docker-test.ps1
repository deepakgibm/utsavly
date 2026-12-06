param(
  [switch]$KeepRunning = $false,
  [switch]$SkipPlaywright = $false
)

$ErrorActionPreference = "Stop"

$ScriptDir = Split-Path -Parent $MyInvocation.MyCommand.Path
$RepoRoot = (Resolve-Path (Join-Path $ScriptDir "..\..")).Path
Push-Location $RepoRoot

try {
  Write-Host "=== Stage 1: Utsavly Docker Acceptance Verification ===" -ForegroundColor Cyan

  docker info | Out-Null
  if ($LASTEXITCODE -ne 0) {
    throw "Docker daemon is not running. Start Docker Desktop and retry."
  }

  # Windows OneDrive folders store cloud-synced files as ReparsePoints that fail in BuildKit;
  # staging a clean temp build context preserves fast parallel BuildKit layer caching cleanly.
  $ProjectName = "utsavly-stage1"
  $ComposeFile = Join-Path $RepoRoot "docker-compose.test.yml"
  $TempCtx = $null

  try {
    if ($RepoRoot -match "OneDrive") {
      $TempCtx = Join-Path $env:TEMP "utsavly-docker-test-ctx-$PID"
      New-Item -ItemType Directory -Force -Path $TempCtx | Out-Null
      robocopy $RepoRoot $TempCtx /E /XD node_modules .next dist .git .runtime apps\api\uploads playwright-report test-results coverage docs /XF .env .env.local .env.docker .env.deploy *.log *.pid | Out-Null
      $ComposeFile = Join-Path $TempCtx "docker-compose.test.yml"
      Write-Host "[Info] Staged clean OneDrive-free Docker build context at $TempCtx" -ForegroundColor Yellow
    }

    Write-Host "`n[1/6] Building and starting isolated PostgreSQL, Migrator, API, and Web containers..."
    # Build sequentially so only one npm ci executes at a time (avoids Docker Desktop WSL OOM on parallel builds)
    docker compose -p $ProjectName -f $ComposeFile build migrate-test
    if ($LASTEXITCODE -ne 0) { throw "Docker build failed for migrate-test." }
    docker compose -p $ProjectName -f $ComposeFile build api-test
    if ($LASTEXITCODE -ne 0) { throw "Docker build failed for api-test." }
    docker compose -p $ProjectName -f $ComposeFile build web-test
    if ($LASTEXITCODE -ne 0) { throw "Docker build failed for web-test." }
    docker compose -p $ProjectName -f $ComposeFile up -d --wait
    if ($LASTEXITCODE -ne 0) { throw "Docker Compose startup failed." }

  Write-Host "`n[2/6] Verifying container health & endpoints (http://localhost:13000)..."
  $webHealth = Invoke-RestMethod -Uri "http://localhost:13000/api/health" -Method Get
  $apiHealth = Invoke-RestMethod -Uri "http://localhost:13000/api/v1/health" -Method Get
  if ($webHealth.status -ne "ok" -or $apiHealth.status -ne "ok") {
    throw "Health endpoints returned unexpected status."
  }
  Write-Host "  Web Health : $($webHealth | ConvertTo-Json -Compress)" -ForegroundColor Green
  Write-Host "  API Health : $($apiHealth | ConvertTo-Json -Compress)" -ForegroundColor Green

  Write-Host "`n[3/6] Running comprehensive Stage 1 Docker functional & security verification..."
  node deployment/scripts/verify-docker-stack.mjs "http://localhost:13000"
  if ($LASTEXITCODE -ne 0) { throw "Docker functional verification failed." }

  if (-not $SkipPlaywright) {
    Write-Host "`n[4/6] Running Playwright E2E suite against Docker container stack (http://localhost:13000)..."
    $env:PLAYWRIGHT_BASE_URL = "http://localhost:13000"
    npx playwright test --config=apps/web/playwright.config.ts --workers=2
    if ($LASTEXITCODE -ne 0) { throw "Playwright suite failed against Docker stack." }
  } else {
    Write-Host "`n[4/6] Skipping Playwright suite (-SkipPlaywright specified)."
  }

  Write-Host "`n[5/6] Testing persistence across container stop & restart..."
  docker compose -p $ProjectName -f $ComposeFile stop api-test web-test postgres-test
  docker compose -p $ProjectName -f $ComposeFile start postgres-test
  Start-Sleep -Seconds 4
  docker compose -p $ProjectName -f $ComposeFile up -d --wait api-test web-test
  node deployment/scripts/verify-docker-stack.mjs --verify-persistence "http://localhost:13000"
  if ($LASTEXITCODE -ne 0) { throw "Post-restart persistence check failed." }

  $stampFile = Join-Path $RepoRoot "deployment\.runtime\stage1-passed.txt"
  New-Item -ItemType Directory -Force -Path (Split-Path -Parent $stampFile) | Out-Null
  "PASSED $(Get-Date -Format o)" | Set-Content -Path $stampFile -Encoding UTF8

  Write-Host "`n[6/6] Stage 1 Docker verification PASSED cleanly." -ForegroundColor Green
  } finally {
    if ($TempCtx -and (Test-Path $TempCtx)) {
      Remove-Item -Recurse -Force -ErrorAction SilentlyContinue $TempCtx
    }
  }
} finally {
  if (-not $KeepRunning) {
    Write-Host "`nCleaning up isolated Stage 1 test containers & test volumes (developer DB untouched)..."
    docker compose -p "utsavly-stage1" -f "docker-compose.test.yml" down -v --remove-orphans | Out-Null
  } else {
    Write-Host "`nKeeping Stage 1 Docker test stack running on http://localhost:13000 (-KeepRunning)."
  }
  Pop-Location
}
