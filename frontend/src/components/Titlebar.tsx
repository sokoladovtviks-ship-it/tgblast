import { Minus, Square, X, Send } from 'lucide-react';

export default function Titlebar() {
  const handleMinimize = () => (window as any).electronAPI?.minimize?.();
  const handleMaximize = () => (window as any).electronAPI?.maximize?.();
  const handleClose    = () => (window as any).electronAPI?.close?.();

  return (
    <div className="flex items-center justify-between h-9 bg-od-bg px-4 border-b border-od-border drag-region flex-shrink-0 select-none">
      {/* Logo */}
      <div className="flex items-center gap-2 no-drag">
        <div className="w-5 h-5 rounded bg-od-blue/20 flex items-center justify-center">
          <Send size={11} className="text-od-blue" />
        </div>
        <span className="text-xs font-semibold text-od-text tracking-wide">TGBlast</span>
        <span className="text-xs text-od-text2 ml-1">v1.0.0</span>
      </div>

      {/* Window controls */}
      <div className="flex items-center no-drag">
        <button
          onClick={handleMinimize}
          className="w-8 h-8 flex items-center justify-center text-od-text2 hover:text-od-text hover:bg-od-bg4 transition-colors rounded"
        >
          <Minus size={13} />
        </button>
        <button
          onClick={handleMaximize}
          className="w-8 h-8 flex items-center justify-center text-od-text2 hover:text-od-text hover:bg-od-bg4 transition-colors rounded"
        >
          <Square size={12} />
        </button>
        <button
          onClick={handleClose}
          className="w-8 h-8 flex items-center justify-center text-od-text2 hover:text-od-red hover:bg-od-red/10 transition-colors rounded"
        >
          <X size={13} />
        </button>
      </div>
    </div>
  );
}
