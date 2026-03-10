import {
  Users, Globe, Megaphone, MessageSquare,
 AlertTriangle, CheckCircle, Activity,
  Send, Bot
} from 'lucide-react';
import { useAppStore } from '../store/appStore';

interface StatCardProps {
  label: string;
  value: number | string;
  sub?: string;
  icon: React.ElementType;
  color: string;
  bgColor: string;
}

function StatCard({ label, value, sub, icon: Icon, color, bgColor }: StatCardProps) {
  return (
    <div className="od-card flex items-start gap-3">
      <div className={`w-9 h-9 rounded-lg flex items-center justify-center flex-shrink-0 ${bgColor}`}>
        <Icon size={18} className={color} />
      </div>
      <div className="min-w-0">
        <div className={`text-2xl font-bold ${color}`}>{value}</div>
        <div className="text-xs text-od-text2 truncate">{label}</div>
        {sub && <div className="text-xs text-od-text2 mt-0.5 opacity-70">{sub}</div>}
      </div>
    </div>
  );
}

export default function Dashboard() {
  const { stats, accounts, campaigns, chats, setActivePage } = useAppStore();

  const runningCampaigns = campaigns.filter(c => c.status === 'running');
  const activeChats = chats.filter(c => c.aiActive);

  return (
    <div className="flex-1 overflow-y-auto p-6 page-transition">
      {/* Header */}
      <div className="mb-6">
        <h1 className="text-xl font-bold text-od-white">Дашборд</h1>
        <p className="text-sm text-od-text2 mt-0.5">Общая статистика и состояние системы</p>
      </div>

      {/* Stats grid */}
      <div className="grid grid-cols-2 xl:grid-cols-4 gap-3 mb-6">
        <StatCard label="Активных аккаунтов" value={`${stats.activeAccounts}/${stats.totalAccounts}`}
          sub={`${stats.bannedAccounts} забанено`}
          icon={Users} color="text-od-blue" bgColor="bg-od-blue/10" />
        <StatCard label="Отправлено сегодня" value={stats.totalSentToday}
          sub="сообщений за сутки"
          icon={Send} color="text-od-green" bgColor="bg-od-green/10" />
        <StatCard label="Активных диалогов" value={stats.activeDialogs}
          sub={`${stats.totalReplies} ответов получено`}
          icon={MessageSquare} color="text-od-purple" bgColor="bg-od-purple/10" />
        <StatCard label="Рабочих прокси" value={`${stats.workingProxies}/${stats.totalProxies}`}
          sub="SOCKS5 / HTTP"
          icon={Globe} color="text-od-cyan" bgColor="bg-od-cyan/10" />
      </div>

      {/* Two columns */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">

        {/* Active campaigns */}
        <div className="od-card">
          <div className="od-section-title">
            <Megaphone size={16} className="text-od-orange" />
            Активные кампании
          </div>
          {runningCampaigns.length === 0 ? (
            <div className="text-center py-6 text-od-text2 text-sm">
              <Activity size={28} className="mx-auto mb-2 opacity-30" />
              Нет активных кампаний
            </div>
          ) : (
            <div className="space-y-3">
              {runningCampaigns.map(c => {
                const pct = c.totalTargets > 0 ? Math.round((c.sentCount / c.totalTargets) * 100) : 0;
                return (
                  <div key={c.id} className="bg-od-bg2 rounded-lg p-3">
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-sm font-medium text-od-white truncate mr-2">{c.name}</span>
                      <span className="od-badge bg-od-green/15 text-od-green flex-shrink-0">
                        <span className="status-dot bg-od-green animate-pulse-slow" />
                        Запущена
                      </span>
                    </div>
                    <div className="flex items-center gap-3 text-xs text-od-text2 mb-2">
                      <span>{c.sentCount} / {c.totalTargets} отправлено</span>
                      <span className="text-od-green">{c.repliedCount} ответов</span>
                    </div>
                    <div className="w-full bg-od-bg h-1.5 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-od-blue rounded-full transition-all duration-500"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                    <div className="text-right text-xs text-od-text2 mt-1">{pct}%</div>
                  </div>
                );
              })}
            </div>
          )}
          <button className="od-btn-ghost w-full mt-3 justify-center text-xs" onClick={() => setActivePage('campaigns')}>
            Все кампании →
          </button>
        </div>

        {/* Account statuses */}
        <div className="od-card">
          <div className="od-section-title">
            <Users size={16} className="text-od-blue" />
            Статус аккаунтов
          </div>
          <div className="space-y-2">
            {accounts.map(acc => {
              const statusMap: Record<string, { label: string; color: string; dot: string }> = {
                active:        { label: 'Активен',    color: 'text-od-green',  dot: 'bg-od-green' },
                warming:       { label: 'Прогрев',    color: 'text-od-yellow', dot: 'bg-od-yellow' },
                spamblock:     { label: 'Спам-блок',  color: 'text-od-orange', dot: 'bg-od-orange' },
                banned:        { label: 'Забанен',    color: 'text-od-red',    dot: 'bg-od-red' },
                offline:       { label: 'Офлайн',     color: 'text-od-text2',  dot: 'bg-od-text2' },
                auth_required: { label: 'Нужна авт.', color: 'text-od-purple', dot: 'bg-od-purple' },
              };
              const s = statusMap[acc.status] || statusMap.offline;
              const pct = acc.dailyLimit > 0 ? Math.round((acc.sentToday / acc.dailyLimit) * 100) : 0;

              return (
                <div key={acc.id} className="flex items-center gap-3 py-2 border-b border-od-border/50 last:border-0">
                  <div className={`status-dot ${s.dot} ${acc.status === 'active' ? 'animate-pulse-slow' : ''}`} />
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between">
                      <span className="text-sm text-od-text truncate">{acc.firstName || acc.phone}</span>
                      <span className={`text-xs ${s.color}`}>{s.label}</span>
                    </div>
                    {acc.status === 'active' && (
                      <div className="flex items-center gap-2 mt-1">
                        <div className="flex-1 bg-od-bg h-1 rounded-full overflow-hidden">
                          <div className="h-full bg-od-blue/60 rounded-full" style={{ width: `${pct}%` }} />
                        </div>
                        <span className="text-xs text-od-text2 flex-shrink-0">{acc.sentToday}/{acc.dailyLimit}</span>
                      </div>
                    )}
                    {acc.status === 'warming' && (
                      <div className="text-xs text-od-text2 mt-0.5">День прогрева: {acc.warmingDay}</div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
          <button className="od-btn-ghost w-full mt-3 justify-center text-xs" onClick={() => setActivePage('accounts')}>
            Управление аккаунтами →
          </button>
        </div>

        {/* AI Dialogs */}
        <div className="od-card">
          <div className="od-section-title">
            <Bot size={16} className="text-od-purple" />
            AI-диалоги
          </div>
          {activeChats.length === 0 ? (
            <div className="text-center py-6 text-od-text2 text-sm">
              <Bot size={28} className="mx-auto mb-2 opacity-30" />
              Нет активных AI-диалогов
            </div>
          ) : (
            <div className="space-y-2">
              {activeChats.map(chat => (
                <div key={chat.id} className="flex items-center gap-3 py-2 border-b border-od-border/50 last:border-0">
                  <div className="w-8 h-8 rounded-full bg-od-purple/20 flex items-center justify-center flex-shrink-0">
                    <span className="text-xs font-medium text-od-purple">
                      {(chat.firstName || chat.username || '?').charAt(0).toUpperCase()}
                    </span>
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between">
                      <span className="text-sm text-od-text truncate">
                        {chat.firstName || chat.username}
                      </span>
                      {chat.unreadCount > 0 && (
                        <span className="bg-od-blue text-od-bg text-xs font-bold rounded-full w-5 h-5 flex items-center justify-center flex-shrink-0">
                          {chat.unreadCount}
                        </span>
                      )}
                    </div>
                    <div className="text-xs text-od-text2 truncate">{chat.lastMessage}</div>
                  </div>
                </div>
              ))}
            </div>
          )}
          <button className="od-btn-ghost w-full mt-3 justify-center text-xs" onClick={() => setActivePage('chats')}>
            Открыть чаты →
          </button>
        </div>

        {/* Quick tips */}
        <div className="od-card">
          <div className="od-section-title">
            <AlertTriangle size={16} className="text-od-yellow" />
            Анти-бан напоминания
          </div>
          <div className="space-y-2.5">
            {[
              { ok: true,  text: 'Каждому аккаунту назначен уникальный прокси' },
              { ok: true,  text: 'Задержки между сообщениями: 45–120 сек' },
              { ok: false, text: 'Аккаунт a3 в спам-блоке — приостановите рассылку' },
              { ok: false, text: 'Аккаунт a4 забанен — замените или удалите' },
              { ok: true,  text: 'Спинтакс активен — сообщения уникализируются' },
              { ok: true,  text: 'Имитация набора текста включена' },
            ].map((tip, i) => (
              <div key={i} className="flex items-start gap-2 text-sm">
                {tip.ok
                  ? <CheckCircle size={14} className="text-od-green flex-shrink-0 mt-0.5" />
                  : <AlertTriangle size={14} className="text-od-yellow flex-shrink-0 mt-0.5" />
                }
                <span className={tip.ok ? 'text-od-text2' : 'text-od-yellow'}>{tip.text}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
