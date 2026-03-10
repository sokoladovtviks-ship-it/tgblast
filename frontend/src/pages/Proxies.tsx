import { useState } from 'react';
import { Plus, Trash2, RefreshCw, CheckCircle, XCircle, Clock, Globe, Upload } from 'lucide-react';
import { useAppStore } from '../store/appStore';
import type { Proxy, ProxyType } from '../types';

const statusIcon = {
  ok:       <CheckCircle size={13} className="text-od-green" />,
  error:    <XCircle    size={13} className="text-od-red" />,
  checking: <Clock      size={13} className="text-od-yellow animate-spin" />,
  unused:   <Globe      size={13} className="text-od-text2" />,
};

const countryFlag: Record<string, string> = {
  NL: '🇳🇱', DE: '🇩🇪', RU: '🇷🇺', US: '🇺🇸', FI: '🇫🇮', UA: '🇺🇦',
  GB: '🇬🇧', FR: '🇫🇷', PL: '🇵🇱', TR: '🇹🇷',
};

function AddProxyModal({ onClose }: { onClose: () => void }) {
  const { addProxy } = useAppStore();
  const [form, setForm] = useState({
    type: 'socks5' as ProxyType,
    host: '', port: '1080', username: '', password: '',
  });
  const [bulk, setBulk] = useState('');
  const [tab, setTab] = useState<'single' | 'bulk'>('single');

  const handleSingle = (e: React.FormEvent) => {
    e.preventDefault();
    const p: Proxy = {
      id: Date.now().toString(),
      type: form.type,
      host: form.host.trim(),
      port: parseInt(form.port),
      username: form.username || undefined,
      password: form.password || undefined,
      status: 'checking',
      createdAt: new Date().toISOString().split('T')[0],
    };
    addProxy(p);
    onClose();
  };

  const handleBulk = (e: React.FormEvent) => {
    e.preventDefault();
    const lines = bulk.trim().split('\n').filter(Boolean);
    lines.forEach((line, i) => {
      // Format: host:port:user:pass or host:port
      const parts = line.trim().split(':');
      if (parts.length >= 2) {
        const p: Proxy = {
          id: (Date.now() + i).toString(),
          type: 'socks5',
          host: parts[0],
          port: parseInt(parts[1]),
          username: parts[2] || undefined,
          password: parts[3] || undefined,
          status: 'checking',
          createdAt: new Date().toISOString().split('T')[0],
        };
        addProxy(p);
      }
    });
    onClose();
  };

  return (
    <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50">
      <div className="bg-od-bg2 border border-od-border rounded-xl w-full max-w-md mx-4 shadow-2xl">
        <div className="flex items-center justify-between p-5 border-b border-od-border">
          <div className="flex items-center gap-2">
            <Globe size={18} className="text-od-cyan" />
            <h2 className="font-semibold text-od-white">Добавить прокси</h2>
          </div>
          <button onClick={onClose} className="od-btn-ghost p-1.5 rounded-md">✕</button>
        </div>

        {/* Tabs */}
        <div className="flex border-b border-od-border">
          {(['single', 'bulk'] as const).map(t => (
            <button
              key={t}
              onClick={() => setTab(t)}
              className={`flex-1 py-2.5 text-sm font-medium transition-colors ${
                tab === t ? 'text-od-blue border-b-2 border-od-blue' : 'text-od-text2 hover:text-od-text'
              }`}
            >
              {t === 'single' ? 'Один прокси' : 'Массовый импорт'}
            </button>
          ))}
        </div>

        <div className="p-5">
          {tab === 'single' ? (
            <form onSubmit={handleSingle} className="space-y-3">
              <div>
                <label className="od-label">Тип</label>
                <select className="od-input" value={form.type} onChange={e => setForm(f => ({ ...f, type: e.target.value as ProxyType }))}>
                  <option value="socks5">SOCKS5</option>
                  <option value="socks4">SOCKS4</option>
                  <option value="http">HTTP</option>
                </select>
              </div>
              <div className="grid grid-cols-3 gap-2">
                <div className="col-span-2">
                  <label className="od-label">Хост / IP</label>
                  <input className="od-input" placeholder="185.220.101.45" value={form.host} onChange={e => setForm(f => ({ ...f, host: e.target.value }))} required />
                </div>
                <div>
                  <label className="od-label">Порт</label>
                  <input className="od-input" placeholder="1080" value={form.port} onChange={e => setForm(f => ({ ...f, port: e.target.value }))} required />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="od-label">Логин (опц.)</label>
                  <input className="od-input" placeholder="username" value={form.username} onChange={e => setForm(f => ({ ...f, username: e.target.value }))} />
                </div>
                <div>
                  <label className="od-label">Пароль (опц.)</label>
                  <input className="od-input" type="password" placeholder="password" value={form.password} onChange={e => setForm(f => ({ ...f, password: e.target.value }))} />
                </div>
              </div>
              <div className="flex gap-2 pt-2">
                <button type="button" onClick={onClose} className="od-btn-secondary flex-1 justify-center">Отмена</button>
                <button type="submit" className="od-btn-primary flex-1 justify-center">Добавить</button>
              </div>
            </form>
          ) : (
            <form onSubmit={handleBulk} className="space-y-3">
              <div>
                <label className="od-label">Список прокси (один на строку)</label>
                <textarea
                  className="od-textarea h-40 font-mono text-xs"
                  placeholder={'host:port\nhost:port:user:pass\n185.220.101.45:1080:user:pass\n194.165.16.11:1080'}
                  value={bulk}
                  onChange={e => setBulk(e.target.value)}
                />
                <p className="text-xs text-od-text2 mt-1">Формат: <code className="text-od-cyan">host:port</code> или <code className="text-od-cyan">host:port:user:pass</code></p>
              </div>
              <div className="flex gap-2 pt-2">
                <button type="button" onClick={onClose} className="od-btn-secondary flex-1 justify-center">Отмена</button>
                <button type="submit" className="od-btn-primary flex-1 justify-center">
                  <Upload size={14} />
                  Импортировать
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}

export default function Proxies() {
  const { proxies, accounts, removeProxy, updateProxy } = useAppStore();
  const [showAdd, setShowAdd] = useState(false);

  const getAssignedAccount = (proxyId: string) => {
    return accounts.find(a => a.proxyId === proxyId);
  };

  const stats = {
    total: proxies.length,
    ok: proxies.filter(p => p.status === 'ok').length,
    error: proxies.filter(p => p.status === 'error').length,
    unused: proxies.filter(p => p.status === 'unused').length,
  };

  return (
    <div className="flex-1 overflow-y-auto p-6 page-transition">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-xl font-bold text-od-white">Прокси</h1>
          <p className="text-sm text-od-text2 mt-0.5">Управление прокси-серверами для аккаунтов</p>
        </div>
        <div className="flex items-center gap-2">
          <button className="od-btn-secondary" onClick={() => proxies.forEach(p => updateProxy(p.id, { status: 'checking' }))}>
            <RefreshCw size={14} />
            Проверить все
          </button>
          <button className="od-btn-primary" onClick={() => setShowAdd(true)}>
            <Plus size={15} />
            Добавить прокси
          </button>
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-4 gap-3 mb-5">
        {[
          { label: 'Всего', value: stats.total, color: 'text-od-text' },
          { label: 'Рабочих', value: stats.ok, color: 'text-od-green' },
          { label: 'Ошибка', value: stats.error, color: 'text-od-red' },
          { label: 'Свободных', value: stats.unused, color: 'text-od-text2' },
        ].map(s => (
          <div key={s.label} className="od-card text-center">
            <div className={`text-2xl font-bold ${s.color}`}>{s.value}</div>
            <div className="text-xs text-od-text2 mt-0.5">{s.label}</div>
          </div>
        ))}
      </div>

      {/* Proxy table */}
      <div className="od-card p-0 overflow-hidden">
        <table className="w-full">
          <thead>
            <tr className="border-b border-od-border">
              <th className="text-left text-xs text-od-text2 uppercase tracking-wider px-4 py-3 font-medium">Прокси</th>
              <th className="text-left text-xs text-od-text2 uppercase tracking-wider px-4 py-3 font-medium">Тип</th>
              <th className="text-left text-xs text-od-text2 uppercase tracking-wider px-4 py-3 font-medium">Статус</th>
              <th className="text-left text-xs text-od-text2 uppercase tracking-wider px-4 py-3 font-medium">Пинг</th>
              <th className="text-left text-xs text-od-text2 uppercase tracking-wider px-4 py-3 font-medium">Аккаунт</th>
              <th className="px-4 py-3" />
            </tr>
          </thead>
          <tbody>
            {proxies.map(proxy => {
              const assigned = getAssignedAccount(proxy.id);
              return (
                <tr key={proxy.id} className="border-b border-od-border/50 last:border-0 hover:bg-od-bg4/30 transition-colors">
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-mono text-od-text">{proxy.host}:{proxy.port}</span>
                      {proxy.country && (
                        <span className="text-base" title={proxy.country}>{countryFlag[proxy.country] || '🌐'}</span>
                      )}
                    </div>
                    {proxy.username && (
                      <div className="text-xs text-od-text2 font-mono mt-0.5">{proxy.username}:••••</div>
                    )}
                  </td>
                  <td className="px-4 py-3">
                    <span className="od-badge bg-od-cyan/10 text-od-cyan uppercase text-xs">{proxy.type}</span>
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-1.5">
                      {statusIcon[proxy.status]}
                      <span className={`text-xs ${
                        proxy.status === 'ok' ? 'text-od-green' :
                        proxy.status === 'error' ? 'text-od-red' :
                        proxy.status === 'checking' ? 'text-od-yellow' : 'text-od-text2'
                      }`}>
                        {proxy.status === 'ok' ? 'Работает' :
                         proxy.status === 'error' ? 'Ошибка' :
                         proxy.status === 'checking' ? 'Проверка...' : 'Не назначен'}
                      </span>
                    </div>
                  </td>
                  <td className="px-4 py-3">
                    {proxy.ping && proxy.ping > 0 ? (
                      <span className={`text-xs font-mono ${proxy.ping < 100 ? 'text-od-green' : proxy.ping < 200 ? 'text-od-yellow' : 'text-od-red'}`}>
                        {proxy.ping} мс
                      </span>
                    ) : (
                      <span className="text-xs text-od-text2">—</span>
                    )}
                  </td>
                  <td className="px-4 py-3">
                    {assigned ? (
                      <div className="flex items-center gap-1.5">
                        <div className="status-dot bg-od-green" />
                        <span className="text-xs text-od-text">{assigned.firstName || assigned.phone}</span>
                      </div>
                    ) : (
                      <span className="text-xs text-od-text2">Свободен</span>
                    )}
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-1 justify-end">
                      <button className="od-btn-ghost p-1.5 rounded" onClick={() => updateProxy(proxy.id, { status: 'checking' })}>
                        <RefreshCw size={13} />
                      </button>
                      <button className="od-btn-ghost p-1.5 rounded hover:text-od-red" onClick={() => removeProxy(proxy.id)}>
                        <Trash2 size={13} />
                      </button>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
        {proxies.length === 0 && (
          <div className="text-center py-12 text-od-text2">
            <Globe size={32} className="mx-auto mb-3 opacity-30" />
            <p className="text-sm">Нет добавленных прокси</p>
            <p className="text-xs mt-1">Добавьте прокси для защиты аккаунтов</p>
          </div>
        )}
      </div>

      {showAdd && <AddProxyModal onClose={() => setShowAdd(false)} />}
    </div>
  );
}
