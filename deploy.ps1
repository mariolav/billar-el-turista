param(
    [string]$Message = "Update",
    [string]$Version = ""
)

$versionFile = "public\js\version.js"

if ([string]::IsNullOrWhiteSpace($Version)) {
    if (Test-Path $versionFile) {
        $content = Get-Content $versionFile -Raw
        if ($content -match "'(\d+)\.(\d+)\.(\d+)\.(\d+)'") {
            $nextPatch = [int]$Matches[4] + 1
            $Version = "$($Matches[1]).$($Matches[2]).$($Matches[3]).$nextPatch"
        } else {
            $Version = "0.1.0.18"
        }
    } else {
        $Version = "0.1.0.18"
    }
}

"window.APP_VERSION = '$Version';" | Set-Content -Path $versionFile -Encoding UTF8
Write-Host "Updated $versionFile -> v$Version" -ForegroundColor Green

git add .
git commit -m "v$Version - $Message"

git pull --rebase -X theirs origin main
if ($LASTEXITCODE -ne 0) {
    Write-Error "Pull/rebase failed."
    exit 1
}

git push
if ($LASTEXITCODE -ne 0) {
    Write-Error "Push failed."
    exit 1
}

Write-Host "Pushed v$Version to GitHub! Wait ~30s for Actions, then Pull & Recreate in Dockhand." -ForegroundColor Cyan