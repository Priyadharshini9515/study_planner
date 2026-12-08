import AsyncStorage from '@react-native-async-storage/async-storage';

const TOKEN_KEY = '@study_planner_token';
const API_URL_KEY = '@study_planner_api_url';

export const API_BASE_URL = 'https://study-planner-backend-8el0.onrender.com/api';

export function getDefaultApiUrl() {
  return API_BASE_URL;
}

let cachedBaseUrl = API_BASE_URL;
let cachedToken = null;

export async function getApiBaseUrl() {
  if (cachedBaseUrl) return cachedBaseUrl;
  await AsyncStorage.removeItem(API_URL_KEY).catch(() => {});
  cachedBaseUrl = API_BASE_URL;
  return cachedBaseUrl;
}

export async function setApiBaseUrl(url) {
  const cleaned = String(url || '').trim().replace(/\/+$/, '');
  if (!cleaned) {
    await AsyncStorage.removeItem(API_URL_KEY);
    cachedBaseUrl = API_BASE_URL;
    return cachedBaseUrl;
  }
  const normalized = cleaned.endsWith('/api') ? cleaned : `${cleaned}/api`;
  await AsyncStorage.setItem(API_URL_KEY, normalized);
  cachedBaseUrl = normalized;
  return normalized;
}

export async function getStoredToken() {
  if (cachedToken) return cachedToken;
  cachedToken = await AsyncStorage.getItem(TOKEN_KEY);
  return cachedToken;
}

export async function setStoredToken(token) {
  cachedToken = token || null;
  if (token) {
    await AsyncStorage.setItem(TOKEN_KEY, token);
  } else {
    await AsyncStorage.removeItem(TOKEN_KEY);
  }
}

export async function apiRequest(path, options = {}) {
  const baseUrl = await getApiBaseUrl();
  const token = await getStoredToken();
  const headers = {
    'Content-Type': 'application/json',
    ...(options.headers || {}),
  };

  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const response = await fetch(`${baseUrl}${path}`, {
    ...options,
    headers,
    body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
  });

  const text = await response.text();
  let data = null;
  try {
    data = text ? JSON.parse(text) : null;
  } catch {
    data = { message: text };
  }

  if (!response.ok) {
    const error = new Error(data?.message || `Request failed (${response.status})`);
    error.status = response.status;
    throw error;
  }

  return data;
}
