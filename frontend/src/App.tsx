import { useEffect } from 'react';
import Titlebar from './components/Titlebar';
import Sidebar from './components/Sidebar';
import Dashboard from './pages/Dashboard';
import Accounts from './pages/Accounts';
import Proxies from './pages/Proxies';
import Campaigns from './pages/Campaigns';
import Parser from './pages/Parser';
import AiPrompts from './pages/AiPrompts';
import Chats from './pages/Chats';
import Settings from './pages/Settings';
import { useAppStore } from './store/appStore';

const pages: Record<string, React.ComponentType> = {
  dashboard: Dashboard,
  accounts:  Accounts,
  proxies:   Proxies,
  campaigns: Campaigns,
  parser:    Parser,
  ai:        AiPrompts,
  chats:     Chats,
  settings:  Settings,
};

export default function App() {
  const { activePage, checkBackend, loadAll } = useAppStore();
  const PageComponent = pages[activePage] || Dashboard;

  useEffect(() => {
    // Check backend on startup and load all data
    const init = async () => {
      await checkBackend();
      try {
        await loadAll();
      } catch (e) {
        console.warn('Initial data load failed (backend may be offline):', e);
      }
    };
    init();

    // Poll backend status every 10 seconds
    const interval = setInterval(async () => {
      await checkBackend();
    }, 10000);

    return () => clearInterval(interval);
  }, []);

  return (
    <div className="flex flex-col h-screen w-screen overflow-hidden bg-od-bg">
      <Titlebar />
      <div className="flex flex-1 overflow-hidden">
        <Sidebar />
        <main className="flex-1 overflow-hidden flex flex-col bg-od-bg">
          <PageComponent />
        </main>
      </div>
    </div>
  );
}
