/**
 * Dukan Bari - Unified Node.js Backend API Client
 * Replaces direct client-side Firebase and Supabase calls across Web and Mobile.
 */

const getBaseUrl = () => {
  if (typeof window !== 'undefined') {
    return process.env.NEXT_PUBLIC_BACKEND_URL || 'http://localhost:5000/api';
  }
  return process.env.BACKEND_URL || process.env.NEXT_PUBLIC_BACKEND_URL || 'http://localhost:5000/api';
};

// Retrieve stored JWT token
const getToken = (): string | null => {
  if (typeof window === 'undefined') return null;
  return (
    localStorage.getItem('token') ||
    localStorage.getItem('dukan_bari_jwt') ||
    localStorage.getItem('jwt_token') ||
    null
  );
};

// Generic fetch wrapper with auto-auth and error handling
async function request<T = any>(endpoint: string, options: RequestInit = {}): Promise<T> {
  const baseUrl = getBaseUrl();
  const url = `${baseUrl}${endpoint.startsWith('/') ? endpoint : `/${endpoint}`}`;

  const headers: Record<string, string> = {
    Accept: 'application/json',
    ...(options.headers as Record<string, string> || {}),
  };

  // Only set application/json if not sending FormData (for file uploads)
  if (!(options.body instanceof FormData) && !headers['Content-Type']) {
    headers['Content-Type'] = 'application/json';
  }

  const token = getToken();
  if (token && !headers['Authorization']) {
    headers['Authorization'] = `Bearer ${token}`;
  }

  const response = await fetch(url, {
    ...options,
    headers,
  });

  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    const errorMsg = data.error || data.message || `Request failed with status ${response.status}`;
    throw new Error(errorMsg);
  }

  return data as T;
}

export const api = {
  // Auth API
  auth: {
    login: (credentials: { email?: string; phone?: string; password?: string }) =>
      request('/auth/login', { method: 'POST', body: JSON.stringify(credentials) }),

    register: (userData: {
      email?: string;
      phone?: string;
      password?: string;
      full_name: string;
      role?: 'customer' | 'dukandar';
      store_name?: string;
      category?: string;
      address?: string;
    }) => request('/auth/register', { method: 'POST', body: JSON.stringify(userData) }),

    google: (id_token: string, role?: 'customer' | 'dukandar') =>
      request('/auth/google', { method: 'POST', body: JSON.stringify({ id_token, role }) }),

    me: () => request('/auth/me', { method: 'GET' }),
  },

  // Stores API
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

    create: (storeData: any) => request('/stores', { method: 'POST', body: JSON.stringify(storeData) }),

    update: (id: string, storeData: any) => request(`/stores/${id}`, { method: 'PUT', body: JSON.stringify(storeData) }),

    toggleStatus: (id: string, is_live_open: boolean) =>
      request(`/stores/${id}/status`, { method: 'PATCH', body: JSON.stringify({ is_live_open }) }),
  },

  // Products API
  products: {
    listByStore: (storeId: string) => request(`/products/store/${storeId}`),

    search: (term: string) => request(`/products/search?q=${encodeURIComponent(term)}`),

    create: (productData: any) => request('/products', { method: 'POST', body: JSON.stringify(productData) }),

    update: (id: string, updates: any) => request(`/products/${id}`, { method: 'PUT', body: JSON.stringify(updates) }),

    delete: (id: string) => request(`/products/${id}`, { method: 'DELETE' }),
  },

  // Conversations & Real-Time Chat API
  conversations: {
    list: () => request('/conversations'),

    create: (store_id: string) => request('/conversations', { method: 'POST', body: JSON.stringify({ store_id }) }),

    getMessages: (conversationId: string) => request(`/conversations/${conversationId}/messages`),

    sendMessage: (conversationId: string, payload: { text?: string; media_url?: string; media_type?: string }) =>
      request(`/conversations/${conversationId}/messages`, { method: 'POST', body: JSON.stringify(payload) }),
  },

  // Reverse Enquiries API
  enquiries: {
    create: (data: { category?: string; query: string; description?: string; budget?: number; latitude?: number; longitude?: number; radius_km?: number }) =>
      request('/enquiries', { method: 'POST', body: JSON.stringify(data) }),

    listMy: () => request('/enquiries/my'),

    listNearby: (params: { lat?: number; lng?: number; radius?: number; category?: string } = {}) => {
      const q = new URLSearchParams();
      if (params.lat) q.set('lat', String(params.lat));
      if (params.lng) q.set('lng', String(params.lng));
      if (params.radius) q.set('radius', String(params.radius));
      if (params.category) q.set('category', params.category);
      return request(`/enquiries/nearby?${q.toString()}`);
    },

    submitBid: (enquiryId: string, payload: { message: string; price: number; store_id?: string }) =>
      request(`/enquiries/${enquiryId}/bid`, { method: 'POST', body: JSON.stringify(payload) }),

    getResponses: (enquiryId: string) => request(`/enquiries/${enquiryId}/responses`),
  },

  // Flash Deals & Offers API
  offers: {
    list: () => request('/offers'),

    listByStore: (storeId: string) => request(`/offers/store/${storeId}`),

    create: (offerData: any) => request('/offers', { method: 'POST', body: JSON.stringify(offerData) }),

    delete: (id: string) => request(`/offers/${id}`, { method: 'DELETE' }),
  },

  // Reviews API
  reviews: {
    listByStore: (storeId: string) => request(`/reviews/store/${storeId}`),

    create: (reviewData: { store_id: string; rating: number; comment?: string; photos?: string[] }) =>
      request('/reviews', { method: 'POST', body: JSON.stringify(reviewData) }),
  },

  // Cloudinary Upload API
  upload: {
    uploadImage: async (file: File | Blob, folder = 'dukan-bari/images') => {
      const formData = new FormData();
      formData.append('file', file);
      formData.append('folder', folder);
      return request('/upload/image', { method: 'POST', body: formData });
    },

    uploadVideo: async (file: File | Blob, folder = 'dukan-bari/videos') => {
      const formData = new FormData();
      formData.append('file', file);
      formData.append('folder', folder);
      return request('/upload/video', { method: 'POST', body: formData });
    },
  },
};

export default api;

