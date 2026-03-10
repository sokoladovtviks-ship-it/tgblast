// ─── Account ──────────────────────────────────────────────────────────────────
export type AccountStatus = 'active' | 'banned' | 'spamblock' | 'warming' | 'offline' | 'auth_required';

export interface Account {
  id: string;
  phone: string;
  username?: string;
  firstName?: string;
  lastName?: string;
  avatar?: string;
  status: AccountStatus;
  proxyId?: string;
  sentToday: number;
  dailyLimit: number;
  warmingDay: number;      // 0 = not warming
  lastActive?: string;
  sessionFile?: string;
  sessionString?: string;
  createdAt: string;
}

// ─── Proxy ────────────────────────────────────────────────────────────────────
export type ProxyType = 'socks5' | 'socks4' | 'http';
export type ProxyStatus = 'ok' | 'error' | 'checking' | 'unused';

export interface Proxy {
  id: string;
  type: ProxyType;
  host: string;
  port: number;
  username?: string;
  password?: string;
  status: ProxyStatus;
  ping?: number;
  country?: string;
  assignedAccountId?: string;
  createdAt: string;
}

// ─── Campaign ─────────────────────────────────────────────────────────────────
export type CampaignStatus = 'idle' | 'running' | 'paused' | 'finished' | 'error';

export interface Campaign {
  id: string;
  name: string;
  status: CampaignStatus;
  messageTemplate: string;   // supports {spintax|variants}
  targetChats: string[];     // telegram chat links/usernames
  accountIds: string[];
  delayMin: number;          // seconds
  delayMax: number;
  dailyLimitPerAccount: number;
  aiEnabled: boolean;
  aiPromptId?: string;
  totalTargets: number;
  sentCount: number;
  repliedCount: number;
  errorCount: number;
  createdAt: string;
  startedAt?: string;
  finishedAt?: string;
}

// ─── AI Prompt ────────────────────────────────────────────────────────────────
export interface AiPrompt {
  id: string;
  name: string;
  systemPrompt: string;
  model: string;            // e.g. 'gpt-4o-mini'
  temperature: number;
  maxTokens: number;
  contextMessages: number;  // how many previous messages to include
  stopToken: string;        // e.g. '[STOP_AI]'
  createdAt: string;
  updatedAt: string;
}

// ─── Chat / Message ───────────────────────────────────────────────────────────
export type MessageRole = 'outgoing' | 'incoming' | 'ai';

export interface ChatMessage {
  id: string;
  role: MessageRole;
  text: string;
  timestamp: string;
  isRead: boolean;
}

export interface Chat {
  id: string;
  accountId: string;
  userId: string | number;
  username?: string;
  firstName?: string;
  avatar?: string;
  messages: ChatMessage[];
  aiActive: boolean;
  aiStopped?: boolean;
  campaignId?: string;
  lastMessage?: string;
  lastMessageAt?: string;
  unreadCount: number;
  accountName?: string;
}

// ─── Parser ───────────────────────────────────────────────────────────────────
export type ParserStatus = 'idle' | 'running' | 'done' | 'error';

export interface ParserTask {
  id: string;
  chatLinks: string[];
  accountId: string;
  status: ParserStatus;
  totalFound: number;
  filtered: number;
  filterOnlineOnly: boolean;
  filterHasUsername: boolean;
  filterNoBots: boolean;
  results: ParsedUser[];
  createdAt: string;
}

export interface ParsedUser {
  id: string;
  username?: string;
  firstName?: string;
  lastName?: string;
  phone?: string;
  isBot: boolean;
  lastSeen?: string;
}

// ─── App Settings ─────────────────────────────────────────────────────────────
export interface AppSettings {
  openaiApiKey: string;
  openaiBaseUrl: string;
  defaultModel: string;
  backendUrl: string;
  theme: 'dark';
  language: 'ru' | 'en';
  autoStartBackend: boolean;
  notificationsEnabled: boolean;
}

// ─── Dashboard Stats ──────────────────────────────────────────────────────────
export interface DashboardStats {
  totalAccounts: number;
  activeAccounts: number;
  bannedAccounts: number;
  totalSentToday: number;
  totalReplies: number;
  activeDialogs: number;
  activeCampaigns: number;
  totalProxies: number;
  workingProxies: number;
}
