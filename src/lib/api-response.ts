export type ApiSuccess<T> = { data: T };
export type ApiFailure = { error: { code: string; message: string } };

export function ok<T>(data: T, status = 200) {
  return Response.json({ data } satisfies ApiSuccess<T>, { status });
}

export function fail(code: string, message: string, status = 400) {
  return Response.json({ error: { code, message } } satisfies ApiFailure, { status });
}