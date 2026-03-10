import { useState } from 'react';
import { Search, Play, Download, Users, Filter, CheckCircle, Clock, XCircle } from 'lucide-react';
import { useAppStore } from '../store/appStore';
import type { ParsedUser } from '../types';

// Mock parsed users for demo
const mockUsers: ParsedUser[] = [
  { id: '1', username: 'crypto_fan99',  firstName: 'Никита',  lastName: 'К.',     isBot: false, lastSeen: '2 мин назад' },
  { id: '2', username: 'trader_pro',    firstName: 'Сергей',  lastName: 'М.',     isBot: false, lastSeen: '15 мин назад' },
  { id: '3', username: 'invest_girl',   firstName: 'Анна',    lastName: 'В.',     isBot: false, lastSeen: '1 час назад' },
  { id: '4', username: 'btc_hodler',    firstName: 'Дмитрий', lastName: 'П.',     isBot: false, lastSeen: '3 часа назад' },
  { id: '5', username: undefined,       firstName: 'Без',     lastName: 'Ника',   isBot: false, lastSeen: '5 часов назад' },
  { id: '6', username: 'spambot_123',   firstName: 'Bot',     lastName: '',       isBot: true,  lastSeen: '1 день назад' },
  { id: '7', username: 'market_alex',   firstName: 'Алексей', lastName: 'Р.',     isBot: false, lastSeen: '30 мин назад' },
  { id: '8', username: 'defi_queen',    firstName: 'Ирина',   lastName: 'С.',     isBot: false, lastSeen: '2 часа назад' },
  { id: '9', username: 'nft_collector', firstName: 'Павел',   lastName: 'Д.',     isBot: false, lastSeen: '8 часов назад' },
  { id: '10',username: 'old_user_2020', firstName: 'Виктор',  lastName: 'Н.',     isBot: false, lastSeen: '14 дней назад' },
];

