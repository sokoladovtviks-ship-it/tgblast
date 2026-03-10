import { useState, useRef, useEffect } from 'react';
import { Send, Bot, BotOff, MessageSquare, User } from 'lucide-react';
import { useAppStore } from '../store/appStore';

export default function Chats() {
  const { chats, accounts, selectedChatId, setSelectedChatId, sendMessage, toggleAi } = useAppStore();
  const [input, setInput] = useState('');
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const selectedChat = chats.find(c => c.id === selectedChatId);
  const selectedAccount = selectedChat ? accounts.find(a => a.id === selectedChat.accountId) : null;

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [selectedChat?.messages]);

  const handleSend = (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim() || !selectedChatId) return;
    sendMessage(selectedChatId, input.trim());
    setInput('');
  };

  const totalUnread = chats.reduce((s, c) => s + c.unreadCount, 0);

  return (
    <div className="flex-1 flex overflow-hidden page-transition">
      {/* Chat list */}
      <div className="w-64 flex-shrink-0 border-r border-od-border flex flex-col bg-od-bg2">
        <div className="p-3 border-b border-od-border">
          <div className="flex items-center justify-between">
            <span className="text-sm font-semibold text-od-white">Диалоги</span>
            {totalUnread > 0 && (
              <span className="bg-od-blue text-od-bg text-xs font-bold rounded-full px-1.5 py-0.5">
                {totalUnread}
              </span>
            )}
          </div>
        </div>

        <div className="flex-1 overflow-y-auto">
          {chats.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-40 text-od-text2 p-4 text-center">
              <MessageSquare size={24} className="mb-2 opacity-30" />
              <p className="text-xs">Нет диалогов. Запустите кампанию.</p>
            </div>
          ) : (
            chats.map(chat => {
              const acc = accounts.find(a => a.id === chat.accountId);
              const isSelected = chat.id === selectedChatId;
              return (
                <div
                  key={chat.id}
                  className={`flex items-center gap-2.5 px-3 py-2.5 cursor-pointer transition-colors border-b border-od-border/30 ${
                    isSelected ? 'bg-od-blue/10' : 'hover:bg-od-bg4/50'
                  }`}
                  onClick={() => setSelectedChatId(chat.id)}
                >
                  {/* Avatar */}
                  <div className="relative flex-shrink-0">
                    <div className={`w-9 h-9 rounded-full flex items-center justify-center text-sm font-semibold ${
                      isSelected ? 'bg-od-blue/30 text-od-blue' : 'bg-od-bg3 text-od-text2'
                    }`}>
                      {(chat.firstName || chat.username || '?').charAt(0).toUpperCase()}
                    </div>
                    {chat.aiActive && (
                      <div className="absolute -bottom-0.5 -right-0.5 w-3.5 h-3.5 rounded-full bg-od-purple flex items-center justify-center">
                        <Bot size={8} className="text-white" />
                      </div>
                    )}
                  </div>

                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between">
                      <span className={`text-sm font-medium truncate ${isSelected ? 'text-od-blue' : 'text-od-text'}`}>
                        {chat.firstName || chat.username || 'Неизвестный'}
                      </span>
                      <span className="text-xs text-od-text2 flex-shrink-0 ml-1">{chat.lastMessageAt}</span>
                    </div>
                    <div className="flex items-center justify-between mt-0.5">
                      <span className="text-xs text-od-text2 truncate">{chat.lastMessage}</span>
                      {chat.unreadCount > 0 && (
                        <span className="bg-od-blue text-od-bg text-xs font-bold rounded-full w-4 h-4 flex items-center justify-center flex-shrink-0 ml-1">
                          {chat.unreadCount}
                        </span>
                      )}
                    </div>
                    {acc && (
                      <div className="text-xs text-od-text2/60 truncate mt-0.5">
                        via {acc.firstName || acc.phone}
                      </div>
                    )}
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>

      {/* Chat window */}
      {selectedChat ? (
        <div className="flex-1 flex flex-col overflow-hidden">
          {/* Chat header */}
          <div className="flex items-center justify-between px-4 py-3 border-b border-od-border bg-od-bg2 flex-shrink-0">
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 rounded-full bg-od-bg3 flex items-center justify-center">
                <span className="text-sm font-semibold text-od-text">
                  {(selectedChat.firstName || selectedChat.username || '?').charAt(0).toUpperCase()}
                </span>
              </div>
              <div>
                <div className="text-sm font-semibold text-od-white">
                  {selectedChat.firstName || selectedChat.username || 'Неизвестный'}
                </div>
                {selectedChat.username && (
                  <div className="text-xs text-od-blue">@{selectedChat.username}</div>
                )}
              </div>
            </div>

            <div className="flex items-center gap-2">
              {selectedAccount && (
                <span className="text-xs text-od-text2 bg-od-bg3 px-2 py-1 rounded">
                  via {selectedAccount.firstName || selectedAccount.phone}
                </span>
              )}
              <button
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${
                  selectedChat.aiActive
                    ? 'bg-od-purple/20 text-od-purple border border-od-purple/30 hover:bg-od-purple/30'
                    : 'bg-od-bg3 text-od-text2 border border-od-border hover:text-od-text'
                }`}
                onClick={() => toggleAi(selectedChat.id)}
              >
                {selectedChat.aiActive ? <Bot size={13} /> : <BotOff size={13} />}
                {selectedChat.aiActive ? 'AI включён' : 'AI выключен'}
              </button>
            </div>
          </div>

          {/* Messages */}
          <div className="flex-1 overflow-y-auto p-4 space-y-3">
            {selectedChat.messages.map(msg => (
              <div key={msg.id} className={`flex ${msg.role === 'outgoing' || msg.role === 'ai' ? 'justify-end' : 'justify-start'}`}>
                <div className={`max-w-[70%] ${msg.role === 'incoming' ? 'order-2' : ''}`}>
                  {msg.role === 'incoming' && (
                    <div className="flex items-center gap-1.5 mb-1 ml-1">
                      <div className="w-5 h-5 rounded-full bg-od-bg3 flex items-center justify-center">
                        <User size={10} className="text-od-text2" />
                      </div>
                      <span className="text-xs text-od-text2">{selectedChat.firstName || selectedChat.username}</span>
                    </div>
                  )}
                  {(msg.role === 'outgoing' || msg.role === 'ai') && (
                    <div className="flex items-center justify-end gap-1.5 mb-1 mr-1">
                      <span className="text-xs text-od-text2">
                        {msg.role === 'ai' ? 'AI' : selectedAccount?.firstName || 'Вы'}
                      </span>
                      {msg.role === 'ai' && <Bot size={11} className="text-od-purple" />}
                    </div>
                  )}
                  <div className={`rounded-2xl px-3.5 py-2.5 text-sm leading-relaxed whitespace-pre-wrap break-words ${
                    msg.role === 'incoming'
                      ? 'bg-od-bg3 text-od-text rounded-tl-sm'
                      : msg.role === 'ai'
                      ? 'bg-od-purple/20 text-od-text border border-od-purple/20 rounded-tr-sm'
                      : 'bg-od-blue text-od-bg rounded-tr-sm'
                  }`}>
                    {msg.text}
                  </div>
                  <div className={`text-xs text-od-text2 mt-1 ${msg.role === 'incoming' ? 'ml-1' : 'mr-1 text-right'}`}>
                    {msg.timestamp}
                    {msg.role !== 'incoming' && (
                      <span className="ml-1">{msg.isRead ? '✓✓' : '✓'}</span>
                    )}
                  </div>
                </div>
              </div>
            ))}

            {/* Typing indicator */}
            {selectedChat.aiActive && (
              <div className="flex justify-end">
                <div className="bg-od-purple/10 border border-od-purple/20 rounded-2xl rounded-tr-sm px-4 py-2.5">
                  <div className="flex items-center gap-1">
                    <span className="typing-dot w-1.5 h-1.5 rounded-full bg-od-purple" />
                    <span className="typing-dot w-1.5 h-1.5 rounded-full bg-od-purple" />
                    <span className="typing-dot w-1.5 h-1.5 rounded-full bg-od-purple" />
                  </div>
                </div>
              </div>
            )}

            <div ref={messagesEndRef} />
          </div>

          {/* Input */}
          <div className="p-3 border-t border-od-border bg-od-bg2 flex-shrink-0">
            {selectedChat.aiActive && (
              <div className="flex items-center gap-1.5 mb-2 px-1">
                <Bot size={11} className="text-od-purple" />
                <span className="text-xs text-od-purple">AI управляет диалогом. Введите сообщение для ручного ответа.</span>
              </div>
            )}
            <form onSubmit={handleSend} className="flex items-end gap-2">
              <textarea
                className="od-textarea flex-1 resize-none min-h-[40px] max-h-32 py-2.5"
                placeholder="Написать сообщение..."
                value={input}
                onChange={e => setInput(e.target.value)}
                onKeyDown={e => {
                  if (e.key === 'Enter' && !e.shiftKey) {
                    e.preventDefault();
                    handleSend(e);
                  }
                }}
                rows={1}
              />
              <button type="submit" className="od-btn-primary p-2.5 flex-shrink-0" disabled={!input.trim()}>
                <Send size={15} />
              </button>
            </form>
            <p className="text-xs text-od-text2 mt-1.5 px-1">Enter — отправить · Shift+Enter — новая строка</p>
          </div>
        </div>
      ) : (
        <div className="flex-1 flex flex-col items-center justify-center text-od-text2">
          <MessageSquare size={48} className="mb-4 opacity-20" />
          <p className="text-sm">Выберите диалог слева</p>
          <p className="text-xs mt-1 opacity-70">или запустите кампанию для начала рассылки</p>
        </div>
      )}
    </div>
  );
}
