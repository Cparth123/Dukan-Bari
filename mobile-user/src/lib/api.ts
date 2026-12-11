import AsyncStorage from '@react-native-async-storage/async-storage';
import { Platform } from 'react-native';

/**
 * Dukan Bari Customer Mobile App - Centralized Node.js Backend API
 * Eliminates direct Firebase calls from client.
 */

export const LIVE_BACKEND_URL = 'https://dukan-bari-backend.onrender.com';
export const LOCAL_LAN_URL = 'http://10.29.114.101:5000';
export const EMULATOR_URL = 'http://10.0.2.2:5000';

let preferredBaseUrl: string | null = null;
let resolvingPromise: Promise<string | null> | null = null;

export const getBaseCandidates = (): string[] => {
  if (Platform.OS === 'web' && typeof window !== 'undefined' && window.location) {
    const host = window.location.hostname;
    if (host === 'localhost' || host === '127.0.0.1' || host.startsWith('192.168.') || host.startsWith('10.')) {
      return [`http://${host === 'localhost' ? 'localhost' : host}:5000/api`];
    }
  }
  const rawList = [
    process.env.EXPO_PUBLIC_API_URL,
    `${LIVE_BACKEND_URL}/api`,
    `${LOCAL_LAN_URL}/api`,
    `${EMULATOR_URL}/api`,
  ].filter(Boolean) as string[];

  const list = Array.from(new Set(rawList));
  if (preferredBaseUrl && list.includes(preferredBaseUrl)) {
    return [preferredBaseUrl, ...list.filter(u => u !== preferredBaseUrl)];
  }
  return list;
};

async function probeHealth(baseApiUrl: string, timeoutMs = 2000): Promise<{ ok: boolean; dataConnectReady: boolean }> {
  try {
    const healthUrl = `${baseApiUrl.replace(/\/api$/, '')}/health`;
    const controller = new AbortController();
    const t = setTimeout(() => controller.abort(), timeoutMs);
    const res = await fetch(healthUrl, { signal: controller.signal });
    clearTimeout(t);
    if (!res.ok) return { ok: false, dataConnectReady: false };
    const json = await res.json().catch(() => ({}));
    return { ok: true, dataConnectReady: Boolean(json?.dataConnectReady) };
  } catch {
    return { ok: false, dataConnectReady: false };
  }
}

async function resolveBestBackend(): Promise<void> {
  if (preferredBaseUrl || Platform.OS === 'web') return;
  if (!resolvingPromise) {
    resolvingPromise = (async () => {
      const liveApi = `${LIVE_BACKEND_URL}/api`;
      const lanApi = `${LOCAL_LAN_URL}/api`;
      const emuApi = `${EMULATOR_URL}/api`;

      const [liveHealth, lanHealth] = await Promise.all([
        probeHealth(liveApi, 2500),
        probeHealth(lanApi, 1500),
      ]);

      if (liveHealth.ok && liveHealth.dataConnectReady) {
        preferredBaseUrl = liveApi;
      } else if (lanHealth.ok && lanHealth.dataConnectReady) {
        preferredBaseUrl = lanApi;
      } else if (liveHealth.ok) {
        preferredBaseUrl = liveApi;
      } else if (lanHealth.ok) {
        preferredBaseUrl = lanApi;
      } else {
        const emuHealth = await probeHealth(emuApi, 1000);
        if (emuHealth.ok) preferredBaseUrl = emuApi;
      }
      return preferredBaseUrl;
    })().finally(() => {
      resolvingPromise = null;
    });
  }
  await resolvingPromise;
}

export const getBaseUrl = () => {
  return getBaseCandidates()[0];
};

export const getApkDownloadUrl = (apkName: string) => {
  const base = getBaseUrl().replace('/api', '');
  return `${base}/apk/${apkName}`;
};

export const getCrossAppWebUrl = (targetPort: number) => {
  if (Platform.OS === 'web' && typeof window !== 'undefined' && window.location) {
    return `${window.location.protocol}//${window.location.hostname}:${targetPort}`;
  }
  return `http://localhost:${targetPort}`;
};

export const getStoredToken = async (): Promise<string | null> => {
  try {
    return await AsyncStorage.getItem('dukan_customer_token');
  } catch {
    return null;
  }
};

export const setStoredToken = async (token: string): Promise<void> => {
  try {
    await AsyncStorage.setItem('dukan_customer_token', token);
  } catch (e) {
    console.warn('Failed to store token:', e);
  }
};

export const removeStoredToken = async (): Promise<void> => {
  try {
    await AsyncStorage.removeItem('dukan_customer_token');
    await AsyncStorage.removeItem('dukan_customer_user');
    if (Platform.OS === 'web' && typeof window !== 'undefined' && window.localStorage) {
      window.localStorage.removeItem('dukan_customer_token');
      window.localStorage.removeItem('dukan_customer_user');
    }
  } catch (e) {
    console.warn('Failed to clear token:', e);
  }
};

