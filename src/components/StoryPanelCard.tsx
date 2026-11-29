import React, { useState } from 'react';
import { Maximize2 } from 'lucide-react';
import { StoryPanel } from '../data/storybook';

interface StoryPanelCardProps {
  panel: StoryPanel;
  showBubbles: boolean;
  isHighlighted: boolean;
  onOpenLightbox: (panel: StoryPanel) => void;
}

export const StoryPanelCard: React.FC<StoryPanelCardProps> = ({
  panel,
  showBubbles,
  isHighlighted,
  onOpenLightbox,
}) => {
  const [imgFailed, setImgFailed] = useState(false);

  return (
    <article
      id={`panel-${panel.id}`}
      className={`h-full group flex flex-col rounded-2xl bg-white border transition-all duration-200 overflow-hidden ${
        isHighlighted
          ? 'border-[#1e5631] ring-2 ring-[#1e5631]/25 shadow-md'
          : 'border-[#dce3d5] hover:border-[#b9c8ae] shadow-sm'
      }`}
    >
      {/* 4:3 Watercolor Illustration Slot */}
      <div className="relative w-full aspect-[4/3] bg-[#edf2e8] overflow-hidden">
        {!imgFailed ? (
          <img
            src={panel.imageSrc}
            alt={panel.alt}
            referrerPolicy="no-referrer"
            onError={() => setImgFailed(true)}
            className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.02]"
          />
        ) : (
          <div className="w-full h-full flex flex-col items-center justify-center p-6 text-center bg-gradient-to-br from-[#eef4e8] to-[#dde8d3]">
            <svg
              viewBox="0 0 64 64"
              className="w-12 h-12 text-[#2d623b] mb-2"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              aria-hidden="true"
            >
              <path d="M12 46c8-18 16-24 20-24s12 6 20 24H12Z" />
              <circle cx="44" cy="18" r="6" />
            </svg>
            <p className="font-display text-sm font-semibold text-[#1e4627]">
              {panel.title}
            </p>
          </div>
        )}

        {/* Crisp Storybook Speech Bubble Overlay */}
        {showBubbles && panel.speechBubble && (
          <div
            className={`absolute top-3 ${
              panel.speechBubble.position === 'top-right' ? 'right-3' : 'left-3'
            } max-w-[74%] rounded-xl bg-[#fffdf7]/95 border border-[#2c432f]/25 px-3 py-2 shadow-sm pointer-events-none`}
          >
            <p className="text-[11px] font-semibold text-[#23542e]">
              {panel.speechBubble.speaker}
            </p>
            <p className="mt-0.5 text-xs font-medium text-[#1b271c] leading-snug">
              “{panel.speechBubble.text}”
            </p>
          </div>
        )}

        {/* Zoom / Lightbox Trigger */}
        <button
          type="button"
          onClick={() => onOpenLightbox(panel)}
          aria-label={`Inspect ${panel.title}`}
          className="no-print absolute bottom-2.5 right-2.5 inline-flex items-center justify-center w-9 h-9 rounded-lg bg-white/90 text-[#1d3120] border border-[#cad5c2] opacity-0 group-hover:opacity-100 focus-visible:opacity-100 hover:bg-white transition-opacity focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1e5631]"
        >
          <Maximize2 className="w-4 h-4" />
        </button>
      </div>

      {/* Panel Narrative Caption */}
      <div className="p-4 flex-1 flex flex-col justify-between">
        <div>
          <div className="flex items-center gap-2 text-xs text-[#4f6452]">
            <span className="font-semibold text-[#1e5631]">Panel {panel.id}</span>
            <span aria-hidden="true">·</span>
            <span>{panel.title.split('·')[1]?.trim()}</span>
          </div>
          <p className="mt-1.5 text-sm text-[#222d23] leading-relaxed">
            {panel.caption}
          </p>
        </div>
      </div>
    </article>
  );
};
