const API_BASE_URL = 'http://127.0.0.1:3001'

type HttpMethod = 'GET' | 'POST'

async function request<TResponse, TBody = unknown>(
  path: string,
  method: HttpMethod,
  body?: TBody
): Promise<TResponse> {
  const response = await fetch(`${API_BASE_URL}${path}`, {
    method,
    headers: { 'Content-Type': 'application/json' },
    body: body ? JSON.stringify(body) : undefined
  })

  const data = await response.json().catch(() => ({}))
  if (!response.ok) {
    const errorMessage =
      (data && typeof data.error === 'string' && data.error) ||
      `Request failed with status ${response.status}`
    throw new Error(errorMessage)
  }

  return data as TResponse
}

export const apiClient = {
  get: <TResponse>(path: string) => request<TResponse>(path, 'GET'),
  post: <TResponse, TBody>(path: string, body: TBody) => request<TResponse, TBody>(path, 'POST', body)
}
