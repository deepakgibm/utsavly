export class ServerApiError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.status = status;
  }
}

export async function serverApiFetch<T>(path: string): Promise<T> {
  const apiUrl =
    process.env.API_URL ||
    process.env.NEXT_PUBLIC_API_URL?.replace(/\/api\/v1\/?$/, '') ||
    'http://localhost:4000';
  const base = `${apiUrl.replace(/\/$/, '')}/api/v1`;
  const res = await fetch(`${base}${path}`, { cache: 'no-store' });
  if (!res.ok) {
    let msg = `Request failed (${res.status})`;
    try {
      const errData = await res.json();
      msg = errData.message || msg;
    } catch {
      // ignore
    }
    throw new ServerApiError(msg, res.status);
  }
  return res.json();
}
