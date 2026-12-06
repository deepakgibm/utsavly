param(
  [ValidateSet("frontend", "backend", "both")]
  [string]$Target = "both",
  [string]$FrontendRevision = "",
  [string]$BackendRevision = "",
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

function Invoke-ServiceRollback([string]$ServiceName, [string]$ExplicitRev) {
  Write-Host "`nRecent revisions for ${ServiceName}:" -ForegroundColor Cyan
  gcloud run revisions list --service=$ServiceName --project=$ProjectId --region=$Region --limit=6

  $targetRev = $ExplicitRev
  if ([string]::IsNullOrWhiteSpace($targetRev)) {
    $revs = @(gcloud run revisions list --service=$ServiceName --project=$ProjectId --region=$Region --sort-by="~metadata.creationTimestamp" --format="value(metadata.name)")
    if ($revs.Count -lt 2) {
      Write-Warning "Service '$ServiceName' has fewer than 2 revisions; nothing to roll back to."
      return
    }
    $suggested = $revs[1]
    $answer = Read-Host "Enter revision name to route 100% traffic to for '$ServiceName' (press Enter for previous '$suggested')"
    $targetRev = if ([string]::IsNullOrWhiteSpace($answer)) { $suggested } else { $answer.Trim() }
  }

  $confirm = Read-Host "Confirm rollback of '$ServiceName' to revision '$targetRev'? (Database & Cloud Storage uploads remain untouched) [y/N]"
  if ($confirm -ne "y" -and $confirm -ne "Y") {
    Write-Host "Skipped rollback for $ServiceName."
    return
  }

  gcloud run services update-traffic $ServiceName --project=$ProjectId --region=$Region --to-revisions="$targetRev=100"
  if ($LASTEXITCODE -ne 0) { throw "Failed to roll back $ServiceName" }
  Write-Host "[OK] $ServiceName rolled back to $targetRev (DB & Storage preserved)." -ForegroundColor Green
}

if ($Target -eq "backend" -or $Target -eq "both") {
  Invoke-ServiceRollback -ServiceName $BackendService -ExplicitRev $BackendRevision
}
if ($Target -eq "frontend" -or $Target -eq "both") {
  Invoke-ServiceRollback -ServiceName $FrontendService -ExplicitRev $FrontendRevision
}
