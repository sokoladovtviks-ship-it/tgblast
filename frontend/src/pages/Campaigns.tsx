import { useState } from 'react';
import {
  Plus, Play, Pause, Square, Trash2, Megaphone,
  Clock, Users, MessageSquare, Bot, ChevronDown, ChevronUp, Info
} from 'lucide-react';
import { useAppStore } from '../store/appStore';
import type { Campaign, CampaignStatus } from '../types';

const statusConfig: Record<CampaignStatus, { label: string; color: string; dot: string }> = {
  idle:     { label: 'Ожидание', color: 'text-od-text2',  dot: 'bg-od-text2' },
  running:  { label: 'Запущена', color: 'text-od-green',  dot: 'bg-od-green' },
  paused:   { label: 'Пауза',    color: 'text-od-yellow', dot: 'bg-od-yellow' },
  finished: { label: 'Завершена',color: 'text-od-blue',   dot: 'bg-od-blue' },
  error:    { label: 'Ошибка',   color: 'text-od-red',    dot: 'bg-od-red' },
};



function NewCampaignModal({ onClose }: { onClose: () => void }) {
  const { addCampaign, accounts, prompts } = useAppStore();
  const [form, setForm] = useState({
    name: '',
    messageTemplate: '',
    targetChats: '',
    selectedAccounts: [] as string[],
    delayMin: 45,
    delayMax: 120,
    dailyLimit: 35,
    aiEnabled: false,
    aiPromptId: '',
  });
  const [showSpintaxHelp, setShowSpintaxHelp] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const c: Campaign = {
      id: Date.now().toString(),
      name: form.name,
      status: 'idle',
      messageTemplate: form.messageTemplate,
      targetChats: form.targetChats.split('\n').map(s => s.trim()).filter(Boolean),
      accountIds: form.selectedAccounts,
      delayMin: form.delayMin,
      delayMax: form.delayMax,
      dailyLimitPerAccount: form.dailyLimit,
      aiEnabled: form.aiEnabled,
      aiPromptId: form.aiPromptId || undefined,
      totalTargets: 0,
      sentCount: 0,
      repliedCount: 0,
      errorCount: 0,
      createdAt: new Date().toISOString().split('T')[0],
    };
    addCampaign(c);
    onClose();
  };

  const toggleAccount = (id: string) => {
    setForm(f => ({
      ...f,
      selectedAccounts: f.selectedAccounts.includes(id)
        ? f.selectedAccounts.filter(x => x !== id)
        : [...f.selectedAccounts, id],
    }));
  };

  return (
    <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4">
      <div className="bg-od-bg2 border border-od-border rounded-xl w-full max-w-2xl shadow-2xl max-h-[90vh] flex flex-col">
        <div className="flex items-center justify-between p-5 border-b border-od-border flex-shrink-0">
          <div className="flex items-center gap-2">
            <Megaphone size={18} className="text-od-orange" />
            <h2 className="font-semibold text-od-white">Новая кампания</h2>
          </div>
          <button onClick={onClose} className="od-btn-ghost p-1.5 rounded-md">✕</button>
        </div>

        <form onSubmit={handleSubmit} className="overflow-y-auto flex-1">
          <div className="p-5 space-y-5">
            {/* Name */}
            <div>
              <label className="od-label">Название кампании</label>
              <input className="od-input" placeholder="Рассылка — Мой продукт" value={form.name}
                onChange={e => setForm(f => ({ ...f, name: e.target.value }))} required />
            </div>

            {/* Message template */}
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="od-label mb-0">Текст сообщения</label>
                <button type="button" className="flex items-center gap-1 text-xs text-od-blue hover:text-od-blue/80"
                  onClick={() => setShowSpintaxHelp(!showSpintaxHelp)}>
                  <Info size={11} />
                  Спинтакс
                  {showSpintaxHelp ? <ChevronUp size={11} /> : <ChevronDown size={11} />}
                </button>
              </div>
              {showSpintaxHelp && (
                <div className="mb-2 bg-od-blue/5 border border-od-blue/20 rounded-lg p-3 text-xs text-od-text2">
                  <p className="text-od-blue font-medium mb-1">Синтаксис спинтакса:</p>
                  <p><code className="text-od-cyan">{'{Привет|Здравствуй|Хей}'}</code> — случайный вариант из списка</p>
                  <p className="mt-1"><code className="text-od-cyan">{'{'}{'{name}'}</code> — имя пользователя (если доступно)</p>
                  <p className="mt-1 text-od-green">Пример: <code>{'{Привет|Здравствуй}, {name}! Есть {крутое|отличное} предложение...'}</code></p>
                </div>
              )}
              <textarea
                className="od-textarea h-36 font-mono text-xs"
                placeholder={`{Привет|Здравствуй|Хей}! 👋\n\nЗаметил тебя в чате по теме X. У нас есть {крутой|отличный} продукт...\n\nПодробнее: t.me/myproduct`}
                value={form.messageTemplate}
                onChange={e => setForm(f => ({ ...f, messageTemplate: e.target.value }))}
                required
              />
              <p className="text-xs text-od-text2 mt-1">
                Символов: {form.messageTemplate.length} / 4096
              </p>
            </div>

            {/* Target chats */}
            <div>
              <label className="od-label">Целевые чаты (один на строку)</label>
              <textarea
                className="od-textarea h-24 font-mono text-xs"
                placeholder={'t.me/crypto_chat\nt.me/trading_ru\nhttps://t.me/bitcoin_talk'}
                value={form.targetChats}
                onChange={e => setForm(f => ({ ...f, targetChats: e.target.value }))}
              />
              <p className="text-xs text-od-text2 mt-1">Участники этих чатов будут спарсены и получат рассылку</p>
            </div>

            {/* Accounts */}
            <div>
              <label className="od-label">Аккаунты для рассылки</label>
              <div className="grid grid-cols-2 gap-2">
                {accounts.filter(a => a.status === 'active' || a.status === 'warming').map(acc => (
                  <label key={acc.id} className={`flex items-center gap-2.5 p-2.5 rounded-lg border cursor-pointer transition-all ${
                    form.selectedAccounts.includes(acc.id)
                      ? 'border-od-blue bg-od-blue/10'
                      : 'border-od-border bg-od-bg3 hover:border-od-border/80'
                  }`}>
                    <input type="checkbox" className="hidden" checked={form.selectedAccounts.includes(acc.id)}
                      onChange={() => toggleAccount(acc.id)} />
                    <div className={`w-4 h-4 rounded border flex items-center justify-center flex-shrink-0 ${
                      form.selectedAccounts.includes(acc.id) ? 'bg-od-blue border-od-blue' : 'border-od-border'
                    }`}>
                      {form.selectedAccounts.includes(acc.id) && <span className="text-od-bg text-xs">✓</span>}
                    </div>
                    <div className="min-w-0">
                      <div className="text-xs font-medium text-od-text truncate">{acc.firstName || acc.phone}</div>
                      <div className="text-xs text-od-text2">{acc.status === 'warming' ? `Прогрев: день ${acc.warmingDay}` : `Лимит: ${acc.dailyLimit}/день`}</div>
                    </div>
                  </label>
                ))}
              </div>
              {accounts.filter(a => a.status === 'active' || a.status === 'warming').length === 0 && (
                <p className="text-xs text-od-red">Нет активных аккаунтов. Добавьте аккаунты в разделе "Аккаунты".</p>
              )}
            </div>

            {/* Delays */}
            <div className="grid grid-cols-3 gap-3">
              <div>
                <label className="od-label">Задержка мин. (сек)</label>
                <input type="number" className="od-input" value={form.delayMin} min={10} max={3600}
                  onChange={e => setForm(f => ({ ...f, delayMin: +e.target.value }))} />
              </div>
              <div>
                <label className="od-label">Задержка макс. (сек)</label>
                <input type="number" className="od-input" value={form.delayMax} min={10} max={3600}
                  onChange={e => setForm(f => ({ ...f, delayMax: +e.target.value }))} />
              </div>
              <div>
                <label className="od-label">Лимит/аккаунт/день</label>
                <input type="number" className="od-input" value={form.dailyLimit} min={1} max={50}
                  onChange={e => setForm(f => ({ ...f, dailyLimit: +e.target.value }))} />
              </div>
            </div>

            {/* AI */}
            <div className="bg-od-purple/5 border border-od-purple/20 rounded-lg p-4">
              <div className="flex items-center justify-between mb-3">
                <div className="flex items-center gap-2">
                  <Bot size={15} className="text-od-purple" />
                  <span className="text-sm font-medium text-od-white">AI-поддержка диалогов</span>
                </div>
                <button
                  type="button"
                  onClick={() => setForm(f => ({ ...f, aiEnabled: !f.aiEnabled }))}
                  className={`w-10 h-5 rounded-full transition-all relative ${form.aiEnabled ? 'bg-od-purple' : 'bg-od-bg4'}`}
                >
                  <div className={`w-4 h-4 rounded-full bg-white absolute top-0.5 transition-all ${form.aiEnabled ? 'left-5' : 'left-0.5'}`} />
                </button>
              </div>
              {form.aiEnabled && (
                <div>
                  <label className="od-label">AI Промпт</label>
                  <select className="od-input" value={form.aiPromptId} onChange={e => setForm(f => ({ ...f, aiPromptId: e.target.value }))}>
                    <option value="">— Выбрать промпт —</option>
                    {prompts.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
                  </select>
                  <p className="text-xs text-od-text2 mt-1">Создайте промпт в разделе "AI Промпты"</p>
                </div>
              )}
            </div>
          </div>

          <div className="flex gap-2 p-5 pt-0">
            <button type="button" onClick={onClose} className="od-btn-secondary flex-1 justify-center">Отмена</button>
            <button type="submit" className="od-btn-primary flex-1 justify-center">
              <Megaphone size={14} />
              Создать кампанию
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default function Campaigns() {
  const { campaigns, updateCampaign, removeCampaign } = useAppStore();
  const [showNew, setShowNew] = useState(false);

  const toggleStatus = (c: Campaign) => {
    if (c.status === 'running') updateCampaign(c.id, { status: 'paused' });
    else if (c.status === 'paused' || c.status === 'idle') updateCampaign(c.id, { status: 'running', startedAt: new Date().toISOString() });
  };

  return (
    <div className="flex-1 overflow-y-auto p-6 page-transition">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-xl font-bold text-od-white">Кампании</h1>
          <p className="text-sm text-od-text2 mt-0.5">Управление рассылками и их настройка</p>
        </div>
        <button className="od-btn-primary" onClick={() => setShowNew(true)}>
          <Plus size={15} />
          Новая кампания
        </button>
      </div>

      {campaigns.length === 0 ? (
        <div className="od-card text-center py-16">
          <Megaphone size={40} className="mx-auto mb-3 text-od-text2 opacity-30" />
          <p className="text-od-text2">Нет кампаний. Создайте первую рассылку.</p>
          <button className="od-btn-primary mt-4" onClick={() => setShowNew(true)}>
            <Plus size={14} />
            Создать кампанию
          </button>
        </div>
      ) : (
        <div className="space-y-3">
          {campaigns.map(c => {
            const s = statusConfig[c.status];
            const pct = c.totalTargets > 0 ? Math.round((c.sentCount / c.totalTargets) * 100) : 0;
            return (
              <div key={c.id} className="od-card">
                <div className="flex items-start justify-between gap-4">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-1">
                      <h3 className="font-semibold text-od-white truncate">{c.name}</h3>
                      <span className={`od-badge ${
                        c.status === 'running' ? 'bg-od-green/15 text-od-green' :
                        c.status === 'paused'  ? 'bg-od-yellow/15 text-od-yellow' :
                        c.status === 'error'   ? 'bg-od-red/15 text-od-red' :
                        c.status === 'finished'? 'bg-od-blue/15 text-od-blue' :
                        'bg-od-bg4 text-od-text2'
                      }`}>
                        <span className={`status-dot ${s.dot} ${c.status === 'running' ? 'animate-pulse-slow' : ''}`} />
                        {s.label}
                      </span>
                      {c.aiEnabled && (
                        <span className="od-badge bg-od-purple/15 text-od-purple">
                          <Bot size={10} />
                          AI
                        </span>
                      )}
                    </div>

                    {/* Stats row */}
                    <div className="flex items-center gap-4 text-xs text-od-text2 mb-3">
                      <span className="flex items-center gap-1"><MessageSquare size={11} /> {c.sentCount} отправлено</span>
                      <span className="flex items-center gap-1 text-od-green"><MessageSquare size={11} /> {c.repliedCount} ответов</span>
                      <span className="flex items-center gap-1"><Users size={11} /> {c.totalTargets} целей</span>
                      <span className="flex items-center gap-1"><Clock size={11} /> {c.delayMin}–{c.delayMax}с задержка</span>
                    </div>

                    {/* Progress */}
                    {c.totalTargets > 0 && (
                      <div className="flex items-center gap-2">
                        <div className="flex-1 bg-od-bg h-1.5 rounded-full overflow-hidden">
                          <div className="h-full bg-od-blue rounded-full transition-all" style={{ width: `${pct}%` }} />
                        </div>
                        <span className="text-xs text-od-text2 flex-shrink-0">{pct}%</span>
                      </div>
                    )}

                    {/* Target chats */}
                    <div className="flex flex-wrap gap-1 mt-2">
                      {c.targetChats.slice(0, 3).map((chat, i) => (
                        <span key={i} className="od-badge bg-od-bg text-od-text2 text-xs">{chat}</span>
                      ))}
                      {c.targetChats.length > 3 && (
                        <span className="od-badge bg-od-bg text-od-text2 text-xs">+{c.targetChats.length - 3}</span>
                      )}
                    </div>
                  </div>

                  {/* Actions */}
                  <div className="flex items-center gap-1 flex-shrink-0">
                    {(c.status === 'idle' || c.status === 'paused' || c.status === 'running') && (
                      <button
                        className={c.status === 'running' ? 'od-btn-secondary p-2' : 'od-btn-success p-2'}
                        onClick={() => toggleStatus(c)}
                        title={c.status === 'running' ? 'Пауза' : 'Запустить'}
                      >
                        {c.status === 'running' ? <Pause size={14} /> : <Play size={14} />}
                      </button>
                    )}
                    {c.status === 'running' && (
                      <button className="od-btn-danger p-2" onClick={() => updateCampaign(c.id, { status: 'idle' })} title="Остановить">
                        <Square size={14} />
                      </button>
                    )}
                    <button className="od-btn-ghost p-2 hover:text-od-red" onClick={() => removeCampaign(c.id)} title="Удалить">
                      <Trash2 size={14} />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {showNew && <NewCampaignModal onClose={() => setShowNew(false)} />}
    </div>
  );
}
