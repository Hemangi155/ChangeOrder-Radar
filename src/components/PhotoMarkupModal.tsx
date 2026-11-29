import React, { useRef, useState, useEffect } from 'react';
import { ArrowUpRight, Circle, PenTool, Type, Undo2, X, Check } from 'lucide-react';

interface PhotoMarkupModalProps {
  open: boolean;
  onClose: () => void;
  imageUrl: string;
  onSaveMarkedImage: (markedDataUrl: string) => void;
}

export const PhotoMarkupModal: React.FC<PhotoMarkupModalProps> = ({
  open,
  onClose,
  imageUrl,
  onSaveMarkedImage,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [tool, setTool] = useState<'pen' | 'arrow' | 'circle' | 'text'>('arrow');
  const [color, setColor] = useState('#ef4444'); // Red default for construction site annotations
  const [textInput, setTextInput] = useState('');
  const [history, setHistory] = useState<ImageData[]>([]);
  const [isDrawing, setIsDrawing] = useState(false);
  const [startPos, setStartPos] = useState({ x: 0, y: 0 });

  useEffect(() => {
    if (!open) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.src = imageUrl;
    img.onload = () => {
      canvas.width = Math.min(img.naturalWidth || 800, 900);
      canvas.height = (canvas.width * (img.naturalHeight || 600)) / (img.naturalWidth || 800);
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
      setHistory([ctx.getImageData(0, 0, canvas.width, canvas.height)]);
    };
  }, [open, imageUrl]);

  if (!open) return null;

  const saveHistoryState = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    setHistory((prev) => [...prev, ctx.getImageData(0, 0, canvas.width, canvas.height)]);
  };

  const handleUndo = () => {
    if (history.length <= 1) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const newHist = history.slice(0, -1);
    const last = newHist[newHist.length - 1];
    ctx.putImageData(last, 0, 0);
    setHistory(newHist);
  };

  const getPos = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return { x: 0, y: 0 };
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;
    return {
      x: (e.clientX - rect.left) * scaleX,
      y: (e.clientY - rect.top) * scaleY,
    };
  };

  const handleMouseDown = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const pos = getPos(e);
    setStartPos(pos);
    setIsDrawing(true);

    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    if (tool === 'pen') {
      ctx.beginPath();
      ctx.moveTo(pos.x, pos.y);
      ctx.strokeStyle = color;
      ctx.lineWidth = 4;
      ctx.lineCap = 'round';
    } else if (tool === 'text' && textInput) {
      ctx.fillStyle = color;
      ctx.font = 'bold 20px Inter, sans-serif';
      ctx.fillText(textInput, pos.x, pos.y);
      saveHistoryState();
      setIsDrawing(false);
    }
  };

  const handleMouseMove = (e: React.MouseEvent<HTMLCanvasElement>) => {
    if (!isDrawing) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const pos = getPos(e);

    if (tool === 'pen') {
      ctx.lineTo(pos.x, pos.y);
      ctx.stroke();
    }
  };

  const handleMouseUp = (e: React.MouseEvent<HTMLCanvasElement>) => {
    if (!isDrawing) return;
    setIsDrawing(false);
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const pos = getPos(e);

    if (tool === 'circle') {
      const radius = Math.hypot(pos.x - startPos.x, pos.y - startPos.y);
      ctx.beginPath();
      ctx.arc(startPos.x, startPos.y, radius, 0, Math.PI * 2);
      ctx.strokeStyle = color;
      ctx.lineWidth = 4;
      ctx.stroke();
      saveHistoryState();
    } else if (tool === 'arrow') {
      // Draw arrow
      ctx.beginPath();
      ctx.moveTo(startPos.x, startPos.y);
      ctx.lineTo(pos.x, pos.y);
      ctx.strokeStyle = color;
      ctx.lineWidth = 4;
      ctx.stroke();

      // Arrowhead
      const angle = Math.atan2(pos.y - startPos.y, pos.x - startPos.x);
      ctx.beginPath();
      ctx.moveTo(pos.x, pos.y);
      ctx.lineTo(pos.x - 18 * Math.cos(angle - Math.PI / 6), pos.y - 18 * Math.sin(angle - Math.PI / 6));
      ctx.lineTo(pos.x - 18 * Math.cos(angle + Math.PI / 6), pos.y - 18 * Math.sin(angle + Math.PI / 6));
      ctx.closePath();
      ctx.fillStyle = color;
      ctx.fill();
      saveHistoryState();
    } else if (tool === 'pen') {
      saveHistoryState();
    }
  };

  const handleSave = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    onSaveMarkedImage(canvas.toDataURL('image/png'));
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-xs">
      <div className="bg-slate-900 rounded-2xl shadow-2xl border border-slate-800 max-w-4xl w-full flex flex-col overflow-hidden text-white">
        {/* Toolbar Header */}
        <div className="px-5 py-3 border-b border-slate-800 flex flex-wrap items-center justify-between gap-3 bg-slate-950">
          <div className="flex items-center gap-2">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-400">
              Site Photo Markup Tool
            </span>
          </div>

          {/* Tools */}
          <div className="flex items-center gap-1.5 bg-slate-900 p-1 rounded-xl border border-slate-800">
            <button
              type="button"
              onClick={() => setTool('arrow')}
              className={`p-1.5 rounded-lg text-xs font-medium flex items-center gap-1 ${
                tool === 'arrow' ? 'bg-blue-600 text-white' : 'text-slate-400 hover:text-white'
              }`}
            >
              <ArrowUpRight className="w-4 h-4" /> Arrow
            </button>
            <button
              type="button"
              onClick={() => setTool('circle')}
              className={`p-1.5 rounded-lg text-xs font-medium flex items-center gap-1 ${
                tool === 'circle' ? 'bg-blue-600 text-white' : 'text-slate-400 hover:text-white'
              }`}
            >
              <Circle className="w-4 h-4" /> Circle
            </button>
            <button
              type="button"
              onClick={() => setTool('pen')}
              className={`p-1.5 rounded-lg text-xs font-medium flex items-center gap-1 ${
                tool === 'pen' ? 'bg-blue-600 text-white' : 'text-slate-400 hover:text-white'
              }`}
            >
              <PenTool className="w-4 h-4" /> Pen
            </button>
            <button
              type="button"
              onClick={() => setTool('text')}
              className={`p-1.5 rounded-lg text-xs font-medium flex items-center gap-1 ${
                tool === 'text' ? 'bg-blue-600 text-white' : 'text-slate-400 hover:text-white'
              }`}
            >
              <Type className="w-4 h-4" /> Label Text
            </button>
          </div>

          {/* Color pickers */}
          <div className="flex items-center gap-1.5">
            {['#ef4444', '#f59e0b', '#3b82f6', '#10b981', '#ffffff'].map((c) => (
              <button
                key={c}
                type="button"
                onClick={() => setColor(c)}
                style={{ backgroundColor: c }}
                className={`w-6 h-6 rounded-full border-2 ${
                  color === c ? 'border-white scale-110' : 'border-transparent'
                }`}
              />
            ))}
            <button
              type="button"
              onClick={handleUndo}
              disabled={history.length <= 1}
              className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 disabled:opacity-40 ml-2"
            >
              <Undo2 className="w-4 h-4" />
            </button>
          </div>

          <button type="button" onClick={onClose} className="text-slate-400 hover:text-white">
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Text Input Drawer if Text Tool selected */}
        {tool === 'text' && (
          <div className="px-5 py-2 bg-slate-800/80 border-b border-slate-700 flex items-center gap-2">
            <span className="text-xs text-slate-300">Text to place:</span>
            <input
              type="text"
              value={textInput}
              onChange={(e) => setTextInput(e.target.value)}
              placeholder="e.g. Extra Chasing 1200mm"
              className="px-3 py-1 rounded bg-slate-900 border border-slate-700 text-xs text-white flex-1"
            />
            <span className="text-[11px] text-slate-400">Click on photo to place</span>
          </div>
        )}

        {/* Canvas Area */}
        <div className="p-4 flex items-center justify-center overflow-auto max-h-[70vh]">
          <canvas
            ref={canvasRef}
            onMouseDown={handleMouseDown}
            onMouseMove={handleMouseMove}
            onMouseUp={handleMouseUp}
            className="rounded-xl border border-slate-800 cursor-crosshair shadow-lg max-w-full"
          />
        </div>

        {/* Footer Actions */}
        <div className="px-5 py-3 border-t border-slate-800 flex justify-end gap-2.5 bg-slate-950">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl border border-slate-700 hover:bg-slate-800 text-xs font-semibold text-slate-300"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleSave}
            className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-xs font-semibold text-white inline-flex items-center gap-1.5"
          >
            <Check className="w-3.5 h-3.5" /> Save Annotated Photo
          </button>
        </div>
      </div>
    </div>
  );
};
