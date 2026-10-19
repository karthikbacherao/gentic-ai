export type JsonErrorBody = {
  error: string;
  code: string;
};

export function jsonError(status: number, code: string, error: string): Response {
  const body: JsonErrorBody = { error, code };
  return Response.json(body, { status });
}

export function jsonOk<T>(data: T, status = 200): Response {
  return Response.json(data, { status });
}
