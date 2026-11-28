# Copyright © 2026 Atharv Hatwar. AGPL-3.0-only
$ErrorActionPreference = 'Stop'
Set-Location (Split-Path -Parent $PSScriptRoot)
function Invoke-Checked([scriptblock]$Step) {
    & $Step
    if ($LASTEXITCODE -ne 0) { throw "Build step failed ($LASTEXITCODE)" }
}
Invoke-Checked { npm.cmd ci }
Invoke-Checked { python scripts/runtime.py }
Invoke-Checked { npm.cmd test }
Invoke-Checked { npm.cmd run build }
Invoke-Checked { cargo test --release --locked --manifest-path src-tauri/Cargo.toml -j 3 }
Invoke-Checked { python scripts/notices.py }
Invoke-Checked { python scripts/portable.py --review-inputs }
Invoke-Checked { npm.cmd run desktop -- build --bundles nsis }
Invoke-Checked { python scripts/portable.py }
$version = (Get-Content -Raw src-tauri/tauri.conf.json | ConvertFrom-Json).version
Invoke-Checked { python tests/packaged.py "artifacts/TRIKAAL-$version-windows-x64-portable.zip" }
