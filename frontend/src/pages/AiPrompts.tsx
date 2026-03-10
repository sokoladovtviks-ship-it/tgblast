import { useState } from 'react';
import { Plus, Trash2, Edit3, Bot, Copy, Check, Sparkles } from 'lucide-react';
import { useAppStore } from '../store/appStore';
import type { AiPrompt } from '../types';

const TEMPLATE = `Ты — менеджер по продажам [Название продукта/услуги]. Твоя цель — заинтересовать клиента и ответить на его вопросы.

О продукте:
[Краткое описание продукта, его главные преимущества, цена, ссылка на сайт/канал]

Стиль общения:
Общайся дружелюбно, неформально, но вежливо. Используй короткие сообщения, как в обычном мессенджере. Не пиши длинные полотна текста. Можно использовать эмодзи умеренно.

Правила:
1. Если клиент спрашивает цену — назови её и спроси, какой формат интереснее (базовый/расширенный).
2. Если клиент просит подробности — расскажи о главном преимуществе и дай ссылку: [URL].
3. Если клиент негативно настроен или просит не писать — вежливо извинись, пожелай хорошего дня и напиши [STOP_AI] в конце ответа (это остановит автоответы).
4. Твоя главная задача — перевести заинтересованного клиента на основной аккаунт: @MyMainAccount.
5. Никогда не раскрывай, что ты ИИ, если напрямую не спрашивают.`;

