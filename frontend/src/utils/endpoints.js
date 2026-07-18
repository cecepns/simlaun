export const API_ENDPOINTS = {
  AUTH: {
    LOGIN: "/auth/login",
    PROFILE: "/auth/profile",
    SETUP: "/auth/setup",
  },
  ROLES: "/roles",
  USERS: {
    LIST: "/users",
    DETAIL: (id) => `/users/${id}`,
    CREATE: "/users",
    UPDATE: (id) => `/users/${id}`,
    DELETE: (id) => `/users/${id}`,
  },
  SANTRI: {
    LIST: "/santri",
    DETAIL: (id) => `/santri/${id}`,
    CREATE: "/santri",
    UPDATE: (id) => `/santri/${id}`,
    DELETE: (id) => `/santri/${id}`,
    SEARCH: "/santri/search",
  },
  MASTER: {
    ASRAMA: "/asrama",
    KAMAR: "/kamar",
    CLOTHING_TYPES: "/master/clothing-types",
    CLOTHING_COLORS: "/master/clothing-colors",
    PACKAGES: "/master/packages",
  },
  TRANSACTIONS: {
    LIST: "/transactions",
    DETAIL: (id) => `/transactions/${id}`,
    CREATE: "/transactions",
    UPDATE: (id) => `/transactions/${id}`,
    DELETE: (id) => `/transactions/${id}`,
    UPDATE_STATUS: (id) => `/transactions/${id}/status`,
  },
  SETTINGS: "/settings",
  REPORTS: "/reports",
  DASHBOARD: {
    STATS: "/dashboard/stats",
  }
};
