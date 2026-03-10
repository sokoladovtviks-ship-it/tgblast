import { useState } from 'react';
import {
  Settings as SettingsIcon, Key, Server, Bell, Eye, EyeOff,
  Check, Zap, ChevronDown, Loader2, AlertCircle, CheckCircle2
} from 'lucide-react';
import { useAppStore } from '../store/appStore';
import { settingsApi } from '../api/client';

// ─── AI Provider Presets ──────────────────────────────────────────────────────
interface ProviderPreset {
  id: string;
  name: string;
  baseUrl: string;
  models: string[];
  keyPlaceholder: string;
  keyHint: string;
  keyLink?: string;
}

const AI_PROVIDERS: ProviderPreset[] = [
  {
    id: 'openai',
    name: 'OpenAI',
    baseUrl: 'https://api.openai.com/v1',
    models: ['gpt-4o', 'gpt-4o-mini', 'gpt-4-turbo', 'gpt-3.5-turbo'],
    keyPlaceholder: 'sk-...',
    keyHint: 'Получите ключ на platform.openai.com',
    keyLink: 'https://platform.openai.com/api-keys',
  },
  {
    id: 'deepseek',
    name: 'DeepSeek',
    baseUrl: 'https://api.deepseek.com/v1',
    models: ['deepseek-chat', 'deepseek-reasoner'],
    keyPlaceholder: 'sk-...',
    keyHint: 'Получите ключ на platform.deepseek.com',
    keyLink: 'https://platform.deepseek.com/api_keys',
  },
  {
    id: 'groq',
    name: 'Groq',
    baseUrl: 'https://api.groq.com/openai/v1',
    models: ['llama-3.3-70b-versatile', 'llama-3.1-8b-instant', 'mixtral-8x7b-32768', 'gemma2-9b-it'],
    keyPlaceholder: 'gsk_...',
    keyHint: 'Получите ключ на console.groq.com',
    keyLink: 'https://console.groq.com/keys',
  },
  {
    id: 'openrouter',
    name: 'OpenRouter',
    baseUrl: 'https://openrouter.ai/api/v1',
    models: ['openai/gpt-4o-mini', 'anthropic/claude-3.5-haiku', 'google/gemini-flash-1.5', 'meta-llama/llama-3.3-70b-instruct'],
    keyPlaceholder: 'sk-or-...',
    keyHint: 'Получите ключ на openrouter.ai',
    keyLink: 'https://openrouter.ai/keys',
  },
  {
    id: 'together',
    name: 'Together AI',
    baseUrl: 'https://api.together.xyz/v1',
    models: ['meta-llama/Llama-3.3-70B-Instruct-Turbo', 'mistralai/Mixtral-8x7B-Instruct-v0.1', 'Qwen/Qwen2.5-72B-Instruct-Turbo'],
    keyPlaceholder: 'your-api-key',
    keyHint: 'Получите ключ на api.together.ai',
    keyLink: 'https://api.together.ai/settings/api-keys',
  },
  {
    id: 'ollama',
    name: 'Ollama (локальный)',
    baseUrl: 'http://localhost:11434/v1',
    models: ['llama3.2', 'mistral', 'qwen2.5', 'gemma2'],
    keyPlaceholder: 'ollama',
    keyHint: 'Для Ollama ключ не нужен, введите любое значение',
    keyLink: 'https://ollama.ai',
  },
  {
    id: 'custom',
    name: 'Свой API',
    baseUrl: '',
    models: [],
    keyPlaceholder: 'your-api-key',
    keyHint: 'Любой OpenAI-совместимый эндпоинт',
  },
];

type TestStatus = 'idle' | 'loading' | 'success' | 'error';

