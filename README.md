# BriefReady

**Turn unstructured client requests into clear, actionable project
requirements.**

BriefReady is an AI-powered project-scoping workspace that helps teams
transform informal client messages into a structured starting point for
software delivery. It analyzes the client's original request, identifies
requirements and uncertainty, and prepares planning material that a team
can review before development begins.

> **Core principle:** Never turn an assumption into a fact.

------------------------------------------------------------------------

## Table of Contents

-   [Why BriefReady?](#why-briefready)
-   [What It Does](#what-it-does)
-   [How It Works](#how-it-works)
-   [System Architecture](#system-architecture)
-   [Technology Stack](#technology-stack)
-   [Repository Structure](#repository-structure)
-   [Getting Started](#getting-started)
-   [Environment Configuration](#environment-configuration)
-   [API Overview](#api-overview)
-   [Deployment](#deployment)
-   [Security Notes](#security-notes)
-   [Troubleshooting](#troubleshooting)
-   [Contributing](#contributing)
-   [License](#license)

------------------------------------------------------------------------

## Why BriefReady?

Client requests often arrive as short messages, emails, or loosely
defined ideas. Important details may be missing, while assumptions can
easily be mistaken for confirmed requirements.

BriefReady helps teams establish clarity before implementation by
organizing the information in a client's request and highlighting what
still needs confirmation.

It is designed for:

-   Software development teams
-   Freelancers and independent developers
-   Student project teams
-   Hackathon teams
-   Agencies working with clients

## What It Does

BriefReady turns a client's request into structured planning
information, including:

-   **Requirements:** Extracts and organizes the requested
    functionality.
-   **Evidence and traceability:** Connects identified requirements to
    the client's original wording.
-   **Ambiguity notes:** Highlights unclear or incomplete parts of the
    request.
-   **Draft project brief:** Creates a structured starting point for
    project planning.
-   **Deliverables:** Organizes the expected project outputs.
-   **Client questions:** Prioritizes questions that should be answered
    before development.

The generated analysis is a draft for human review. Teams should confirm
uncertain details with the client before treating them as final scope.

## How It Works

1.  **Submit the request**\
    Paste the client's message into the BriefReady workspace.

2.  **Analyze the request**\
    The frontend sends the request to the Spring Boot API, which
    communicates with the Python AI service.

3.  **Generate structured analysis**\
    The AI service uses the Gemini API to interpret the request and
    return structured analysis.

4.  **Review the results**\
    Examine requirements, evidence, uncertainties, the draft brief,
    deliverables, and client questions.

5.  **Refine the scope**\
    Use the generated information as a starting point for discussion and
    project planning.

------------------------------------------------------------------------

## System Architecture

BriefReady is organized as three application components:

``` text
                  User
                   |
                   v
          React + Vite Frontend
                   |
                   v
          Spring Boot REST API
                   |
                   v
             Python FastAPI
                   |
                   v
                Gemini API
                   |
                   v
          Structured AI Analysis
                   |
                   v
          Spring Boot -> Frontend
```

### Component responsibilities

  -----------------------------------------------------------------------
  Component                           Responsibility
  ----------------------------------- -----------------------------------
  Frontend                            Provides the workspace and displays
                                      the analysis.

  Spring Boot backend                 Exposes the application REST API
                                      and communicates with the AI
                                      service.

  Python AI service                   Handles AI analysis and integration
                                      with Gemini.

  Gemini API                          Generates the AI-assisted
                                      structured analysis.
  -----------------------------------------------------------------------

## Technology Stack

  Layer                         Technologies
  ----------------------------- -------------------------
  Frontend                      React, Vite, JavaScript
  Backend                       Java, Spring Boot
  AI service                    Python, FastAPI
  AI integration                Google Gemini API
  API communication             HTTP, JSON
  Frontend development server   Vite
  Java build tool               Maven

------------------------------------------------------------------------

## Repository Structure

``` text
BriefReady/
├── frontend/              # React + Vite dashboard
├── backend/               # Spring Boot REST API
├── ai-service/            # FastAPI + Gemini analysis service
├── render.yaml            # Render Blueprint configuration
├── DEPLOYMENT.md          # Deployment instructions
└── README.md              # Project documentation
```

The exact contents of each component may evolve as the project develops.

------------------------------------------------------------------------

## Getting Started

### Prerequisites

Install the following before running the project locally:

-   Git
-   Node.js and npm
-   Java JDK (use the version required by the backend's Maven
    configuration)
-   Maven, or the project's Maven Wrapper if included
-   Python
-   A Google Gemini API key

### 1. Clone the repository

``` bash
git clone https://github.com/YOUR_USERNAME/BriefReady.git
cd BriefReady
```

Replace `YOUR_USERNAME` with the GitHub account or organization that
owns the repository.

### 2. Start the Python AI service

Open a terminal:

``` bash
cd ai-service
```

Create and activate a virtual environment.

**Windows PowerShell:**

``` powershell
py -m venv .venv
.\.venv\Scripts\Activate.ps1
```

Install dependencies:

``` bash
python -m pip install -r requirements.txt
```

Configure the environment variables required by the AI service,
including your Gemini API key, using the project's environment example
and configuration.

Start the service:

``` bash
python -m uvicorn app.main:app --reload --host 127.0.0.1 --port 8000
```

The AI service should now be available at:

``` text
http://127.0.0.1:8000
```

If enabled by the application, FastAPI's interactive API documentation
is available at:

``` text
http://127.0.0.1:8000/docs
```

### 3. Start the Spring Boot backend

Open a second terminal:

``` bash
cd backend
```

Configure the backend's environment and application properties so that
it can reach the Python AI service. Use the configuration files and
environment example supplied with the project.

Run the backend:

``` bash
mvn spring-boot:run
```

The backend runs on the configured application port. In the local
configuration used by this project, the API is available at:

``` text
http://localhost:8080
```

### 4. Start the frontend

Open a third terminal:

``` bash
cd frontend
```

Install dependencies:

``` bash
npm install
```

Configure the frontend API base URL to point to the local Spring Boot
backend, following the variable name expected by the frontend code.

Start the development server:

``` bash
npm run dev
```

Open the local URL printed by Vite in your terminal (commonly
`http://localhost:5173`).

### 5. Verify the complete workflow

1.  Confirm that the Python AI service is running.
2.  Confirm that the Spring Boot backend is running and can reach the AI
    service.
3.  Confirm that the frontend is using the correct backend URL.
4.  Submit a sample project request.
5.  Review the generated analysis.

**Important:** Starting the frontend alone is not enough. The Spring
Boot backend and Python AI service must also be running for live AI
analysis.

------------------------------------------------------------------------

## Environment Configuration

Do not commit secrets or local environment files to Git.

Configure the variables required by each component using the supplied
environment example files and application configuration. The exact
variable names should match the code in the corresponding service.

Typical configuration values include:

  -----------------------------------------------------------------------
  Setting                 Used by                 Purpose
  ----------------------- ----------------------- -----------------------
  Gemini API key          AI service              Authenticates requests
                                                  to Google Gemini.

  Gemini model            AI service              Selects the model used
                                                  for analysis.

  AI service base URL     Spring Boot             Tells Java where the
                                                  Python service is
                                                  running.

  Frontend API base URL   Frontend                Tells the browser where
                                                  the Spring Boot API is
                                                  running.

  Allowed frontend        Spring Boot             Controls which browser
  origin(s)                                       origins may access the
                                                  API.

  Internal service        Backend and AI service  Protects
  authentication secret,                          service-to-service
  if enabled                                      requests.
  -----------------------------------------------------------------------

Use the actual variable names documented in the component configuration.
Do not assume the illustrative setting names in this table are literal
environment variable names.

------------------------------------------------------------------------

## API Overview

The application is split between a public-facing Spring Boot API and an
internal Python AI API.

### Spring Boot API

The analysis endpoint used by the frontend is:

``` http
POST /api/v1/analyze
Content-Type: application/json
```

Example request:

``` json
{
  "projectRequest": "I want a modern e-commerce website for my clothing brand. It should have product listings, payment integration and an admin panel. Make it mobile-friendly."
}
```

The backend forwards the request to the AI service and returns the
structured analysis.

### Python AI service

The internal analysis endpoint is:

``` http
POST /internal/v1/analyze
Content-Type: application/json
```

Example request:

``` json
{
  "projectRequest": "I want a modern e-commerce website for my clothing brand."
}
```

The Python service generates the analysis using Gemini and returns the
structured result.

> Keep internal AI-service endpoints private in production. The browser
> should communicate with the Spring Boot API, not directly with the
> Gemini API or private service endpoints.

------------------------------------------------------------------------

## Deployment

The repository includes a `render.yaml` Blueprint configuration for
deploying the backend services on Render. The React + Vite frontend can
be deployed separately on Vercel or another static frontend host.

Before deploying:

1.  Read [`DEPLOYMENT.md`](DEPLOYMENT.md).
2.  Confirm that the service root directories and build commands match
    the repository.
3.  Add required secrets through the hosting provider's
    environment-variable settings.
4.  Configure the Spring Boot service with the deployed AI service URL.
5.  Configure the frontend with the deployed Spring Boot API URL.
6.  Set the backend's allowed frontend origin to the deployed frontend
    domain.
7.  Verify health endpoints and test a complete analysis from the
    deployed website.

Do not expose the Gemini API key in frontend code or public build
variables.

------------------------------------------------------------------------

## Security Notes

-   Keep the Gemini API key on the server side.
-   Never commit `.env` files, credentials, API keys, or private tokens.
-   Keep internal service credentials out of the frontend.
-   Restrict production CORS to the frontend domains that should access
    the backend.
-   Do not expose internal AI-service endpoints publicly unless they are
    appropriately protected.
-   Review generated AI output before using it as an agreed project
    specification.

------------------------------------------------------------------------

## Troubleshooting

### Frontend loads, but analysis fails

Check that all three components are running and that the frontend is
configured to use the correct Spring Boot API URL.

### Backend cannot connect to the AI service

Check the AI service base URL in the Spring Boot configuration. For
local development, confirm that the Python service is listening on the
expected port.

### AI service returns a validation error (HTTP 422)

Check the JSON request body and ensure that it matches the schema
expected by the Python endpoint. The analysis endpoint expects a request
object containing `projectRequest`.

### AI service returns a timeout or provider error

Check the AI service logs, Gemini API key, model configuration, provider
availability, and configured request timeout. A successful health check
does not necessarily mean that Gemini requests are succeeding.

### Browser reports a CORS error

Confirm that the deployed frontend origin is included in the Spring Boot
CORS configuration. Use the exact origin, including `https://`, and
avoid adding a trailing slash.

------------------------------------------------------------------------

## Contributing

Contributions and suggestions are welcome.

1.  Fork the repository.

2.  Create a feature branch:

    ``` bash
    git checkout -b feature/your-feature-name
    ```

3.  Make your changes and test the affected component.

4.  Commit your work:

    ``` bash
    git commit -m "Add: describe your change"
    ```

5.  Push your branch and open a Pull Request.

For larger changes, describe the problem being solved and the expected
behavior before implementation.

------------------------------------------------------------------------

## License

No license has been specified yet. Unless a license is added to this
repository, the project should not be assumed to permit reuse,
modification, or redistribution.

------------------------------------------------------------------------

```{=html}
<p align="center">
```
Built to help teams start projects with clarity. `<br />`{=html}
`<strong>`{=html}BriefReady --- Project clarity, built
in.`</strong>`{=html}
```{=html}
</p>
```
