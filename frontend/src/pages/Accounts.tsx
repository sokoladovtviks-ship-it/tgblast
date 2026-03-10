import { useState } from 'react';
import {
  Plus, Trash2, RefreshCw, Shield, Smartphone,
  CheckCircle, AlertTriangle, XCircle, Clock, WifiOff, Key,
  Loader2, Hash, FileText, Copy, Check
} from 'lucide-react';
import { useAppStore } from '../store/appStore';
import { accountsApi } from '../api/client';
import type { AccountStatus } from '../types';

const statusConfig: Record<AccountStatus, { label: string; color: string; dot: string; icon: React.ElementType }> = {
  active:        { label: 'Активен',    color: 'text-od-green',  dot: 'bg-od-green',  icon: CheckCircle },
  warming:       { label: 'Прогрев',    color: 'text-od-yellow', dot: 'bg-od-yellow', icon: Clock },
  spamblock:     { label: 'Спам-блок',  color: 'text-od-orange', dot: 'bg-od-orange', icon: AlertTriangle },
  banned:        { label: 'Забанен',    color: 'text-od-red',    dot: 'bg-od-red',    icon: XCircle },
  offline:       { label: 'Офлайн',     color: 'text-od-text2',  dot: 'bg-od-text2',  icon: WifiOff },
  auth_required: { label: 'Нужна авт.', color: 'text-od-purple', dot: 'bg-od-purple', icon: Key },
};

// ─── Session String Tab ───────────────────────────────────────────────────────

