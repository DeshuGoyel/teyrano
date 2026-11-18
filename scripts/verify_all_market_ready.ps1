# Historical filename retained; this verifies local code, not market readiness.
$ErrorActionPreference = "Stop"
$python = if ($env:TEYRANO_PYTHON) { $env:TEYRANO_PYTHON } else { "python" }
& $python "$PSScriptRoot\verify_local_release.py" @args
exit $LASTEXITCODE