export const clearAllAppData = async (): Promise<void> => {
  try {
    await removeStoredToken();
    const allKeys = await AsyncStorage.getAllKeys();
    const dukanKeys = allKeys.filter(k => k.startsWith('dukan_') || k.includes('token') || k.includes('auth') || k.includes('customer'));
    if (dukanKeys.length > 0) {
      await AsyncStorage.multiRemove(dukanKeys);
    }
    if (Platform.OS === 'web' && typeof window !== 'undefined' && window.localStorage) {
      window.localStorage.clear();
    }
  } catch (e) {
    console.warn('Failed to clear all app data:', e);
  }
};

async function request<T = any>(endpoint: string, options: RequestInit = {}): Promise<T> {
  await resolveBestBackend();
  const candidates = getBaseCandidates();
  const cleanEndpoint = endpoint.startsWith('/') ? endpoint : `/${endpoint}`;

  const headers: Record<string, string> = {
    Accept: 'application/json',
    ...(options.headers as Record<string, string> || {}),
  };

  if (!(options.body instanceof FormData) && !headers['Content-Type']) {
    headers['Content-Type'] = 'application/json';
  }

  const token = await getStoredToken();
  if (token && !headers['Authorization']) {
    headers['Authorization'] = `Bearer ${token}`;
  }

  let lastNetworkError: any = null;
  let lastAppError: Error | null = null;

  for (let i = 0; i < candidates.length; i++) {
    const baseUrl = candidates[i];
    const url = `${baseUrl}${cleanEndpoint}`;

    let response: Response;
    try {
      const controller = new AbortController();
      const timeoutMs = baseUrl === `${LOCAL_LAN_URL}/api` || baseUrl === `${EMULATOR_URL}/api` ? 3500 : 10000;
      const timeoutId = setTimeout(() => controller.abort(), timeoutMs);

      response = await fetch(url, {
        ...options,
        headers,
        signal: controller.signal,
      });
      clearTimeout(timeoutId);
    } catch (netErr: any) {
      lastNetworkError = netErr;
      if (i < candidates.length - 1) continue;
      throw lastAppError || lastNetworkError || new Error('Network error. Could not connect to server.');
    }

    const data = await response.json().catch(() => ({}));

    // Retry next candidate only when hitting an old deployment (404 route missing), bootup (502+), or stale container 401
    if ((response.status === 404 || response.status >= 502) && i < candidates.length - 1) {
      lastAppError = new Error(data.error || data.message || `Request failed with status ${response.status}`);
      continue;
    }

    if (!response.ok) {
      if (response.status === 401 && (data.error?.includes('not found') || data.message?.includes('not found')) && i < candidates.length - 1) {
        lastAppError = new Error(data.error || data.message);
        continue;
      }
      const errorMsg = data.error || data.message || `Request failed with status ${response.status}`;
      throw new Error(errorMsg);
    }

    preferredBaseUrl = baseUrl;
    return data as T;
  }

  throw lastAppError || lastNetworkError || new Error('Network error. Could not connect to server.');
}