export default function Settings() {
  const { settings, updateSettings, saveSettings } = useAppStore();
  const [showKey, setShowKey] = useState(false);
  const [saved, setSaved] = useState(false);
  const [providerOpen, setProviderOpen] = useState(false);
  const [modelOpen, setModelOpen] = useState(false);
  const [customModel, setCustomModel] = useState('');
  const [testStatus, setTestStatus] = useState<TestStatus>('idle');
  const [testMessage, setTestMessage] = useState('');

  const currentProvider =
    AI_PROVIDERS.find(p => p.baseUrl !== '' && p.baseUrl === settings.openaiBaseUrl) ??
    AI_PROVIDERS[AI_PROVIDERS.length - 1];

  const handleSelectProvider = (provider: ProviderPreset) => {
    const updates: Partial<typeof settings> = { openaiBaseUrl: provider.baseUrl };
    if (provider.models.length > 0) updates.defaultModel = provider.models[0];
    updateSettings(updates);
    setProviderOpen(false);
  };

  const handleSelectModel = (model: string) => {
    updateSettings({ defaultModel: model });
    setModelOpen(false);
  };

  const handleSave = async () => {
    await saveSettings({
      openaiApiKey: settings.openaiApiKey,
      openaiBaseUrl: settings.openaiBaseUrl,
      defaultModel: settings.defaultModel,
      backendUrl: settings.backendUrl,
      notificationsEnabled: settings.notificationsEnabled,
      autoStartBackend: settings.autoStartBackend,
    });
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  };

  const handleTestApi = async () => {
    setTestStatus('loading');
    setTestMessage('');
    try {
      const result = await settingsApi.testAi({
        api_key: settings.openaiApiKey,
        base_url: settings.openaiBaseUrl,
        model: settings.defaultModel,
      });
      if (result.success) {
        setTestStatus('success');
        setTestMessage(result.message || 'Соединение успешно! Модель отвечает.');
      } else {
        setTestStatus('error');
        setTestMessage(result.error || 'Ошибка соединения');
      }
    } catch (e: any) {
      setTestStatus('error');
      setTestMessage(e.message || 'Не удалось подключиться к бэкенду');
    }
    setTimeout(() => setTestStatus('idle'), 8000);
  };

  return (
    <div className="flex-1 overflow-y-auto p-6 page-transition">
      <div className="mb-6">
        <h1 className="text-xl font-bold text-od-white">Настройки</h1>
        <p className="text-sm text-od-text2 mt-0.5">Конфигурация приложения и API-ключи</p>
      </div>

      <div className="max-w-2xl space-y-5">

        {/* AI Provider */}
        <div className="od-card">
          <div className="od-section-title">
            <Key size={15} className="text-od-yellow" />
            AI Провайдер
          </div>

          <div className="space-y-4">
            {/* Provider selector */}
            <div>
              <label className="od-label">Провайдер</label>
              <div className="relative">
                <button
                  type="button"
                  className="od-input flex items-center justify-between w-full text-left"
                  onClick={() => { setProviderOpen(v => !v); setModelOpen(false); }}
                >
                  <span className="flex items-center gap-2">
                    <Zap size={13} className="text-od-yellow" />
                    {currentProvider.name}
                  </span>
                  <ChevronDown size={14} className={`text-od-text2 transition-transform ${providerOpen ? 'rotate-180' : ''}`} />
                </button>
                {providerOpen && (
                  <div className="absolute z-50 top-full left-0 right-0 mt-1 bg-od-bg3 border border-od-border rounded-lg shadow-xl overflow-hidden">
                    {AI_PROVIDERS.map(p => (
                      <button
                        key={p.id}
                        type="button"
                        className={`w-full text-left px-4 py-2.5 text-sm hover:bg-od-bg4 transition-colors flex items-center gap-2 ${currentProvider.id === p.id ? 'text-od-blue' : 'text-od-text'}`}
                        onClick={() => handleSelectProvider(p)}
                      >
                        {currentProvider.id === p.id ? <Check size={12} /> : <span className="w-3" />}
                        {p.name}
                        {p.id === 'ollama' && (
                          <span className="ml-auto text-xs text-od-text2 bg-od-bg px-1.5 py-0.5 rounded">local</span>
                        )}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </div>

            {/* API Key */}
            <div>
              <label className="od-label">API Ключ</label>
              <div className="relative">
                <input
                  className="od-input pr-10"
                  type={showKey ? 'text' : 'password'}
                  placeholder={currentProvider.keyPlaceholder}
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
                {currentProvider.keyHint}
                {currentProvider.keyLink && (
                  <> — <a href={currentProvider.keyLink} target="_blank" rel="noreferrer" className="text-od-blue hover:underline">получить ключ</a></>
                )}
              </p>
            </div>

            {/* Base URL */}
            <div>
              <label className="od-label">Base URL</label>
              <input
                className="od-input font-mono text-xs"
                placeholder="https://api.openai.com/v1"
                value={settings.openaiBaseUrl}
                onChange={e => updateSettings({ openaiBaseUrl: e.target.value })}
              />
              <p className="text-xs text-od-text2 mt-1">
                Любой OpenAI-совместимый эндпоинт — OpenAI, DeepSeek, Groq, OpenRouter, Ollama и др.
              </p>
            </div>

            {/* Model selector */}
            <div>
              <label className="od-label">Модель по умолчанию</label>
              {currentProvider.models.length > 0 ? (
                <div className="relative">
                  <button
                    type="button"
                    className="od-input flex items-center justify-between w-full text-left font-mono text-xs"
                    onClick={() => { setModelOpen(v => !v); setProviderOpen(false); }}
                  >
                    <span>{settings.defaultModel || currentProvider.models[0]}</span>
                    <ChevronDown size={14} className={`text-od-text2 transition-transform ${modelOpen ? 'rotate-180' : ''}`} />
                  </button>
                  {modelOpen && (
                    <div className="absolute z-50 top-full left-0 right-0 mt-1 bg-od-bg3 border border-od-border rounded-lg shadow-xl overflow-hidden">
                      {currentProvider.models.map(m => (
                        <button
                          key={m}
                          type="button"
                          className={`w-full text-left px-4 py-2.5 text-xs font-mono hover:bg-od-bg4 transition-colors flex items-center gap-2 ${settings.defaultModel === m ? 'text-od-blue' : 'text-od-text'}`}
                          onClick={() => handleSelectModel(m)}
                        >
                          {settings.defaultModel === m ? <Check size={11} /> : <span className="w-3" />}
                          {m}
                        </button>
                      ))}
                      <div className="border-t border-od-border px-3 py-2">
                        <input
                          className="od-input text-xs font-mono py-1.5"
                          placeholder="Ввести название модели вручную..."
                          value={customModel}
                          onChange={e => setCustomModel(e.target.value)}
                          onKeyDown={e => {
                            if (e.key === 'Enter' && customModel.trim()) {
                              handleSelectModel(customModel.trim());
                              setCustomModel('');
                            }
                          }}
                        />
                      </div>
                    </div>
                  )}
                </div>
              ) : (
                <input
                  className="od-input font-mono text-xs"
                  placeholder="gpt-4o-mini"
                  value={settings.defaultModel}
                  onChange={e => updateSettings({ defaultModel: e.target.value })}
                />
              )}
            </div>

            {/* Test connection */}
            <div className="pt-1">
              <button
                type="button"
                className="od-btn-secondary flex items-center gap-2"
                onClick={handleTestApi}
                disabled={testStatus === 'loading' || !settings.openaiApiKey}
              >
                {testStatus === 'loading' ? (
                  <Loader2 size={14} className="animate-spin" />
                ) : testStatus === 'success' ? (
                  <CheckCircle2 size={14} className="text-od-green" />
                ) : testStatus === 'error' ? (
                  <AlertCircle size={14} className="text-od-red" />
                ) : (
                  <Zap size={14} />
                )}
                Тест соединения
              </button>
              {testMessage && (
                <p className={`text-xs mt-2 ${testStatus === 'success' ? 'text-od-green' : 'text-od-red'}`}>
                  {testMessage}
                </p>
              )}
              {!settings.openaiApiKey && (
                <p className="text-xs text-od-text2 mt-1">Введите API ключ для тестирования</p>
              )}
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
              <span className="text-od-text font-mono">1.1.0</span>
            </div>
            <div className="flex justify-between">
              <span className="text-od-text2">Telegram API</span>
              <span className="text-od-text font-mono">Telethon 1.42</span>
            </div>
            <div className="flex justify-between">
              <span className="text-od-text2">Python бэкенд</span>
              <span className="text-od-text font-mono">FastAPI + SQLite</span>
            </div>
            <div className="flex justify-between">
              <span className="text-od-text2">Frontend</span>
              <span className="text-od-text font-mono">Electron + React</span>
            </div>
            <div className="flex justify-between">
              <span className="text-od-text2">AI провайдеры</span>
              <span className="text-od-text font-mono">OpenAI-compatible</span>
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
