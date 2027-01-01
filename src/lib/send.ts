/** To the site, and back. */
export async function send<T = unknown>(path: string, method: 'GET' | 'POST' | 'DELETE' = 'GET', body?: unknown, key?: string): Promise<T> {
  const r = await fetch(`/api/${path}`, { method, headers: { ...(body ? { 'content-type': 'application/json' } : {}), ...(key ? { 'x-key': key } : {}) }, body: body ? JSON.stringify(body) : undefined });
  const isJson = /json/.test(r.headers.get('content-type') ?? '');
  if (!r.ok || !isJson) throw Object.assign(new Error(isJson ? ((await r.json()) as { message?: string }).message : 'The site could not take it.'), { status: r.ok ? 503 : r.status });
  return r.json() as Promise<T>;
}
