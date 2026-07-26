export interface ApiResponse<T = unknown> {
  code: number;
  message?: string;
  result: T;
}

export interface ApiErrorResponse {
  code: number;
  message: string;
  details?: unknown;
}