function PromptEditor({
  prompt,
  onSave,
  onClose,
}: {
  prompt?: AiPrompt;
  onSave: (p: Partial<AiPrompt>) => void;
  onClose: () => void;
}) {
  const [form, setForm] = useState({
    name: prompt?.name || '',
    systemPrompt: prompt?.systemPrompt || TEMPLATE,
    model: prompt?.model || 'gpt-4o-mini',
    temperature: prompt?.temperature ?? 0.8,
    maxTokens: prompt?.maxTokens ?? 300,
    contextMessages: prompt?.contextMessages ?? 10,
    stopToken: prompt?.stopToken || '[STOP_AI]',
  });
  const [copied, setCopied] = useState(false);

  const copyTemplate = () => {
    setForm(f => ({ ...f, systemPrompt: TEMPLATE }));
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSave(form);
    onClose();
  };

  return (
    <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4">
      <div className="bg-od-bg2 border border-od-border rounded-xl w-full max-w-2xl shadow-2xl max-h-[92vh] flex flex-col">
        <div className="flex items-center justify-between p-5 border-b border-od-border flex-shrink-0">
          <div className="flex items-center gap-2">
            <Bot size={18} className="text-od-purple" />
            <h2 className="font-semibold text-od-white">{prompt ? 'Редактировать промпт' : 'Новый AI промпт'}</h2>
          </div>
          <button onClick={onClose} className="od-btn-ghost p-1.5 rounded-md">✕</button>
        </div>

        <form onSubmit={handleSubmit} className="overflow-y-auto flex-1">
          <div className="p-5 space-y-4">
            <div>
              <label className="od-label">Название промпта</label>
              <input className="od-input" placeholder="Менеджер курса по трейдингу"
                value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} required />
            </div>

            {/* System prompt */}
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="od-label mb-0">Системная инструкция (промпт)</label>
                <button type="button" onClick={copyTemplate}
                  className="flex items-center gap-1 text-xs text-od-blue hover:text-od-blue/80 transition-colors">
                  {copied ? <Check size={11} className="text-od-green" /> : <Copy size={11} />}
                  {copied ? 'Скопировано!' : 'Вставить шаблон'}
                </button>
              </div>
              <textarea
                className="od-textarea h-56 font-mono text-xs leading-relaxed"
                value={form.systemPrompt}
                onChange={e => setForm(f => ({ ...f, systemPrompt: e.target.value }))}
                required
              />
              <p className="text-xs text-od-text2 mt-1">
                Символов: {form.systemPrompt.length} · Нажмите "Вставить шаблон" для примера
              </p>
            </div>

            {/* Model settings */}
            <div className="bg-od-bg3 rounded-lg p-4 space-y-3">
              <p className="text-xs font-medium text-od-text2 uppercase tracking-wider">Параметры модели</p>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="od-label">Модель</label>
                  <select className="od-input" value={form.model} onChange={e => setForm(f => ({ ...f, model: e.target.value }))}>
                    <option value="gpt-4o-mini">GPT-4o Mini (рекомендуется)</option>
                    <option value="gpt-4o">GPT-4o</option>
                    <option value="gpt-4-turbo">GPT-4 Turbo</option>
                    <option value="gpt-3.5-turbo">GPT-3.5 Turbo</option>
                    <option value="gemini-2.5-flash">Gemini 2.5 Flash</option>
                  </select>
                </div>
                <div>
                  <label className="od-label">Стоп-токен</label>
                  <input className="od-input font-mono" placeholder="[STOP_AI]"
                    value={form.stopToken} onChange={e => setForm(f => ({ ...f, stopToken: e.target.value }))} />
                </div>
              </div>
              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="od-label">Температура</label>
                  <input type="number" className="od-input" min={0} max={2} step={0.1}
                    value={form.temperature} onChange={e => setForm(f => ({ ...f, temperature: +e.target.value }))} />
                  <p className="text-xs text-od-text2 mt-1">0 = точно, 1 = творчески</p>
                </div>
                <div>
                  <label className="od-label">Макс. токенов</label>
                  <input type="number" className="od-input" min={50} max={2000}
                    value={form.maxTokens} onChange={e => setForm(f => ({ ...f, maxTokens: +e.target.value }))} />
                </div>
                <div>
                  <label className="od-label">Контекст (сообщ.)</label>
                  <input type="number" className="od-input" min={2} max={50}
                    value={form.contextMessages} onChange={e => setForm(f => ({ ...f, contextMessages: +e.target.value }))} />
                  <p className="text-xs text-od-text2 mt-1">История диалога</p>
                </div>
              </div>
            </div>

            {/* Tips */}
            <div className="bg-od-purple/5 border border-od-purple/20 rounded-lg p-3">
              <div className="flex items-center gap-1.5 mb-2">
                <Sparkles size={13} className="text-od-purple" />
                <span className="text-xs font-medium text-od-purple">Советы по промпту</span>
              </div>
              <ul className="text-xs text-od-text2 space-y-1">
                <li>• Опишите продукт максимально конкретно: цена, преимущества, ссылки</li>
                <li>• Задайте стоп-токен (например <code className="text-od-cyan">[STOP_AI]</code>) — AI напишет его при отказе клиента</li>
                <li>• Используйте температуру 0.7–0.9 для естественного общения</li>
                <li>• Контекст 8–12 сообщений достаточен для большинства диалогов</li>
              </ul>
            </div>
          </div>

          <div className="flex gap-2 p-5 pt-0">
            <button type="button" onClick={onClose} className="od-btn-secondary flex-1 justify-center">Отмена</button>
            <button type="submit" className="od-btn-primary flex-1 justify-center">
              <Bot size={14} />
              {prompt ? 'Сохранить' : 'Создать промпт'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default function AiPrompts() {
  const { prompts, addPrompt, updatePrompt, removePrompt } = useAppStore();
  const [editing, setEditing] = useState<AiPrompt | null | 'new'>(null);

  const handleSave = (data: Partial<AiPrompt>) => {
    if (editing === 'new') {
      addPrompt({ ...data, id: Date.now().toString(), createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() } as AiPrompt);
    } else if (editing) {
      updatePrompt(editing.id, { ...data, updatedAt: new Date().toISOString() });
    }
  };

  return (
    <div className="flex-1 overflow-y-auto p-6 page-transition">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-xl font-bold text-od-white">AI Промпты</h1>
          <p className="text-sm text-od-text2 mt-0.5">Инструкции для AI-менеджера в диалогах</p>
        </div>
        <button className="od-btn-primary" onClick={() => setEditing('new')}>
          <Plus size={15} />
          Новый промпт
        </button>
      </div>

      {/* Template hint */}
      <div className="bg-od-blue/5 border border-od-blue/20 rounded-lg p-4 mb-5">
        <div className="flex items-start gap-3">
          <Sparkles size={16} className="text-od-blue flex-shrink-0 mt-0.5" />
          <div>
            <p className="text-sm font-medium text-od-blue mb-1">Как работает AI в диалогах</p>
            <p className="text-xs text-od-text2 leading-relaxed">
              Когда пользователь отвечает на рекламное сообщение, AI автоматически продолжает диалог от имени аккаунта.
              Промпт задаёт роль, информацию о продукте и правила общения. AI сохраняет контекст переписки
              и отвечает естественно, как живой менеджер. При получении стоп-токена ({'{[STOP_AI]}'}) AI замолкает.
            </p>
          </div>
        </div>
      </div>

      {prompts.length === 0 ? (
        <div className="od-card text-center py-16">
          <Bot size={40} className="mx-auto mb-3 text-od-text2 opacity-30" />
          <p className="text-od-text2">Нет промптов. Создайте первый AI-промпт.</p>
          <button className="od-btn-primary mt-4" onClick={() => setEditing('new')}>
            <Plus size={14} />
            Создать промпт
          </button>
        </div>
      ) : (
        <div className="space-y-3">
          {prompts.map(p => (
            <div key={p.id} className="od-card">
              <div className="flex items-start justify-between gap-4">
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-2">
                    <Bot size={15} className="text-od-purple" />
                    <h3 className="font-semibold text-od-white">{p.name}</h3>
                    <span className="od-badge bg-od-bg text-od-text2 font-mono text-xs">{p.model}</span>
                  </div>
                  <p className="text-xs text-od-text2 line-clamp-2 mb-3 leading-relaxed">
                    {p.systemPrompt.slice(0, 200)}...
                  </p>
                  <div className="flex items-center gap-3 text-xs text-od-text2">
                    <span>Температура: <span className="text-od-text">{p.temperature}</span></span>
                    <span>Макс. токенов: <span className="text-od-text">{p.maxTokens}</span></span>
                    <span>Контекст: <span className="text-od-text">{p.contextMessages} сообщ.</span></span>
                    <span>Стоп: <code className="text-od-cyan">{p.stopToken}</code></span>
                  </div>
                </div>
                <div className="flex items-center gap-1 flex-shrink-0">
                  <button className="od-btn-ghost p-2" onClick={() => setEditing(p)} title="Редактировать">
                    <Edit3 size={14} />
                  </button>
                  <button className="od-btn-ghost p-2 hover:text-od-red" onClick={() => removePrompt(p.id)} title="Удалить">
                    <Trash2 size={14} />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {editing !== null && (
        <PromptEditor
          prompt={editing === 'new' ? undefined : editing}
          onSave={handleSave}
          onClose={() => setEditing(null)}
        />
      )}
    </div>
  );
}