export const api = {
  auth: {
    login: async (credentials: { email?: string; phone?: string; password?: string }) => {
      const res = await request('/auth/login', { method: 'POST', body: JSON.stringify(credentials) });
      if (res.token) {
        await setStoredToken(res.token);
        if (res.user) await AsyncStorage.setItem('dukan_customer_user', JSON.stringify(res.user));
      }
      return res;
    },

    register: async (userData: { email?: string; phone?: string; password?: string; full_name: string }) => {
      const res = await request('/auth/register', {
        method: 'POST',
        body: JSON.stringify({ ...userData, role: 'customer' })
      });
      if (res.token) {
        await setStoredToken(res.token);
        if (res.user) await AsyncStorage.setItem('dukan_customer_user', JSON.stringify(res.user));
      }
      return res;
    },

    resetPassword: async (data: { contact: string; newPassword?: string; otp?: string; verificationToken?: string; challengeToken?: string }) => {
      return await request('/auth/reset-password', {
        method: 'POST',
        body: JSON.stringify(data)
      });
    },

    sendOtp: async (data: { email?: string; contact?: string; phone?: string; purpose: 'login' | 'signup' | 'forgot_password'; full_name?: string }) => {
      return await request('/auth/send-otp', {
        method: 'POST',
        body: JSON.stringify(data)
      });
    },

    verifyOtp: async (data: { email?: string; contact?: string; phone?: string; otp: string; purpose: 'login' | 'signup' | 'forgot_password'; challengeToken?: string }) => {
      const res = await request('/auth/verify-otp', {
        method: 'POST',
        body: JSON.stringify(data)
      });
      if (res.token) {
        await setStoredToken(res.token);
        if (res.user) await AsyncStorage.setItem('dukan_customer_user', JSON.stringify(res.user));
      }
      return res;
    },

    google: async (id_token: string) => {
      const res = await request('/auth/google', {
        method: 'POST',
        body: JSON.stringify({ id_token, role: 'customer' })
      });
      if (res.token) {
        await setStoredToken(res.token);
        if (res.user) await AsyncStorage.setItem('dukan_customer_user', JSON.stringify(res.user));
      }
      return res;
    },

    me: () => request('/auth/me'),
    updateProfile: async (data: { full_name?: string; phone?: string; address?: string; latitude?: number; longitude?: number; avatar_url?: string; avatarUrl?: string }) => {
      const res = await request('/auth/profile', {
        method: 'PUT',
        body: JSON.stringify(data)
      });
      if (res?.user) {
        await AsyncStorage.setItem('dukan_customer_user', JSON.stringify(res.user));
      }
      return res;
    },
    deleteAccount: async () => {
      return request('/auth/account', { method: 'DELETE' });
    },
    registerPushToken: async (data: { push_token: string; platform?: string; app_type?: string }) => {
      return request('/auth/push-token', {
        method: 'POST',
        body: JSON.stringify(data),
      });
    },
    resetDatabase: async () => {
      return request('/auth/reset-database', { method: 'POST' });
    },
  },

  stores: {
    list: (params: { lat?: number; lng?: number; radius?: number; category?: string; is_live_open?: boolean } = {}) => {
      const q = new URLSearchParams();
      if (params.lat) q.set('lat', String(params.lat));
      if (params.lng) q.set('lng', String(params.lng));
      if (params.radius) q.set('radius', String(params.radius));
      if (params.category && params.category !== 'All') q.set('category', params.category);
      if (params.is_live_open !== undefined) q.set('is_live_open', String(params.is_live_open));
      return request(`/stores?${q.toString()}`);
    },

    getById: (id: string) => request(`/stores/${id}`),
  },

  products: {
    listByStore: (storeId: string) => request(`/products/store/${storeId}`),
    search: (q: string) => request(`/products/search?q=${encodeURIComponent(q)}`),
  },

  conversations: {
    list: () => request('/conversations'),
    create: (store_id: string) => request('/conversations', { method: 'POST', body: JSON.stringify({ store_id }) }),
    getMessages: (id: string) => request(`/conversations/${id}/messages`),
    sendMessage: (id: string, payload: { text?: string; media_url?: string; media_type?: string }) =>
      request(`/conversations/${id}/messages`, { method: 'POST', body: JSON.stringify(payload) }),
    markSeen: (id: string) =>
      request(`/conversations/${id}/seen`, { method: 'POST' }),
  },

  enquiries: {
    create: (data: { category?: string; query: string; description?: string; budget?: number; latitude?: number; longitude?: number }) =>
      request('/enquiries', { method: 'POST', body: JSON.stringify(data) }),
    listMy: () => request('/enquiries/my'),
    getResponses: (id: string) => request(`/enquiries/${id}/responses`),
  },

  offers: {
    list: () => request('/offers'),
  },

  reviews: {
    listByStore: (storeId: string) => request(`/reviews/store/${storeId}`),
    create: (data: { store_id: string; rating: number; comment?: string }) =>
      request('/reviews', { method: 'POST', body: JSON.stringify(data) }),
  },

  upload: {
    image: async (uriOrBase64: string, folder: string = 'dukan-bari/images', existingUrl?: string | null) => {
      if (uriOrBase64.startsWith('data:image') || (uriOrBase64.length > 500 && !uriOrBase64.startsWith('http') && !uriOrBase64.startsWith('file:') && !uriOrBase64.startsWith('blob:'))) {
        return request<{ success: boolean; url: string; publicId: string }>('/upload/image', {
          method: 'POST',
          body: JSON.stringify({ image: uriOrBase64, folder, existing_url: existingUrl || undefined }),
        });
      }

      const formData = new FormData();
      if (Platform.OS === 'web') {
        const res = await fetch(uriOrBase64);
        const blob = await res.blob();
        formData.append('file', blob, `img_${Date.now()}.jpg`);
      } else {
        const filename = uriOrBase64.split('/').pop() || `img_${Date.now()}.jpg`;
        const match = /\.(\w+)$/.exec(filename);
        const type = match ? `image/${match[1]}` : 'image/jpeg';
        formData.append('file', {
          uri: uriOrBase64,
          name: filename,
          type,
        } as any);
      }
      formData.append('folder', folder);
      if (existingUrl) {
        formData.append('existing_url', existingUrl);
      }
      return request<{ success: boolean; url: string; publicId: string }>('/upload/image', {
        method: 'POST',
        body: formData,
      });
    },
  },
};

export default api;

