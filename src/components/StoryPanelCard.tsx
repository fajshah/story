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
  const [src, setSrc] = useState(panel.imageSrc);
  const [imgFailed, setImgFailed] = useState(false);

  const handleImageError = () => {
    if (src !== panel.fallbackSrc) {
      setSrc(panel.fallbackSrc);
    } else {
      setImgFailed(true);
    }
  };

  return (
    <article
      id={`panel-${panel.id}`}
      className={`h-full group flex flex-col rounded-2xl bg-white border transition-all duration-200 overflow-hidden ${
        isHighlighted
          ? 'border-[#1e5631] ring-2 ring-[#1e5631]/25 shadow-md'
          : 'border-[#dce3d5] hover:border-[#b9c8ae] shadow-sm'
      }`}
    >
      {/* Full 3:2 Watercolor Illustration Slot (Zero cropping, unobstructed artwork) */}
      <div className="relative w-full aspect-[3/2] bg-[#edf2e8] overflow-hidden">
        {!imgFailed ? (
          <img
            src={src}
            alt={panel.alt}
            decoding="async"
            referrerPolicy="no-referrer"
            onError={handleImageError}
            className="w-full h-full object-contain transition-transform duration-300 group-hover:scale-[1.015]"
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

        {/* Zoom / Lightbox Trigger */}
        <button
          type="button"
          onClick={() => onOpenLightbox(panel)}
          aria-label={`Inspect ${panel.title}`}
          className="no-print absolute bottom-2.5 right-2.5 inline-flex items-center justify-center w-9 h-9 rounded-lg bg-white/90 text-[#1d3120] border border-[#cad5c2] opacity-85 sm:opacity-0 sm:group-hover:opacity-100 focus-visible:opacity-100 hover:bg-white transition-opacity focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1e5631]"
        >
          <Maximize2 className="w-4 h-4" />
        </button>
      </div>

      {/* Speech Dialogue + Panel Narrative Caption (placed cleanly below the image so artwork is never covered) */}
      <div className="p-4 flex-1 flex flex-col justify-between gap-2.5">
        <div>
          <div className="flex items-center gap-2 text-xs text-[#4f6452]">
            <span className="font-semibold text-[#1e5631]">Panel {panel.id}</span>
            <span aria-hidden="true">·</span>
            <span>{panel.title.split('·')[1]?.trim()}</span>
          </div>

          {showBubbles && panel.speechBubble && (
            <div className="mt-2 rounded-xl bg-[#f7faf3] border border-[#d6e2cd] px-3 py-2">
              <p className="text-[11px] font-semibold text-[#23542e]">
                {panel.speechBubble.speaker} says:
              </p>
              <p className="mt-0.5 text-xs font-medium text-[#1b271c] leading-snug">
                “{panel.speechBubble.text}”
              </p>
            </div>
          )}

          <p className="mt-2 text-sm text-[#222d23] leading-relaxed">
            {panel.caption}
          </p>
        </div>
      </div>
    </article>
  );
};
