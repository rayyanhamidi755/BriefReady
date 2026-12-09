# BriefReady integration troubleshooting

## FastAPI returns 422 with `loc: ["body"]`, `msg: "Field required"`

Start the AI service with the included launcher:

```powershell
.\run-dev.ps1
```

It explicitly selects Uvicorn's `h11` HTTP parser. Do not start with the default `--http auto` while diagnosing the Java client.

The Java `AiServiceConfiguration` now uses `SimpleClientHttpRequestFactory`, not `JdkClientHttpRequestFactory`. Reload Maven and restart Spring Boot after replacing the file.

The underlying issue is documented in:
- httptools issue #124: h2c upgrade + chunked request body can lose the body.
- Uvicorn discussion #2637: Java Spring RestClient h2c upgrade can lead to `Unsupported upgrade request`, `No request body`, and FastAPI body validation errors.

## Python returns 502 / 503 / 504

Check the Python terminal, not just Postman:
- 503: provider overload or quota/rate limit.
- 504: Gemini request exceeded `GEMINI_TIMEOUT_SECONDS`.
- 502: invalid model response, credentials rejected by provider, or another provider-side failure.

The application defaults to `gemini-3.5-flash-lite` and a 150-second model timeout. You can override both using Windows User Environment Variables. Restart the Python process after changes.

## Ensure you are using the right Python environment

From `ai-service`:

```powershell
python -c "import sys; print(sys.executable)"
python -c "import os; print('Gemini key configured:', bool(os.getenv('GEMINI_API_KEY')))"
python -c "from app.core.config import get_settings; s=get_settings(); print(s.gemini_model, s.gemini_timeout_seconds)"
```

Do not print the API key itself.

## Ensure only one Python server is listening on port 8000

Stop old Uvicorn terminals with `Ctrl+C` before starting a new process.
