$ErrorActionPreference = "Stop"

if ([string]::IsNullOrWhiteSpace($env:GEMINI_API_KEY)) {
    Write-Error "GEMINI_API_KEY is not visible to this terminal. Set it in Windows User Environment Variables, then restart VS Code/IntelliJ."
    exit 1
}

if ([string]::IsNullOrWhiteSpace($env:GEMINI_MODEL)) {
    $env:GEMINI_MODEL = "gemini-3.5-flash-lite"
}

if ([string]::IsNullOrWhiteSpace($env:GEMINI_TIMEOUT_SECONDS)) {
    $env:GEMINI_TIMEOUT_SECONDS = "150"
}

Write-Host "Starting BriefReady AI Service..."
Write-Host "Model: $env:GEMINI_MODEL"
Write-Host "Gemini timeout: $env:GEMINI_TIMEOUT_SECONDS seconds"
Write-Host "HTTP parser: h11 (avoids the httptools h2c/chunked-body issue)"
Write-Host "API key: configured (value hidden)"

python -m uvicorn app.main:app --reload --host 127.0.0.1 --port 8000 --http h11
