param(
  [string]$EnvFile = ""
)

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
$ProjectNumber = (gcloud projects describe $ProjectId --format="value(projectNumber)" --quiet | Select-Object -First 1)
if ($LASTEXITCODE -ne 0 -or [string]::IsNullOrWhiteSpace($ProjectNumber)) {
  throw "Could not resolve project number for '$ProjectId'."
}
$ProjectNumber = $ProjectNumber.Trim()
$BuilderSa = "${ProjectNumber}-compute@developer.gserviceaccount.com"

Write-Host "Granting roles/cloudbuild.builds.builder on '$ProjectId' to '$BuilderSa'..." -ForegroundColor Cyan
gcloud projects add-iam-policy-binding $ProjectId `
  --member="serviceAccount:$BuilderSa" `
  --role="roles/cloudbuild.builds.builder" `
  --quiet

if ($LASTEXITCODE -ne 0) {
  throw "Failed to bind roles/cloudbuild.builds.builder to $BuilderSa."
}

Write-Host "[OK] Cloud Build IAM binding applied." -ForegroundColor Green