export default function Parser() {
  const { accounts } = useAppStore();
  const [chatLinks, setChatLinks] = useState('');
  const [selectedAccount, setSelectedAccount] = useState('');
  const [filterOnline, setFilterOnline] = useState(true);
  const [filterUsername, setFilterUsername] = useState(true);
  const [filterBots, setFilterBots] = useState(true);
  const [status, setStatus] = useState<'idle' | 'running' | 'done'>('idle');
  const [progress, setProgress] = useState(0);
  const [results, setResults] = useState<ParsedUser[]>([]);

  const activeAccounts = accounts.filter(a => a.status === 'active');

  const filteredResults = results.filter(u => {
    if (filterBots && u.isBot) return false;
    if (filterUsername && !u.username) return false;
    return true;
  });

  const handleParse = () => {
    if (!chatLinks.trim() || !selectedAccount) return;
    setStatus('running');
    setProgress(0);
    setResults([]);

    // Simulate parsing progress
    let p = 0;
    const interval = setInterval(() => {
      p += Math.random() * 15;
      if (p >= 100) {
        p = 100;
        clearInterval(interval);
        setStatus('done');
        setResults(mockUsers);
      }
      setProgress(Math.min(p, 100));
    }, 300);
  };

  const handleExport = () => {
    const csv = ['username,firstName,lastName,lastSeen',
      ...filteredResults.map(u => `${u.username || ''},${u.firstName || ''},${u.lastName || ''},${u.lastSeen || ''}`)
    ].join('\n');
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `parsed_users_${Date.now()}.csv`;
    a.click();
  };

  return (
    <div className="flex-1 overflow-y-auto p-6 page-transition">
      <div className="mb-6">
        <h1 className="text-xl font-bold text-od-white">Парсер аудитории</h1>
        <p className="text-sm text-od-text2 mt-0.5">Сбор участников из Telegram-чатов для рассылки</p>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-4">
        {/* Settings panel */}
        <div className="xl:col-span-1 space-y-4">
          <div className="od-card">
            <div className="od-section-title">
              <Search size={15} className="text-od-blue" />
              Настройки парсинга
            </div>

            <div className="space-y-4">
              <div>
                <label className="od-label">Чаты для парсинга</label>
                <textarea
                  className="od-textarea h-28 font-mono text-xs"
                  placeholder={'t.me/crypto_chat\nt.me/trading_ru\nhttps://t.me/bitcoin_talk'}
                  value={chatLinks}
                  onChange={e => setChatLinks(e.target.value)}
                  disabled={status === 'running'}
                />
                <p className="text-xs text-od-text2 mt-1">Один чат на строку</p>
              </div>

              <div>
                <label className="od-label">Аккаунт для парсинга</label>
                <select className="od-input" value={selectedAccount}
                  onChange={e => setSelectedAccount(e.target.value)}
                  disabled={status === 'running'}>
                  <option value="">— Выбрать аккаунт —</option>
                  {activeAccounts.map(a => (
                    <option key={a.id} value={a.id}>{a.firstName || a.phone}</option>
                  ))}
                </select>
              </div>

              {/* Filters */}
              <div>
                <label className="od-label">Фильтры</label>
                <div className="space-y-2">
                  {[
                    { key: 'filterBots',     label: 'Удалить ботов',             value: filterBots,     set: setFilterBots },
                    { key: 'filterUsername', label: 'Только с @username',         value: filterUsername, set: setFilterUsername },
                    { key: 'filterOnline',   label: 'Активные (< 7 дней)',        value: filterOnline,   set: setFilterOnline },
                  ].map(f => (
                    <label key={f.key} className="flex items-center gap-2.5 cursor-pointer group">
                      <div
                        className={`w-4 h-4 rounded border flex items-center justify-center transition-all ${
                          f.value ? 'bg-od-blue border-od-blue' : 'border-od-border group-hover:border-od-blue/50'
                        }`}
                        onClick={() => f.set(!f.value)}
                      >
                        {f.value && <span className="text-od-bg text-xs font-bold">✓</span>}
                      </div>
                      <span className="text-sm text-od-text">{f.label}</span>
                    </label>
                  ))}
                </div>
              </div>

              <button
                className={`od-btn-primary w-full justify-center ${status === 'running' ? 'opacity-50 cursor-not-allowed' : ''}`}
                onClick={handleParse}
                disabled={status === 'running' || !chatLinks.trim() || !selectedAccount}
              >
                {status === 'running' ? (
                  <>
                    <Clock size={14} className="animate-spin" />
                    Парсинг...
                  </>
                ) : (
                  <>
                    <Play size={14} />
                    Начать парсинг
                  </>
                )}
              </button>
            </div>
          </div>

          {/* Stats */}
          {status !== 'idle' && (
            <div className="od-card">
              <div className="od-section-title text-sm">
                <Filter size={14} className="text-od-cyan" />
                Результаты
              </div>
              <div className="space-y-2">
                <div className="flex justify-between text-sm">
                  <span className="text-od-text2">Найдено всего</span>
                  <span className="text-od-text font-medium">{results.length}</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-od-text2">После фильтров</span>
                  <span className="text-od-green font-medium">{filteredResults.length}</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-od-text2">Ботов удалено</span>
                  <span className="text-od-red font-medium">{results.filter(u => u.isBot).length}</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-od-text2">Без username</span>
                  <span className="text-od-yellow font-medium">{results.filter(u => !u.username).length}</span>
                </div>
              </div>

              {status === 'done' && filteredResults.length > 0 && (
                <button className="od-btn-success w-full justify-center mt-3" onClick={handleExport}>
                  <Download size={14} />
                  Экспорт CSV ({filteredResults.length})
                </button>
              )}
            </div>
          )}
        </div>

        {/* Results panel */}
        <div className="xl:col-span-2">
          <div className="od-card h-full min-h-96">
            {status === 'idle' && (
              <div className="flex flex-col items-center justify-center h-64 text-od-text2">
                <Users size={40} className="mb-3 opacity-30" />
                <p className="text-sm">Настройте параметры и запустите парсинг</p>
                <p className="text-xs mt-1 opacity-70">Результаты появятся здесь</p>
              </div>
            )}

            {status === 'running' && (
              <div className="flex flex-col items-center justify-center h-64">
                <div className="w-full max-w-xs mb-4">
                  <div className="flex justify-between text-xs text-od-text2 mb-2">
                    <span>Парсинг участников...</span>
                    <span>{Math.round(progress)}%</span>
                  </div>
                  <div className="w-full bg-od-bg h-2 rounded-full overflow-hidden">
                    <div className="h-full bg-od-blue rounded-full transition-all duration-300" style={{ width: `${progress}%` }} />
                  </div>
                </div>
                <p className="text-xs text-od-text2">Подключение к чатам и сбор участников...</p>
              </div>
            )}

            {status === 'done' && (
              <>
                <div className="od-section-title">
                  <CheckCircle size={15} className="text-od-green" />
                  Найдено пользователей: {filteredResults.length}
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full">
                    <thead>
                      <tr className="border-b border-od-border">
                        <th className="text-left text-xs text-od-text2 uppercase tracking-wider pb-2 font-medium">Пользователь</th>
                        <th className="text-left text-xs text-od-text2 uppercase tracking-wider pb-2 font-medium">Username</th>
                        <th className="text-left text-xs text-od-text2 uppercase tracking-wider pb-2 font-medium">Активность</th>
                        <th className="text-left text-xs text-od-text2 uppercase tracking-wider pb-2 font-medium">Статус</th>
                      </tr>
                    </thead>
                    <tbody>
                      {results.map(u => {
                        const filtered = (filterBots && u.isBot) || (filterUsername && !u.username);
                        return (
                          <tr key={u.id} className={`border-b border-od-border/30 last:border-0 ${filtered ? 'opacity-30' : ''}`}>
                            <td className="py-2 pr-4">
                              <div className="flex items-center gap-2">
                                <div className="w-7 h-7 rounded-full bg-od-bg4 flex items-center justify-center flex-shrink-0">
                                  <span className="text-xs text-od-text2">
                                    {(u.firstName || '?').charAt(0)}
                                  </span>
                                </div>
                                <span className="text-sm text-od-text">{u.firstName} {u.lastName}</span>
                              </div>
                            </td>
                            <td className="py-2 pr-4">
                              {u.username
                                ? <span className="text-xs text-od-blue font-mono">@{u.username}</span>
                                : <span className="text-xs text-od-text2">—</span>
                              }
                            </td>
                            <td className="py-2 pr-4 text-xs text-od-text2">{u.lastSeen || '—'}</td>
                            <td className="py-2">
                              {u.isBot ? (
                                <span className="od-badge bg-od-red/10 text-od-red"><XCircle size={10} /> Бот</span>
                              ) : !u.username ? (
                                <span className="od-badge bg-od-yellow/10 text-od-yellow">Нет ника</span>
                              ) : (
                                <span className="od-badge bg-od-green/10 text-od-green"><CheckCircle size={10} /> OK</span>
                              )}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
