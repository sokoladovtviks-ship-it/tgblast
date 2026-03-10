import {
  LayoutDashboard, Users, Globe, Megaphone, Search,
  Bot, MessageSquare, Settings, Wifi, WifiOff
} from 'lucide-react';
import { useAppStore } from '../store/appStore';

const navItems = [
  { id: 'dashboard',  label: 'Дашборд',    icon: LayoutDashboard },
  { id: 'accounts',   label: 'Аккаунты',   icon: Users },
  { id: 'proxies',    label: 'Прокси',      icon: Globe },
  { id: 'campaigns',  label: 'Кампании',    icon: Megaphone },
  { id: 'parser',     label: 'Парсер',      icon: Search },
  { id: 'ai',         label: 'AI Промпты',  icon: Bot },
  { id: 'chats',      label: 'Чаты',        icon: MessageSquare },
];

export default function Sidebar() {
  const { activePage, setActivePage, backendConnected, chats } = useAppStore();

  const totalUnread = chats.reduce((sum, c) => sum + c.unreadCount, 0);

  return (
    <div className="w-52 flex-shrink-0 bg-od-bg2 border-r border-od-border flex flex-col h-full">
      {/* Nav items */}
      <nav className="flex-1 p-2 pt-3 space-y-0.5 overflow-y-auto">
        {navItems.map(({ id, label, icon: Icon }) => (
          <div
            key={id}
            className={`nav-item ${activePage === id ? 'active' : ''}`}
            onClick={() => setActivePage(id)}
          >
            <Icon size={16} className="flex-shrink-0" />
            <span className="flex-1 truncate">{label}</span>
            {id === 'chats' && totalUnread > 0 && (
              <span className="bg-od-blue text-od-bg text-xs font-bold rounded-full w-5 h-5 flex items-center justify-center flex-shrink-0">
                {totalUnread > 9 ? '9+' : totalUnread}
              </span>
            )}
          </div>
        ))}
      </nav>

      {/* Divider */}
      <div className="od-divider mx-2 my-0" />

      {/* Settings */}
      <div className="p-2 pb-3 space-y-0.5">
        <div
          className={`nav-item ${activePage === 'settings' ? 'active' : ''}`}
          onClick={() => setActivePage('settings')}
        >
          <Settings size={16} />
          <span>Настройки</span>
        </div>

        {/* Backend status */}
        <div className="flex items-center gap-2 px-3 py-2 mt-1">
          {backendConnected ? (
            <>
              <Wifi size={13} className="text-od-green flex-shrink-0" />
              <span className="text-xs text-od-green">Бэкенд подключён</span>
            </>
          ) : (
            <>
              <WifiOff size={13} className="text-od-text2 flex-shrink-0" />
              <span className="text-xs text-od-text2">Бэкенд офлайн</span>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
