import { useState } from 'react';
import { Settings as SettingsIcon, Key, Server, Bell, Eye, EyeOff, Check } from 'lucide-react';
import { useAppStore } from '../store/appStore';

export default function Settings() {
  const { settings, updateSettings } = useAppStore();
  const [showKey, setShowKey] = useState(false);
  const [saved, setSaved] = useState(false);

  const handleSave = () => {
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  };

  return (
    <div className="flex-1 overflow-y-auto p-6 page-transition">
      <div className="mb-6">
        <h1 className="text-xl font-bold text-od-white">Настройки</h1>
        <p className="text-sm text-od-text2 mt-0.5">Конфигурация приложения и API-ключи</p>
      </div>

      <div className="max-w-2xl space-y-5">
        {/* AI / OpenAI */}
        <div className="od-card">
          <div className="od-section-title">
            <Key size={15} className="text-od-yellow" />
            OpenAI / AI API
          </div>
          <div className="space-y-3">
            <div>
              <label className="od-label">API Ключ</label>
              <div className="relative">
                <input
                  className="od-input pr-10"
                  type={showKey ? 'text' : 'password'}
                  placeholder="sk-..."
                  value={settings.openaiApiKey}
                  onChange={e => updateSettings({ openaiApiKey: e.target.value })}
                />
                <button
                  type="button"
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-od-text2 hover:text-od-text"
                  onClick={() => setShowKey(!showKey)}
                >
                  {showKey ? <EyeOff size={14} /> : <Eye size={14} />}
                </button>
              </div>
              <p className="text-xs text-od-text2 mt-1">
                Получите ключ на <a href="https://platform.openai.com/api-keys" target="_blank" rel="noreferrer" className="text-od-blue hover:underline">platform.openai.com</a>
              </p>
            </div>
            <div>
              <label className="od-label">Base URL (для совместимых API)</label>
              <input
                className="od-input font-mono text-xs"
                placeholder="https://api.openai.com/v1"
                value={settings.openaiBaseUrl}
                onChange={e => updateSettings({ openaiBaseUrl: e.target.value })}
              />
              <p className="text-xs text-od-text2 mt-1">Оставьте стандартным для OpenAI. Измените для совместимых API (Anthropic, локальные модели)</p>
            </div>
            <div>
              <label className="od-label">Модель по умолчанию</label>
              <select
                className="od-input"
                value={settings.defaultModel}
                onChange={e => updateSettings({ defaultModel: e.target.value })}
              >
                <option value="gpt-4o-mini">GPT-4o Mini (быстрый, дешёвый)</option>
                <option value="gpt-4o">GPT-4o (лучшее качество)</option>
                <option value="gpt-4-turbo">GPT-4 Turbo</option>
                <option value="gpt-3.5-turbo">GPT-3.5 Turbo (самый дешёвый)</option>
                <option value="gemini-2.5-flash">Gemini 2.5 Flash</option>
              </select>
            </div>
          </div>
        </div>

        {/* Backend */}
        <div className="od-card">
          <div className="od-section-title">
            <Server size={15} className="text-od-cyan" />
            Python Бэкенд
          </div>
          <div className="space-y-3">
            <div>
              <label className="od-label">URL бэкенда</label>
              <input
                className="od-input font-mono text-xs"
                placeholder="http://localhost:8765"
                value={settings.backendUrl}
                onChange={e => updateSettings({ backendUrl: e.target.value })}
              />
            </div>
            <label className="flex items-center gap-2.5 cursor-pointer">
              <div
                className={`w-10 h-5 rounded-full transition-all relative cursor-pointer ${settings.autoStartBackend ? 'bg-od-blue' : 'bg-od-bg4'}`}
                onClick={() => updateSettings({ autoStartBackend: !settings.autoStartBackend })}
              >
                <div className={`w-4 h-4 rounded-full bg-white absolute top-0.5 transition-all ${settings.autoStartBackend ? 'left-5' : 'left-0.5'}`} />
              </div>
              <div>
                <span className="text-sm text-od-text">Автозапуск бэкенда</span>
                <p className="text-xs text-od-text2">Запускать Python-бэкенд при старте приложения</p>
              </div>
            </label>
          </div>
        </div>

        {/* Notifications */}
        <div className="od-card">
          <div className="od-section-title">
            <Bell size={15} className="text-od-purple" />
            Уведомления
          </div>
          <div className="space-y-3">
            <label className="flex items-center gap-2.5 cursor-pointer">
              <div
                className={`w-10 h-5 rounded-full transition-all relative cursor-pointer ${settings.notificationsEnabled ? 'bg-od-blue' : 'bg-od-bg4'}`}
                onClick={() => updateSettings({ notificationsEnabled: !settings.notificationsEnabled })}
              >
                <div className={`w-4 h-4 rounded-full bg-white absolute top-0.5 transition-all ${settings.notificationsEnabled ? 'left-5' : 'left-0.5'}`} />
              </div>
              <div>
                <span className="text-sm text-od-text">Уведомления о новых сообщениях</span>
                <p className="text-xs text-od-text2">Показывать уведомления при входящих ответах</p>
              </div>
            </label>
          </div>
        </div>

        {/* About */}
        <div className="od-card">
          <div className="od-section-title">
            <SettingsIcon size={15} className="text-od-text2" />
            О приложении
          </div>
          <div className="space-y-1.5 text-sm">
            <div className="flex justify-between">
              <span className="text-od-text2">Версия</span>
              <span className="text-od-text font-mono">1.0.0</span>
            </div>
            <div className="flex justify-between">
              <span className="text-od-text2">Telegram API</span>
              <span className="text-od-text font-mono">Telethon 1.36</span>
            </div>
            <div className="flex justify-between">
              <span className="text-od-text2">Python бэкенд</span>
              <span className="text-od-text font-mono">FastAPI + SQLite</span>
            </div>
            <div className="flex justify-between">
              <span className="text-od-text2">Frontend</span>
              <span className="text-od-text font-mono">Electron + React</span>
            </div>
          </div>
        </div>

        <button className="od-btn-primary" onClick={handleSave}>
          {saved ? <><Check size={14} /> Сохранено!</> : 'Сохранить настройки'}
        </button>
      </div>
    </div>
  );
}
