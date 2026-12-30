// Browser-side helper for calling our own API routes. Every route answers with
// { data } on success or { error: { code, message } } on failure (see api-response.ts).
// The *-api.ts files use this so they never repeat the fetch and error handling.

export type ClientResult<T> =
  | { ok: true; data: T }
  | { ok: false; message: string; status: number };

export async function apiRequest<T>(url: string, init?: RequestInit): Promise<ClientResult<T>> {
  try {
    // JSON bodies get a JSON content type. A FormData body (a file upload) must NOT: the browser
    // sets its own content type, including the boundary the server needs to read the file.
    const isForm = typeof FormData !== "undefined" && init?.body instanceof FormData;
    const response = await fetch(url, {
      ...init,
      headers: init?.body && !isForm ? { "Content-Type": "application/json", ...init.headers } : init?.headers,
    });

    // The session expired (or never existed): go to the login page
    if (response.status === 401 && typeof window !== "undefined") {
      window.location.replace(new URL("/login", window.location.origin).href);
    }

    const json = await response.json().catch(() => null);
    if (response.ok && json && "data" in json) {
      return { ok: true, data: json.data as T };
    }
    return {
      ok: false,
      message: json?.error?.message ?? "Something went wrong. Please try again.",
      status: response.status,
    };
  } catch {
    return { ok: false, message: "Network error. Check your connection and try again.", status: 0 };
  }
}
