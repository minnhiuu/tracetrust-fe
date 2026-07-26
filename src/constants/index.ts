export const API_ROUTES = {
  AUTH: {
    LOGIN: '/auth/login',
    LOGOUT: '/auth/logout',
    REFRESH: '/auth/refresh',
    INTROSPECT: '/auth/verify',
  },
} as const;

export const APP_LIMITS = {
  DEFAULT_PAGE_SIZE: 10,
} as const;
