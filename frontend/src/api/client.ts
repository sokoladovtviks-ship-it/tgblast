/**
 * TGBlast API client — connects React frontend to FastAPI backend.
 */

// In dev mode, Vite proxies API requests to localhost:8765
// In production (served from FastAPI), BASE_URL is empty (same origin)
const BASE_URL = import.meta.env.DEV ? '' : '';

async function request<T>(
  method: string,
  path: string,
  body?: unknown
): Promise<T> {
  const res = await fetch(`${BASE_URL}${path}`, {
    method,
    headers: { 'Content-Type': 'application/json' },
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });
  if (!res.ok) {
    const err = await res.text();
    throw new Error(`API ${method} ${path} failed: ${res.status} ${err}`);
  }
  return res.json();
}

// ─── Accounts ────────────────────────────────────────────────────────────────

export const accountsApi = {
  list: () => request<any[]>('GET', '/accounts/'),
  sendCode: (phone: string, proxy_id?: string) =>
    request<any>('POST', '/accounts/send-code', { phone, proxy_id }),
  verify: (data: {
    phone: string;
    code: string;
    phone_code_hash: string;
    session_string: string;
    proxy_id?: string;
  }) => request<any>('POST', '/accounts/verify', data),
  connect: (id: string) => request<any>('POST', `/accounts/${id}/connect`),
  check: (id: string) => request<any>('POST', `/accounts/${id}/check`),
  delete: (id: string) => request<any>('DELETE', `/accounts/${id}`),
  assignProxy: (accountId: string, proxyId: string) =>
    request<any>('POST', `/accounts/${accountId}/assign-proxy?proxy_id=${proxyId}`),
  importSession: (data: { session_string: string; proxy_id?: string }) =>
    request<any>('POST', '/accounts/import-session', data),
};

// ─── Proxies ──────────────────────────────────────────────────────────────────

export const proxiesApi = {
  list: () => request<any[]>('GET', '/proxies/'),
  add: (data: { type: string; host: string; port: number; username?: string; password?: string }) =>
    request<any>('POST', '/proxies/', data),
  addBulk: (proxies: string[]) =>
    request<any>('POST', '/proxies/bulk', { proxies }),
  check: (id: string) => request<any>('POST', `/proxies/${id}/check`),
  delete: (id: string) => request<any>('DELETE', `/proxies/${id}`),
};

// ─── Campaigns ────────────────────────────────────────────────────────────────

export const campaignsApi = {
  list: () => request<any[]>('GET', '/campaigns/'),
  create: (data: any) => request<any>('POST', '/campaigns/', data),
  update: (id: string, data: any) => request<any>('PUT', `/campaigns/${id}`, data),
  start: (id: string) => request<any>('POST', `/campaigns/${id}/start`),
  pause: (id: string) => request<any>('POST', `/campaigns/${id}/pause`),
  stop: (id: string) => request<any>('POST', `/campaigns/${id}/stop`),
  delete: (id: string) => request<any>('DELETE', `/campaigns/${id}`),
};

// ─── AI Prompts ───────────────────────────────────────────────────────────────

export const aiPromptsApi = {
  list: () => request<any[]>('GET', '/ai-prompts/'),
  create: (data: any) => request<any>('POST', '/ai-prompts/', data),
  update: (id: string, data: any) => request<any>('PUT', `/ai-prompts/${id}`, data),
  delete: (id: string) => request<any>('DELETE', `/ai-prompts/${id}`),
};

// ─── Chats ────────────────────────────────────────────────────────────────────

export const chatsApi = {
  list: () => request<any[]>('GET', '/chats/'),
  messages: (chatId: string) => request<any[]>('GET', `/chats/${chatId}/messages`),
  send: (chatId: string, text: string) =>
    request<any>('POST', `/chats/${chatId}/send`, { text }),
  toggleAi: (chatId: string) => request<any>('POST', `/chats/${chatId}/toggle-ai`),
  delete: (chatId: string) => request<any>('DELETE', `/chats/${chatId}`),
};

// ─── Parser ───────────────────────────────────────────────────────────────────

export const parserApi = {
  parse: (data: { chat_links: string[]; account_id: string; limit?: number }) =>
    request<any>('POST', '/parser/parse', data),
  users: (chat_link?: string, limit = 500) =>
    request<any[]>('GET', `/parser/users${chat_link ? `?chat_link=${encodeURIComponent(chat_link)}` : `?limit=${limit}`}`),
  stats: () => request<any>('GET', '/parser/stats'),
  clear: (chat_link?: string) =>
    request<any>('DELETE', `/parser/users${chat_link ? `?chat_link=${encodeURIComponent(chat_link)}` : ''}`),
};

// ─── Settings ─────────────────────────────────────────────────────────────────

export const settingsApi = {
  get: () => request<any>('GET', '/settings/'),
  update: (settings: Record<string, string>) =>
    request<any>('PUT', '/settings/', { settings }),
  stats: () => request<any>('GET', '/settings/stats'),
  testAi: (data: { api_key: string; base_url: string; model: string }) =>
    request<any>('POST', '/settings/test-ai', data),
};

// ─── Health ───────────────────────────────────────────────────────────────────

export const healthApi = {
  check: () => request<any>('GET', '/health'),
};
