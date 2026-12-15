export type Request = {
  url: string;
  payload?: unknown;
  headers?: Record<string, string | null>;
};

export interface HttpPort {
  get<T>(request: Request): Promise<T>;
  post<T>(request: Request): Promise<T>;
  put<T>(request: Request): Promise<T>;
  patch<T>(request: Request): Promise<T>;
  delete<T>(request: Request): Promise<T>;
}

export type HttpClient = HttpPort;
