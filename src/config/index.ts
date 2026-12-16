export const CONFIG = {
  API_URL: import.meta.env.PUBLIC_API_URL || 'http://localhost:8080/api/v1',
} as const;
