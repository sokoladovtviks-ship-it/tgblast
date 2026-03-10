import { create } from 'zustand';
import type {
  Account, Proxy, Campaign, AiPrompt, Chat,
  AppSettings, DashboardStats
} from '../types';
import {
  accountsApi, proxiesApi, campaignsApi, aiPromptsApi,
  chatsApi, settingsApi, healthApi
} from '../api/client';

// ─── Helpers ──────────────────────────────────────────────────────────────────

function mapAccount(r: any): Account {
  return {
    id: r.id, phone: r.phone, username: r.username,
    firstName: r.first_name, lastName: r.last_name,
    status: r.status || 'warming',
    proxyId: r.proxy_id,
    sentToday: r.sent_today || 0,
    dailyLimit: r.daily_limit || 15,
    warmingDay: r.warming_day || 1,
    sessionString: r.session_string,
    lastActive: r.last_active || '',
    createdAt: r.created_at || '',
  };
}

function mapProxy(r: any): Proxy {
  return {
    id: r.id, type: r.type, host: r.host, port: r.port,
    username: r.username, password: r.password,
    status: r.status || 'unused',
    ping: r.ping || 0,
    country: r.country,
    assignedAccountId: r.assigned_account_id,
    createdAt: r.created_at || '',
  };
}

function mapCampaign(r: any): Campaign {
  return {
    id: r.id, name: r.name, status: r.status || 'idle',
    messageTemplate: r.message_template,
    targetChats: Array.isArray(r.target_chats) ? r.target_chats : [],
    accountIds: Array.isArray(r.account_ids) ? r.account_ids : [],
    delayMin: r.delay_min || 45, delayMax: r.delay_max || 120,
    dailyLimitPerAccount: r.daily_limit_per_account || 35,
    aiEnabled: !!r.ai_enabled, aiPromptId: r.ai_prompt_id,
    totalTargets: r.total_targets || 0, sentCount: r.sent_count || 0,
    repliedCount: r.replied_count || 0, errorCount: r.error_count || 0,
    createdAt: r.created_at || '', startedAt: r.started_at, finishedAt: r.finished_at,
  };
}

function mapPrompt(r: any): AiPrompt {
  return {
    id: r.id, name: r.name, systemPrompt: r.system_prompt,
    model: r.model || 'gpt-4o-mini',
    temperature: r.temperature ?? 0.8,
    maxTokens: r.max_tokens || 300,
    contextMessages: r.context_messages || 10,
    stopToken: r.stop_token || '[STOP_AI]',
    createdAt: r.created_at || '', updatedAt: r.updated_at || '',
  };
}

function mapChat(r: any): Chat {
  return {
    id: r.id, accountId: r.account_id, userId: r.user_id,
    username: r.username, firstName: r.first_name,
    aiActive: !!r.ai_active, aiStopped: !!r.ai_stopped,
    campaignId: r.campaign_id,
    unreadCount: r.unread_count || 0,
    lastMessage: r.last_message || '',
    lastMessageAt: r.last_message_at || '',
    messages: [],
    accountName: r.account_name,
  };
}

// ─── Store ────────────────────────────────────────────────────────────────────
interface AppState {
  accounts: Account[];
  proxies: Proxy[];
  campaigns: Campaign[];
  prompts: AiPrompt[];
  chats: Chat[];
  stats: DashboardStats;
  settings: AppSettings;

  activePage: string;
  selectedChatId: string | null;
  backendConnected: boolean;
  isLoading: boolean;

  // Navigation
  setActivePage: (page: string) => void;
  setSelectedChatId: (id: string | null) => void;

  // Backend connection
  checkBackend: () => Promise<void>;

  // Data loading
  loadAll: () => Promise<void>;
  loadStats: () => Promise<void>;
  loadAccounts: () => Promise<void>;
  loadProxies: () => Promise<void>;
  loadCampaigns: () => Promise<void>;
  loadPrompts: () => Promise<void>;
  loadChats: () => Promise<void>;
  loadChatMessages: (chatId: string) => Promise<void>;

  // Account actions
  addAccount: (acc: Account) => void;
  updateAccount: (id: string, updates: Partial<Account>) => void;
  removeAccount: (id: string) => void;
  deleteAccount: (id: string) => Promise<void>;

  // Proxy actions
  addProxy: (proxy: Proxy) => void;
  updateProxy: (id: string, updates: Partial<Proxy>) => void;
  removeProxy: (id: string) => void;
  checkProxy: (id: string) => Promise<void>;

  // Campaign actions
  addCampaign: (c: Campaign) => void;
  updateCampaign: (id: string, updates: Partial<Campaign>) => void;
  removeCampaign: (id: string) => void;
  startCampaign: (id: string) => Promise<void>;
  pauseCampaign: (id: string) => Promise<void>;
  stopCampaign: (id: string) => Promise<void>;
  deleteCampaign: (id: string) => Promise<void>;

