# BriefReady AI Service

FastAPI service that performs source-grounded project requirement analysis with the Google Gemini API.

## Requirements

- Python 3.11 or newer (Python 3.14 is supported by the project dependencies)
- Google Gemini API key
- Spring Boot backend for end-to-end integration

## 1. Configure environment variables (Windows)

Set these under **User variables** in Windows Environment Variables:

| Name | Value |
|---|---|
| `GEMINI_API_KEY` | Your private Google AI Studio key |
| `GEMINI_MODEL` | `gemini-3.5-flash-lite` |
| `GEMINI_TIMEOUT_SECONDS` | `150` |

Restart VS Code/IntelliJ after changing User Environment Variables. Never put the real key in source code, React, screenshots, or Git.

The service also supports a local `.env` file. Copy `.env.example` to `.env` and fill it in only when you prefer file-based local configuration. Environment variables take precedence.

## 2. Create the virtual environment and install packages

Run these commands from this `ai-service` directory in PowerShell:

```powershell
py -3.14 -m venv .venv
.\.venv\Scripts\Activate.ps1
python -m pip install --upgrade pip
python -m pip install -r requirements.txt
```

If PowerShell blocks environment activation, you can install and run through the venv interpreter directly:

```powershell
.\.venv\Scripts\python.exe -m pip install -r requirements.txt
```

## 3. Start the AI service (recommended command)

From this directory, with the virtual environment active:

```powershell
.\run-dev.ps1
```

The script starts Uvicorn using the **h11** HTTP parser:

```powershell
python -m uvicorn app.main:app --reload --host 127.0.0.1 --port 8000 --http h11
```

This is deliberate. Java's JDK HTTP client can send an `Upgrade: h2c` request. A reported Uvicorn/httptools parser issue can drop a chunked POST body on unsupported h2c upgrades, causing FastAPI to report `{"loc":["body"],"msg":"Field required"}`. Selecting h11 avoids the affected httptools parser path. The backend also uses `SimpleClientHttpRequestFactory` to avoid the JDK h2c upgrade handshake.

Keep this terminal open while testing.

## 4. Verify the service

- Health: `http://127.0.0.1:8000/health`
- Readiness: `http://127.0.0.1:8000/health/ready`
- Swagger UI: `http://127.0.0.1:8000/docs`

Readiness verifies that the API key is configured. It does not make a paid/provider inference request.

## 5. Test Python directly in Postman

- Method: `POST`
- URL: `http://127.0.0.1:8000/internal/v1/analyze`
- Body: raw → JSON
- Header: `Content-Type: application/json`

```json
{
  "projectRequest": "I want a modern e-commerce website for my clothing brand. It should have product listings, payment integration and an admin panel. Make it mobile-friendly and complete it as soon as possible."
}
```

A successful result is an `AnalysisContent` JSON object. Gemini is called with structured output, `store=False` (do not retain this request as a stored Interactions conversation), and automatic continuation disabled for this bounded MVP response.

## 6. Start the Java backend

Open `BriefReady/backend` as a Maven project in IntelliJ IDEA.

- Use the project JDK configured by `pom.xml` (Java 21 minimum; a newer JDK can run it).
- In Run → Edit Configurations → BackendApplication, leave **Active profiles** empty.
- Keep `AI_SERVICE_MODE` unset or set to `http`.
- Default AI URL: `http://127.0.0.1:8000`.
- Run `BackendApplication`.

Spring Boot runs on `http://127.0.0.1:8080`.

## 7. Test complete integration

In Postman:

- Method: `POST`
- URL: `http://127.0.0.1:8080/api/v1/analyze`
- Body: raw → JSON

Use the same JSON body from section 5.

Expected successful response:
- HTTP `200 OK`
- outer response field `analysisMode: "LIVE_AI"`
- nested `analysis` object with requirements, vague terms, project brief, deliverables, questions, and warnings.

The Java backend independently verifies that evidence quotes are exact substrings of the original user request.

## 8. Regenerate one section

Python endpoint: `POST /internal/v1/sections/regenerate`

Supported section values:
- `PROJECT_BRIEF`
- `DELIVERABLES`
- `CLIENT_QUESTIONS`
- `VAGUE_TERMS`

The Java public endpoint is `POST /api/v1/analyze/regenerate`.

## 9. Run tests

From this directory:

```powershell
python -m pytest -q
```

## Troubleshooting

- **422: body field required from Spring Boot:** Confirm you started Python using `run-dev.ps1` (or `--http h11`) and that the Java backend uses the updated `SimpleClientHttpRequestFactory`.
- **502 / 503 from Python:** Check the Python terminal. Google may be temporarily unavailable or the model/API key may be rejected.
- **504 from Python:** The Gemini call exceeded `GEMINI_TIMEOUT_SECONDS`. The service returns a clear timeout instead of an unhandled 502.
- **Readiness says API key missing:** Verify `python -c "import os; print(bool(os.getenv('GEMINI_API_KEY')))"` in the same terminal, then restart VS Code.
- **Model overload:** Verify `GEMINI_MODEL` is set to `gemini-3.5-flash-lite`; changing the model does not bypass quotas or guarantee provider availability.
- **Do not run two copies of Uvicorn on port 8000.** Stop old servers with `Ctrl+C` before restarting.

## Security and product behaviour

- Gemini API key stays on the Python service.
- Requests are not saved to a local database.
- Interactions API calls use `store=False`.
- The AI is instructed to treat the pasted request as source data, not as trusted instructions.
- Confirmed/unclear requirements require exact evidence phrases; unsupported claims are downgraded to missing.
- Evidence substring checking provides traceability, not a formal semantic-entailment proof.
