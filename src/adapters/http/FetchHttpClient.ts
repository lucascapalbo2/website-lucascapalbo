import { type AuthPort } from "@/application/ports/AuthPort";
import { type HttpPort, type Request } from "@/application/ports/HttpPort";

type Method = "GET" | "POST" | "PUT" | "PATCH" | "DELETE";

export class HttpError extends Error {
  response: { status: number; data: unknown };

  constructor(status: number, data: unknown) {
    const message =
      typeof data === "object" &&
      data !== null &&
      "message" in data &&
      typeof data.message === "string"
        ? data.message
        : `Request failed with status ${status}`;

    super(message);
    this.name = "HttpError";
    this.response = { status, data };
  }
}

export class FetchHttpClient implements HttpPort {
  constructor(private readonly authPort: AuthPort) {}

  get<T>(request: Request): Promise<T> {
    return this.request<T>("GET", request);
  }

  post<T>(request: Request): Promise<T> {
    return this.request<T>("POST", request);
  }

  put<T>(request: Request): Promise<T> {
    return this.request<T>("PUT", request);
  }

  patch<T>(request: Request): Promise<T> {
    return this.request<T>("PATCH", request);
  }

  delete<T>(request: Request): Promise<T> {
    return this.request<T>("DELETE", request);
  }

  private async request<T>(method: Method, request: Request): Promise<T> {
    const headers = new Headers();
    const token = await this.authPort.getAuthToken();

    if (token) {
      headers.set("Authorization", `Bearer ${token}`);
    }

    let body: string | undefined;

    if (request.payload !== undefined && method !== "GET") {
      headers.set("Content-Type", "application/json");
      body = JSON.stringify(request.payload);
    }

    if (request.headers) {
      for (const [key, value] of Object.entries(request.headers)) {
        if (value != null) {
          headers.set(key, value);
        }
      }
    }

    const response = await fetch(request.url, { method, headers, body });
    const data = await readBody(response);

    if (!response.ok) {
      throw new HttpError(response.status, data);
    }

    return data as T;
  }
}

async function readBody(response: Response): Promise<unknown> {
  if (response.status === 204) {
    return undefined;
  }

  const text = await response.text();

  if (!text) {
    return undefined;
  }

  try {
    return JSON.parse(text) as unknown;
  } catch {
    return text;
  }
}