function SessionStringTab({ onClose }: { onClose: () => void }) {
  const [sessionString, setSessionString] = useState('');
  const [selectedProxy, setSelectedProxy] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [copied, setCopied] = useState(false);

  const { loadAccounts, proxies } = useAppStore();

  const SCRIPT_EXAMPLE = `from telethon.sync import TelegramClient
from telethon.sessions import StringSession

api_id   = ВАШ_API_ID      # с my.telegram.org
api_hash = "ВАШ_API_HASH"

with TelegramClient(StringSession(), api_id, api_hash) as client:
    client.start()
    print(client.session.save())  # скопируй эту строку`;

  const handleCopyScript = () => {
    navigator.clipboard.writeText(SCRIPT_EXAMPLE);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleImport = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = sessionString.trim();
    if (!trimmed) return;
    if (trimmed.length < 50) {
      setError('Session string слишком короткая. Проверьте что скопировали полностью.');
      return;
    }
    setError('');
    setLoading(true);
    try {
      const result = await accountsApi.importSession({
        session_string: trimmed,
        proxy_id: selectedProxy || undefined,
      });
      if (result.success) {
        await loadAccounts();
        onClose();
      } else {
        setError(result.error || 'Не удалось подключить аккаунт. Проверьте session string.');
      }
    } catch (err: any) {
      setError(err.message || 'Ошибка соединения с бэкендом');
    } finally {
      setLoading(false);
    }
  };

  const isValidLength = sessionString.trim().length >= 50;

  return (
    <form onSubmit={handleImport} className="space-y-4">
      {/* Error */}
      {error && (
        <div className="bg-od-red/10 border border-od-red/30 rounded-lg p-3 text-sm text-od-red flex items-start gap-2">
          <XCircle size={15} className="mt-0.5 flex-shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Session string input */}
      <div>
        <label className="od-label">Session String</label>
        <textarea
          className="od-input font-mono text-xs resize-none leading-relaxed"
          rows={4}
          placeholder="1ApWapzMBu2V7ToE4pNKfuXSpWasCDMUk5ornFPNZGTl7fnGIdVS_M1oTVHD..."
          value={sessionString}
          onChange={e => setSessionString(e.target.value)}
          disabled={loading}
          autoFocus
        />
        <div className="flex items-center justify-between mt-1.5">
          <p className="text-xs text-od-text2">
            Строка начинается с <code className="text-od-blue bg-od-bg3 px-1 rounded">1Apwa...</code> или <code className="text-od-blue bg-od-bg3 px-1 rounded">BQEA...</code>
          </p>
          {sessionString.trim().length > 0 && (
            <span className={`text-xs ${isValidLength ? 'text-od-green' : 'text-od-orange'}`}>
              {sessionString.trim().length} символов {isValidLength ? '✓' : '(мало)'}
            </span>
          )}
        </div>
      </div>

      {/* Proxy */}
      <div>
        <label className="od-label">Прокси (рекомендуется)</label>
        <select
          className="od-input"
          value={selectedProxy}
          onChange={e => setSelectedProxy(e.target.value)}
          disabled={loading}
        >
          <option value="">— Без прокси (не рекомендуется) —</option>
          {proxies.filter(p => !p.assignedAccountId).map(p => (
            <option key={p.id} value={p.id}>
              {p.type.toUpperCase()} {p.host}:{p.port} {p.country ? `(${p.country})` : ''}
            </option>
          ))}
        </select>
      </div>

      {/* How to get session string */}
      <details className="group">
        <summary className="text-xs text-od-blue cursor-pointer select-none hover:text-od-blue/80 flex items-center gap-1.5">
          <Hash size={12} />
          Как получить session string?
        </summary>
        <div className="mt-2 bg-od-bg rounded-lg p-3 border border-od-border">
          <p className="text-xs text-od-text2 mb-2">
            Запусти этот Python-скрипт один раз на своём компьютере:
          </p>
          <div className="relative">
            <pre className="text-xs text-od-green bg-od-bg3 rounded p-3 overflow-x-auto leading-relaxed font-mono whitespace-pre-wrap break-all">
              {SCRIPT_EXAMPLE}
            </pre>
            <button
              type="button"
              onClick={handleCopyScript}
              className="absolute top-2 right-2 od-btn-ghost p-1.5 rounded text-od-text2 hover:text-od-text"
              title="Скопировать"
            >
              {copied ? <Check size={12} className="text-od-green" /> : <Copy size={12} />}
            </button>
          </div>
          <p className="text-xs text-od-text2 mt-2">
            Или купи аккаунты с готовой session string на <span className="text-od-blue">lolz.guru</span>, <span className="text-od-blue">accs.market</span> и других маркетплейсах.
          </p>
        </div>
      </details>

      {/* Buttons */}
      <div className="flex gap-2 pt-1">
        <button type="button" onClick={onClose} className="od-btn-secondary flex-1 justify-center" disabled={loading}>
          Отмена
        </button>
        <button
          type="submit"
          className="od-btn-primary flex-1 justify-center"
          disabled={loading || !isValidLength}
        >
          {loading ? (
            <><Loader2 size={14} className="animate-spin" /> Проверка...</>
          ) : (
            <><Check size={14} /> Подключить</>
          )}
        </button>
      </div>
    </form>
  );
}

// ─── Phone + SMS Tab ──────────────────────────────────────────────────────────

function PhoneSmsTab({ onClose }: { onClose: () => void }) {
  const [step, setStep] = useState<'phone' | 'code' | '2fa'>('phone');
  const [phone, setPhone] = useState('');
  const [code, setCode] = useState('');
  const [password2fa, setPassword2fa] = useState('');
  const [selectedProxy, setSelectedProxy] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [phoneCodeHash, setPhoneCodeHash] = useState('');
  const [sessionString, setSessionString] = useState('');

  const { loadAccounts, proxies } = useAppStore();

  const handleSubmitPhone = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!phone.trim()) return;
    setError('');
    setLoading(true);
    try {
      const result = await accountsApi.sendCode(phone.trim(), selectedProxy || undefined);
      if (result.success) {
        setPhoneCodeHash(result.phone_code_hash);
        setSessionString(result.session_string);
        setStep('code');
      } else {
        setError(result.error || 'Не удалось отправить код. Проверьте номер телефона.');
      }
    } catch (err: any) {
      setError(err.message || 'Ошибка соединения с бэкендом');
    } finally {
      setLoading(false);
    }
  };

  const handleSubmitCode = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!code.trim()) return;
    setError('');
    setLoading(true);
    try {
      const result = await accountsApi.verify({
        phone: phone.trim(),
        code: code.trim(),
        phone_code_hash: phoneCodeHash,
        session_string: sessionString,
        proxy_id: selectedProxy || undefined,
      });
      if (result.success) {
        await loadAccounts();
        onClose();
      } else if (result.needs_2fa) {
        setStep('2fa');
        setError('');
      } else {
        setError(result.error || 'Неверный код. Попробуйте ещё раз.');
      }
    } catch (err: any) {
      setError(err.message || 'Ошибка верификации');
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit2FA = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!password2fa.trim()) return;
    setError('');
    setLoading(true);
    try {
      const result = await accountsApi.verify({
        phone: phone.trim(),
        code: code.trim(),
        phone_code_hash: phoneCodeHash,
        session_string: sessionString,
        proxy_id: selectedProxy || undefined,
        password: password2fa,
      } as any);
      if (result.success) {
        await loadAccounts();
        onClose();
      } else {
        setError(result.error || 'Неверный пароль 2FA');
      }
    } catch (err: any) {
      setError(err.message || 'Ошибка 2FA');
    } finally {
      setLoading(false);
    }
  };

  const handleResend = async () => {
    setError('');
    setCode('');
    setLoading(true);
    try {
      const result = await accountsApi.sendCode(phone.trim(), selectedProxy || undefined);
      if (result.success) {
        setPhoneCodeHash(result.phone_code_hash);
        setSessionString(result.session_string);
      } else {
        setError(result.error || 'Не удалось повторно отправить код');
      }
    } catch (err: any) {
      setError(err.message || 'Ошибка');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-4">
      {/* Steps */}
      <div className="flex items-center gap-2">
        {['Номер', 'Код', '2FA'].map((s, i) => {
          const active = (step === 'phone' && i === 0) || (step === 'code' && i === 1) || (step === '2fa' && i === 2);
          const done = (i === 0 && (step === 'code' || step === '2fa')) || (i === 1 && step === '2fa');
          return (
            <div key={i} className="flex items-center gap-1.5">
              <div className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold
                ${active ? 'bg-od-blue text-od-bg' : done ? 'bg-od-green/20 text-od-green' : 'bg-od-bg3 text-od-text2'}`}>
                {done ? '✓' : i + 1}
              </div>
              <span className={`text-xs ${active ? 'text-od-text' : 'text-od-text2'}`}>{s}</span>
              {i < 2 && <div className="w-6 h-px bg-od-border" />}
            </div>
          );
        })}
      </div>

      {error && (
        <div className="bg-od-red/10 border border-od-red/30 rounded-lg p-3 text-sm text-od-red flex items-start gap-2">
          <XCircle size={15} className="mt-0.5 flex-shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {step === 'phone' && (
        <form onSubmit={handleSubmitPhone} className="space-y-3">
          <div>
            <label className="od-label">Номер телефона</label>
            <input className="od-input" placeholder="+7 900 123-45-67" value={phone}
              onChange={e => setPhone(e.target.value)} autoFocus disabled={loading} />
            <p className="text-xs text-od-text2 mt-1">Telegram отправит код в приложение или по SMS</p>
          </div>
          <div>
            <label className="od-label">Прокси</label>
            <select className="od-input" value={selectedProxy} onChange={e => setSelectedProxy(e.target.value)} disabled={loading}>
              <option value="">— Без прокси —</option>
              {proxies.filter(p => !p.assignedAccountId).map(p => (
                <option key={p.id} value={p.id}>{p.type.toUpperCase()} {p.host}:{p.port}</option>
              ))}
            </select>
          </div>
          <div className="flex gap-2 pt-1">
            <button type="button" onClick={onClose} className="od-btn-secondary flex-1 justify-center" disabled={loading}>Отмена</button>
            <button type="submit" className="od-btn-primary flex-1 justify-center" disabled={loading || !phone.trim()}>
              {loading ? <><Loader2 size={14} className="animate-spin" /> Отправка...</> : 'Отправить код →'}
            </button>
          </div>
        </form>
      )}

      {step === 'code' && (
        <form onSubmit={handleSubmitCode} className="space-y-3">
          <div className="bg-od-blue/10 border border-od-blue/30 rounded-lg p-3 text-sm text-od-blue">
            Код отправлен на <strong>{phone}</strong>. Проверьте Telegram или SMS.
          </div>
          <div>
            <label className="od-label">Код из Telegram</label>
            <input className="od-input text-center text-xl tracking-widest font-mono"
              placeholder="12345" value={code}
              onChange={e => setCode(e.target.value.replace(/\D/g, '').slice(0, 5))}
              maxLength={5} autoFocus disabled={loading} />
          </div>
          <div className="flex gap-2 pt-1">
            <button type="button" onClick={() => { setStep('phone'); setError(''); setCode(''); }}
              className="od-btn-secondary flex-1 justify-center" disabled={loading}>Назад</button>
            <button type="button" onClick={handleResend}
              className="od-btn-ghost flex-1 justify-center text-od-text2" disabled={loading}>
              {loading ? <Loader2 size={14} className="animate-spin" /> : 'Ещё раз'}
            </button>
            <button type="submit" className="od-btn-primary flex-1 justify-center" disabled={loading || code.length < 5}>
              {loading ? <><Loader2 size={14} className="animate-spin" /> Проверка...</> : 'Войти ✓'}
            </button>
          </div>
        </form>
      )}

      {step === '2fa' && (
        <form onSubmit={handleSubmit2FA} className="space-y-3">
          <div className="bg-od-yellow/10 border border-od-yellow/30 rounded-lg p-3 text-sm text-od-yellow">
            <Shield size={14} className="inline mr-1" />
            Включена двухфакторная аутентификация
          </div>
          <div>
            <label className="od-label">Облачный пароль 2FA</label>
            <input type="password" className="od-input" placeholder="Введите пароль Telegram"
              value={password2fa} onChange={e => setPassword2fa(e.target.value)} autoFocus disabled={loading} />
          </div>
          <div className="flex gap-2 pt-1">
            <button type="button" onClick={() => { setStep('code'); setError(''); }}
              className="od-btn-secondary flex-1 justify-center" disabled={loading}>Назад</button>
            <button type="submit" className="od-btn-primary flex-1 justify-center" disabled={loading || !password2fa.trim()}>
              {loading ? <><Loader2 size={14} className="animate-spin" /> Проверка...</> : 'Войти ✓'}
            </button>
          </div>
        </form>
      )}
    </div>
  );
}

// ─── Add Account Modal ────────────────────────────────────────────────────────

function AddAccountModal({ onClose }: { onClose: () => void }) {
  const [activeTab, setActiveTab] = useState<'session' | 'phone'>('session');

  const tabs = [
    { id: 'session' as const, label: 'Session String', icon: FileText, badge: 'Рекомендуется' },
    { id: 'phone' as const, label: 'Номер + SMS', icon: Smartphone, badge: null },
  ];

  return (
    <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 animate-fade-in">
      <div className="bg-od-bg2 border border-od-border rounded-xl w-full max-w-md mx-4 shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between p-5 border-b border-od-border">
          <div className="flex items-center gap-2">
            <Smartphone size={18} className="text-od-blue" />
            <h2 className="font-semibold text-od-white">Добавить аккаунт</h2>
          </div>
          <button onClick={onClose} className="od-btn-ghost p-1.5 rounded-md text-od-text2 hover:text-od-white">✕</button>
        </div>

        {/* Tabs */}
        <div className="flex border-b border-od-border">
          {tabs.map(tab => {
            const Icon = tab.icon;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`flex-1 flex items-center justify-center gap-2 px-4 py-3 text-sm font-medium transition-all relative
                  ${activeTab === tab.id
                    ? 'text-od-blue border-b-2 border-od-blue -mb-px bg-od-blue/5'
                    : 'text-od-text2 hover:text-od-text hover:bg-od-bg4/30'
                  }`}
              >
                <Icon size={14} />
                {tab.label}
                {tab.badge && (
                  <span className="text-[10px] bg-od-green/20 text-od-green px-1.5 py-0.5 rounded-full font-semibold">
                    {tab.badge}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {/* Content */}
        <div className="p-5">
          {activeTab === 'session'
            ? <SessionStringTab onClose={onClose} />
            : <PhoneSmsTab onClose={onClose} />
          }
        </div>
      </div>
    </div>
  );
}

// ─── Main Accounts Page ───────────────────────────────────────────────────────

export default function Accounts() {
  const { accounts, proxies, removeAccount, loadAccounts } = useAppStore();
  const [showAdd, setShowAdd] = useState(false);
  const [filter, setFilter] = useState<AccountStatus | 'all'>('all');
  const [connecting, setConnecting] = useState<string | null>(null);

  const filtered = filter === 'all' ? accounts : accounts.filter(a => a.status === filter);

  const getProxyLabel = (proxyId?: string) => {
    if (!proxyId) return <span className="text-od-red text-xs">Нет прокси</span>;
    const p = proxies.find(x => x.id === proxyId);
    if (!p) return <span className="text-od-text2 text-xs">Не найден</span>;
    return <span className="text-od-text2 text-xs font-mono">{p.host}:{p.port}</span>;
  };

  const handleConnect = async (id: string) => {
    setConnecting(id);
    try {
      await accountsApi.connect(id);
      await loadAccounts();
    } catch (e) {
      console.error(e);
    } finally {
      setConnecting(null);
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Удалить аккаунт? Сессия будет удалена из базы данных.')) return;
    try {
      await accountsApi.delete(id);
      removeAccount(id);
    } catch (e) {
      console.error(e);
    }
  };

  const counts = {
    all: accounts.length,
    active: accounts.filter(a => a.status === 'active').length,
    warming: accounts.filter(a => a.status === 'warming').length,
    spamblock: accounts.filter(a => a.status === 'spamblock').length,
    banned: accounts.filter(a => a.status === 'banned').length,
  };

  return (
    <div className="flex-1 overflow-y-auto p-6 page-transition">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-xl font-bold text-od-white">Аккаунты</h1>
          <p className="text-sm text-od-text2 mt-0.5">Управление Telegram-аккаунтами для рассылки</p>
        </div>
        <div className="flex gap-2">
          <button className="od-btn-ghost" onClick={() => loadAccounts()} title="Обновить">
            <RefreshCw size={14} />
          </button>
          <button className="od-btn-primary" onClick={() => setShowAdd(true)}>
            <Plus size={15} />
            Добавить аккаунт
          </button>
        </div>
      </div>

      {/* Filter tabs */}
      <div className="flex items-center gap-1 mb-4 bg-od-bg2 rounded-lg p-1 w-fit">
        {(['all', 'active', 'warming', 'spamblock', 'banned'] as const).map(f => (
          <button
            key={f}
            onClick={() => setFilter(f)}
            className={`px-3 py-1.5 rounded-md text-xs font-medium transition-all ${
              filter === f ? 'bg-od-bg3 text-od-text shadow-sm' : 'text-od-text2 hover:text-od-text'
            }`}
          >
            {f === 'all' ? 'Все' : statusConfig[f as AccountStatus]?.label}
            <span className="ml-1.5 text-od-text2">{counts[f as keyof typeof counts]}</span>
          </button>
        ))}
      </div>

      {/* Accounts table */}
      <div className="od-card p-0 overflow-hidden">
        {filtered.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-16 text-center">
            <Smartphone size={40} className="text-od-text2/30 mb-3" />
            <p className="text-od-text2 text-sm">Нет аккаунтов</p>
            <p className="text-od-text2/60 text-xs mt-1">
              Нажмите «Добавить аккаунт» и вставьте session string
            </p>
          </div>
        ) : (
          <table className="w-full">
            <thead>
              <tr className="border-b border-od-border">
                <th className="text-left text-xs text-od-text2 uppercase tracking-wider px-4 py-3 font-medium">Аккаунт</th>
                <th className="text-left text-xs text-od-text2 uppercase tracking-wider px-4 py-3 font-medium">Статус</th>
                <th className="text-left text-xs text-od-text2 uppercase tracking-wider px-4 py-3 font-medium">Прокси</th>
                <th className="text-left text-xs text-od-text2 uppercase tracking-wider px-4 py-3 font-medium">Отправлено</th>
                <th className="text-left text-xs text-od-text2 uppercase tracking-wider px-4 py-3 font-medium">Последняя активность</th>
                <th className="px-4 py-3" />
              </tr>
            </thead>
            <tbody>
              {filtered.map((acc, i) => {
                const s = statusConfig[acc.status];
                const StatusIcon = s.icon;
                const pct = acc.dailyLimit > 0 ? Math.round((acc.sentToday / acc.dailyLimit) * 100) : 0;
                return (
                  <tr key={acc.id} className={`border-b border-od-border/50 last:border-0 hover:bg-od-bg4/30 transition-colors ${i % 2 === 0 ? '' : 'bg-od-bg/20'}`}>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2.5">
                        <div className="w-8 h-8 rounded-full bg-od-blue/15 flex items-center justify-center flex-shrink-0">
                          <span className="text-xs font-semibold text-od-blue">
                            {(acc.firstName || acc.phone).charAt(0).toUpperCase()}
                          </span>
                        </div>
                        <div>
                          <div className="text-sm text-od-white font-medium">{acc.firstName || 'Без имени'}</div>
                          <div className="text-xs text-od-text2 font-mono">{acc.phone}</div>
                          {acc.username && <div className="text-xs text-od-blue">@{acc.username}</div>}
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <div className={`flex items-center gap-1.5 ${s.color}`}>
                        <StatusIcon size={13} />
                        <span className="text-xs font-medium">{s.label}</span>
                      </div>
                      {acc.status === 'warming' && (
                        <div className="text-xs text-od-text2 mt-0.5">День {acc.warmingDay}</div>
                      )}
                    </td>
                    <td className="px-4 py-3">{getProxyLabel(acc.proxyId)}</td>
                    <td className="px-4 py-3">
                      <div className="text-sm text-od-text">{acc.sentToday} / {acc.dailyLimit}</div>
                      <div className="w-20 bg-od-bg h-1 rounded-full mt-1 overflow-hidden">
                        <div className={`h-full rounded-full ${pct > 80 ? 'bg-od-orange' : 'bg-od-blue'}`}
                          style={{ width: `${pct}%` }} />
                      </div>
                    </td>
                    <td className="px-4 py-3 text-xs text-od-text2">{acc.lastActive || '—'}</td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-1 justify-end">
                        {(acc.status === 'offline' || acc.status === 'auth_required') && (
                          <button onClick={() => handleConnect(acc.id)} disabled={connecting === acc.id}
                            className="od-btn-ghost p-1.5 rounded-md text-od-blue" title="Переподключить">
                            {connecting === acc.id
                              ? <Loader2 size={13} className="animate-spin" />
                              : <RefreshCw size={13} />}
                          </button>
                        )}
                        <button onClick={() => handleDelete(acc.id)}
                          className="od-btn-ghost p-1.5 rounded-md text-od-text2 hover:text-od-red" title="Удалить">
                          <Trash2 size={13} />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>

      {/* Anti-ban tips */}
      <div className="mt-4 od-card p-4 border-od-yellow/20 bg-od-yellow/5">
        <div className="flex items-center gap-2 mb-2">
          <Shield size={14} className="text-od-yellow" />
          <span className="text-xs font-semibold text-od-yellow">Советы по защите от банов</span>
        </div>
        <ul className="text-xs text-od-text2 space-y-1">
          <li>• Используйте аккаунты старше 30 дней с историей активности</li>
          <li>• Начинайте с 5–10 сообщений в день, увеличивайте постепенно</li>
          <li>• Каждому аккаунту — уникальный резидентный прокси</li>
          <li>• Добавьте аватар и описание к каждому твинку</li>
        </ul>
      </div>

      {showAdd && <AddAccountModal onClose={() => setShowAdd(false)} />}
    </div>
  );
}
