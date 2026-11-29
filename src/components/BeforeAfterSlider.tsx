import React, { useState } from 'react';
import { ArrowLeftRight } from 'lucide-react';

interface BeforeAfterSliderProps {
  beforeImage: string;
  afterImage: string;
  beforeLabel?: string;
  afterLabel?: string;
  height?: string;
}

export const BeforeAfterSlider: React.FC<BeforeAfterSliderProps> = ({
  beforeImage,
  afterImage,
  beforeLabel = 'Original Site Condition',
  afterLabel = 'Completed Extra Work',
  height = 'h-64 sm:h-80',
}) => {
  const [sliderPos, setSliderPos] = useState(50);

  const handleSliderChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setSliderPos(Number(e.target.value));
  };

  return (
    <div className={`relative ${height} w-full rounded-2xl overflow-hidden select-none shadow-sm border border-slate-200 bg-slate-900`}>
      {/* After image (Full background) */}
      <img
        src={afterImage}
        alt={afterLabel}
        className="absolute inset-0 w-full h-full object-cover"
      />
      <div className="absolute top-3 right-3 px-2.5 py-1 rounded-md bg-emerald-950/80 backdrop-blur-xs text-emerald-300 text-[11px] font-semibold border border-emerald-500/30">
        {afterLabel}
      </div>

      {/* Before image (Clipped with polygon) */}
      <div
        className="absolute inset-0 overflow-hidden"
        style={{
          clipPath: `polygon(0 0, ${sliderPos}% 0, ${sliderPos}% 100%, 0 100%)`,
        }}
      >
        <img
          src={beforeImage}
          alt={beforeLabel}
          className="absolute inset-0 w-full h-full object-cover"
        />
        <div className="absolute top-3 left-3 px-2.5 py-1 rounded-md bg-slate-950/80 backdrop-blur-xs text-slate-300 text-[11px] font-semibold border border-white/20">
          {beforeLabel}
        </div>
      </div>

      {/* Divider line & handle */}
      <div
        className="absolute top-0 bottom-0 w-0.5 bg-white shadow-lg pointer-events-none"
        style={{ left: `${sliderPos}%` }}
      >
        <div className="absolute top-1/2 -translate-y-1/2 -translate-x-1/2 w-8 h-8 rounded-full bg-white shadow-md border-2 border-blue-600 flex items-center justify-center text-blue-600">
          <ArrowLeftRight className="w-4 h-4" />
        </div>
      </div>

      {/* Transparent range input */}
      <input
        type="range"
        min="0"
        max="100"
        value={sliderPos}
        onChange={handleSliderChange}
        className="absolute inset-0 w-full h-full opacity-0 cursor-ew-resize z-20"
        aria-label="Drag to compare before and after site photos"
      />
    </div>
  );
};
