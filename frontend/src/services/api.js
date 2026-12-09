const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL || 'http://localhost:8080').replace(/\/$/, '');

async function readResponse(response) {
  const contentType = response.headers.get('content-type') || '';
  const payload = contentType.includes('application/json')
    ? await response.json()
    : await response.text();

  if (!response.ok) {
    const detail = typeof payload === 'string'
      ? payload
      : payload?.message || payload?.detail || payload?.title || `Request failed (${response.status})`;
    const error = new Error(typeof detail === 'string' ? detail : JSON.stringify(detail));
    error.status = response.status;
    error.payload = payload;
    throw error;
  }
  return payload;
}

// Probe a dedicated GET endpoint. Do not use the POST-only analysis endpoint
// as a health check: browsers may reject its 405 response under CORS.
export async function checkBackendHealth(signal) {
  const response = await fetch(`${API_BASE_URL}/api/v1/health`, {
    method: 'GET',
    headers: { Accept: 'application/json' },
    signal,
  });
  return readResponse(response);
}

export async function analyzeProject(projectRequest, signal) {
  const response = await fetch(`${API_BASE_URL}/api/v1/analyze`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Accept: 'application/json',
    },
    body: JSON.stringify({ projectRequest }),
    signal,
  });
  return readResponse(response);
}

export async function regenerateSection({ originalRequest, section, currentContent, additionalInstruction }, signal) {
  const response = await fetch(`${API_BASE_URL}/api/v1/analyze/regenerate`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Accept: 'application/json',
    },
    body: JSON.stringify({
      originalRequest,
      section,
      currentContent,
      additionalInstruction: additionalInstruction || null,
    }),
    signal,
  });
  return readResponse(response);
}

export { API_BASE_URL };