  // Prompt actions
  addPrompt: (p: AiPrompt) => void;
  updatePrompt: (id: string, updates: Partial<AiPrompt>) => void;
  removePrompt: (id: string) => void;

  // Chat actions
  sendMessage: (chatId: string, text: string) => Promise<void>;
  toggleAi: (chatId: string) => Promise<void>;

  // Settings
  updateSettings: (updates: Partial<AppSettings>) => void;
  saveSettings: (updates: Partial<AppSettings>) => Promise<void>;
  loadSettings: () => Promise<void>;
}

export const useAppStore = create<AppState>((set, get) => ({
  accounts: [],
  proxies: [],
  campaigns: [],
  prompts: [],
  chats: [],
  stats: {
    totalAccounts: 0, activeAccounts: 0, bannedAccounts: 0,
    totalSentToday: 0, totalReplies: 0, activeDialogs: 0,
    activeCampaigns: 0, totalProxies: 0, workingProxies: 0,
  },
  settings: {
    openaiApiKey: '',
    openaiBaseUrl: 'https://api.openai.com/v1',
    defaultModel: 'gpt-4o-mini',
    backendUrl: 'http://localhost:8765',
    theme: 'dark',
    language: 'ru',
    autoStartBackend: true,
    notificationsEnabled: true,
  },
  activePage: 'dashboard',
  selectedChatId: null,
  backendConnected: false,
  isLoading: false,

  setActivePage: (page) => set({ activePage: page }),
  setSelectedChatId: (id) => set({ selectedChatId: id }),

  checkBackend: async () => {
    try {
      await healthApi.check();
      set({ backendConnected: true });
    } catch {
      set({ backendConnected: false });
    }
  },

  loadAll: async () => {
    set({ isLoading: true });
    try {
      await Promise.all([
        get().loadStats(),
        get().loadAccounts(),
        get().loadProxies(),
        get().loadCampaigns(),
        get().loadPrompts(),
        get().loadChats(),
        get().loadSettings(),
      ]);
    } finally {
      set({ isLoading: false });
    }
  },

  loadStats: async () => {
    try {
      const data = await settingsApi.stats();
      set({
        stats: {
          totalAccounts: data.accounts.total,
          activeAccounts: data.accounts.active,
          bannedAccounts: data.accounts.banned,
          totalSentToday: data.messages.sent_today,
          totalReplies: data.dialogs.unread,
          activeDialogs: data.dialogs.active,
          activeCampaigns: data.running_campaigns?.length || 0,
          totalProxies: data.proxies.total,
          workingProxies: data.proxies.ok,
        },
      });
    } catch (e) {
      console.warn('loadStats failed:', e);
    }
  },

  loadAccounts: async () => {
    try {
      const data = await accountsApi.list();
      set({ accounts: data.map(mapAccount) });
    } catch (e) {
      console.warn('loadAccounts failed:', e);
    }
  },

  loadProxies: async () => {
    try {
      const data = await proxiesApi.list();
      set({ proxies: data.map(mapProxy) });
    } catch (e) {
      console.warn('loadProxies failed:', e);
    }
  },

  loadCampaigns: async () => {
    try {
      const data = await campaignsApi.list();
      set({ campaigns: data.map(mapCampaign) });
    } catch (e) {
      console.warn('loadCampaigns failed:', e);
    }
  },

  loadPrompts: async () => {
    try {
      const data = await aiPromptsApi.list();
      set({ prompts: data.map(mapPrompt) });
    } catch (e) {
      console.warn('loadPrompts failed:', e);
    }
  },

  loadChats: async () => {
    try {
      const data = await chatsApi.list();
      set({ chats: data.map(mapChat) });
    } catch (e) {
      console.warn('loadChats failed:', e);
    }
  },

  loadChatMessages: async (chatId: string) => {
    try {
      const msgs = await chatsApi.messages(chatId);
      set((s) => ({
        chats: s.chats.map((c) =>
          c.id === chatId
            ? {
                ...c,
                unreadCount: 0,
                messages: msgs.map((m: any) => ({
                  id: m.id,
                  role: m.role as 'incoming' | 'outgoing' | 'ai',
                  text: m.text,
                  timestamp: m.timestamp,
                  isRead: !!m.is_read,
                })),
              }
            : c
        ),
      }));
    } catch (e) {
      console.warn('loadChatMessages failed:', e);
    }
  },

  loadSettings: async () => {
    try {
      const data = await settingsApi.get();
      set((s) => ({
        settings: {
          ...s.settings,
          openaiApiKey: data.openai_api_key || '',
          openaiBaseUrl: data.openai_base_url || 'https://api.openai.com/v1',
          defaultModel: data.default_model || 'gpt-4o-mini',
          backendUrl: data.backend_url || 'http://localhost:8765',
          notificationsEnabled: data.notifications_enabled === '1',
        },
      }));
    } catch (e) {
      console.warn('loadSettings failed:', e);
    }
  },

  // ─── Account Actions ────────────────────────────────────────────────────────
  addAccount: (acc) => set((s) => ({ accounts: [...s.accounts, acc] })),
  updateAccount: (id, u) =>
    set((s) => ({ accounts: s.accounts.map((a) => (a.id === id ? { ...a, ...u } : a)) })),
  removeAccount: (id) => set((s) => ({ accounts: s.accounts.filter((a) => a.id !== id) })),
  deleteAccount: async (id) => {
    await accountsApi.delete(id);
    get().removeAccount(id);
  },

  // ─── Proxy Actions ──────────────────────────────────────────────────────────
  addProxy: (proxy) => set((s) => ({ proxies: [...s.proxies, proxy] })),
  updateProxy: (id, u) =>
    set((s) => ({ proxies: s.proxies.map((p) => (p.id === id ? { ...p, ...u } : p)) })),
  removeProxy: (id) => set((s) => ({ proxies: s.proxies.filter((p) => p.id !== id) })),
  checkProxy: async (id) => {
    get().updateProxy(id, { status: 'checking' });
    try {
      const result = await proxiesApi.check(id);
      get().updateProxy(id, { status: result.status, ping: result.ping || 0 });
    } catch {
      get().updateProxy(id, { status: 'error' });
    }
  },

  // ─── Campaign Actions ───────────────────────────────────────────────────────
  addCampaign: (c) => set((s) => ({ campaigns: [...s.campaigns, c] })),
  updateCampaign: (id, u) =>
    set((s) => ({ campaigns: s.campaigns.map((c) => (c.id === id ? { ...c, ...u } : c)) })),
  removeCampaign: (id) => set((s) => ({ campaigns: s.campaigns.filter((c) => c.id !== id) })),
  startCampaign: async (id) => {
    await campaignsApi.start(id);
    get().updateCampaign(id, { status: 'running' });
  },
  pauseCampaign: async (id) => {
    await campaignsApi.pause(id);
    get().updateCampaign(id, { status: 'paused' });
  },
  stopCampaign: async (id) => {
    await campaignsApi.stop(id);
    get().updateCampaign(id, { status: 'idle' });
  },
  deleteCampaign: async (id) => {
    await campaignsApi.delete(id);
    get().removeCampaign(id);
  },

  // ─── Prompt Actions ─────────────────────────────────────────────────────────
  addPrompt: (p) => set((s) => ({ prompts: [...s.prompts, p] })),
  updatePrompt: (id, u) =>
    set((s) => ({ prompts: s.prompts.map((p) => (p.id === id ? { ...p, ...u } : p)) })),
  removePrompt: (id) => set((s) => ({ prompts: s.prompts.filter((p) => p.id !== id) })),

  // ─── Chat Actions ───────────────────────────────────────────────────────────
  sendMessage: async (chatId, text) => {
    const result = await chatsApi.send(chatId, text);
    if (result.success) {
      const now = new Date().toLocaleTimeString('ru', { hour: '2-digit', minute: '2-digit' });
      set((s) => ({
        chats: s.chats.map((c) =>
          c.id === chatId
            ? {
                ...c,
                messages: [
                  ...c.messages,
                  { id: Date.now().toString(), role: 'outgoing' as const, text, timestamp: now, isRead: true },
                ],
                lastMessage: text,
                lastMessageAt: now,
              }
            : c
        ),
      }));
    }
  },

  toggleAi: async (chatId) => {
    const result = await chatsApi.toggleAi(chatId);
    set((s) => ({
      chats: s.chats.map((c) =>
        c.id === chatId ? { ...c, aiActive: result.ai_active } : c
      ),
    }));
  },

  // ─── Settings ───────────────────────────────────────────────────────────────
  updateSettings: (u) => set((s) => ({ settings: { ...s.settings, ...u } })),
  saveSettings: async (updates) => {
    const apiMap: Record<string, string> = {
      openaiApiKey: 'openai_api_key',
      openaiBaseUrl: 'openai_base_url',
      defaultModel: 'default_model',
      backendUrl: 'backend_url',
      notificationsEnabled: 'notifications_enabled',
      autoStartBackend: 'auto_start_backend',
    };
    const payload: Record<string, string> = {};
    for (const [k, v] of Object.entries(updates)) {
      const apiKey = apiMap[k];
      if (apiKey) payload[apiKey] = String(v);
    }
    if (Object.keys(payload).length > 0) {
      await settingsApi.update(payload);
    }
    get().updateSettings(updates);
  },
}));
