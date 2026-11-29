import { useCallback, useEffect, useRef, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Download,
  Pause,
  Play,
  Printer,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { StoryPanelCard } from './components/StoryPanelCard';
import {
  STORY_MORAL,
  STORY_PANELS,
  STORY_TITLE,
  StoryPanel,
} from './data/storybook';
import { exportSixPanelStorybookPng } from './utils/exportStorybookPage';

export default function App() {
  const [showBubbles, setShowBubbles] = useState<boolean>(true);
  const [activePanelIndex, setActivePanelIndex] = useState<number | null>(null);
  const [isReading, setIsReading] = useState<boolean>(false);
  const [voiceEnabled, setVoiceEnabled] = useState<boolean>(true);
  const [lightboxPanel, setLightboxPanel] = useState<StoryPanel | null>(null);
  const [isExporting, setIsExporting] = useState<boolean>(false);

  const timerRef = useRef<number | null>(null);

  useEffect(() => {
    document.title = `${STORY_TITLE} — Watercolor Storybook`;
  }, []);

  const stopReading = useCallback(() => {
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
    setIsReading(false);
    setActivePanelIndex(null);
  }, []);

  const playPanelStep = useCallback(
    (index: number) => {
      if (index >= STORY_PANELS.length) {
        stopReading();
        return;
      }

      setActivePanelIndex(index);
      const panel = STORY_PANELS[index];

      // Scroll smoothly into view if offscreen
      const el = document.getElementById(`panel-${panel.id}`);
      el?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });

      const advance = () => {
        timerRef.current = window.setTimeout(() => {
          playPanelStep(index + 1);
        }, 700);
      };

      if (voiceEnabled && typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel();
        const textToRead =
          index === STORY_PANELS.length - 1
            ? `${panel.caption} Moral of the story: ${STORY_MORAL}`
            : panel.caption;
        const utter = new SpeechSynthesisUtterance(textToRead);
        utter.rate = 0.94;
        utter.pitch = 1.05;
        utter.onend = advance;
        utter.onerror = advance;
        window.speechSynthesis.speak(utter);
      } else {
        timerRef.current = window.setTimeout(() => {
          playPanelStep(index + 1);
        }, 4200);
      }
    },
    [stopReading, voiceEnabled],
  );

  const handleToggleReadStory = () => {
    if (isReading) {
      stopReading();
    } else {
      setIsReading(true);
      playPanelStep(0);
    }
  };

  useEffect(() => {
    return () => {
      if (timerRef.current !== null) window.clearTimeout(timerRef.current);
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
    };
  }, []);

  // Lightbox keyboard navigation
  useEffect(() => {
    if (!lightboxPanel) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setLightboxPanel(null);
      } else if (e.key === 'ArrowRight') {
        const idx = STORY_PANELS.findIndex((p) => p.id === lightboxPanel.id);
        setLightboxPanel(STORY_PANELS[(idx + 1) % STORY_PANELS.length]);
      } else if (e.key === 'ArrowLeft') {
        const idx = STORY_PANELS.findIndex((p) => p.id === lightboxPanel.id);
        setLightboxPanel(
          STORY_PANELS[(idx - 1 + STORY_PANELS.length) % STORY_PANELS.length],
        );
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [lightboxPanel]);

  const handleDownloadPage = async () => {
    if (isExporting) return;
    setIsExporting(true);
    try {
      await exportSixPanelStorybookPng(showBubbles);
    } finally {
      setIsExporting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#f6f8f4] text-[#1c261d] flex flex-col">
      {/* Clean Three-Zone Top Bar */}
      <header className="w-full border-b border-[#dde4d7] bg-white/85 backdrop-blur-sm sticky top-0 z-30">
        <div className="max-w-7xl mx-auto px-6 py-3.5 flex items-center justify-between gap-8">
          <a
            href="#storybook-page"
            className="font-display text-lg font-semibold tracking-tight text-[#1a3c22] whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1e5631] rounded"
          >
            {STORY_TITLE}
          </a>

          <nav
            aria-label="Storybook sections"
            className="hidden md:flex items-center gap-6 text-sm font-medium text-[#4a5d4c]"
          >
            <a
              href="#storybook-page"
              className="hover:text-[#1a3c22] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              Story Page
            </a>
            <a
              href="#panel-1"
              className="hover:text-[#1a3c22] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              Panels 1–3
            </a>
            <a
              href="#panel-4"
              className="hover:text-[#1a3c22] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              Panels 4–5
            </a>
            <a
              href="#moral"
              className="hover:text-[#1a3c22] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              The Moral
            </a>
          </nav>

          <div className="flex items-center shrink-0">
            <button
              type="button"
              onClick={handleToggleReadStory}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#1e5631] text-white text-xs font-semibold hover:bg-[#174426] transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1e5631]"
            >
              {isReading ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
              <span>{isReading ? 'Stop Story' : 'Play Story'}</span>
            </button>
          </div>
        </div>
      </header>

      {/* Single-Page 6-Panel Storybook Sheet */}
      <main id="storybook-page" className="flex-1 w-full max-w-7xl mx-auto px-6 py-8 sm:py-10">
        {/* Storybook Sheet Container */}
        <section className="rounded-3xl bg-[#fcfdf9] border border-[#d7e0cf] shadow-sm p-6 sm:p-10">
          {/* Storybook Title & Action Toolbar */}
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 pb-8 border-b border-[#e4eadf]">
            <div>
              <p className="text-xs font-medium text-[#3b6a46]">
                Watercolor Storybook · 5 Panels on One Page · Bright Green Forest
              </p>
              <h1 className="mt-1.5 font-display text-3xl sm:text-5xl font-semibold tracking-tight text-[#193b21] text-balance">
                {STORY_TITLE}
              </h1>
              <p className="mt-2 text-sm text-[#4a5d4c] max-w-2xl leading-relaxed">
                Featuring a clever orange fox with big smart eyes, a big greedy grey wolf, and a
                small gentle white sheep.
              </p>
            </div>

            {/* Workspace Toolbar */}
            <div className="no-print flex flex-wrap items-center gap-2.5 shrink-0">
              <div
                role="group"
                aria-label="Speech bubble visibility"
                className="flex items-center p-1 rounded-lg bg-[#edf2e8] border border-[#d7e0cf]"
              >
                <button
                  type="button"
                  onClick={() => setShowBubbles(true)}
                  className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                    showBubbles
                      ? 'bg-white text-[#193b21] shadow-xs'
                      : 'text-[#4c604f] hover:text-[#193b21]'
                  }`}
                >
                  Speech Bubbles
                </button>
                <button
                  type="button"
                  onClick={() => setShowBubbles(false)}
                  className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                    !showBubbles
                      ? 'bg-white text-[#193b21] shadow-xs'
                      : 'text-[#4c604f] hover:text-[#193b21]'
                  }`}
                >
                  Art Only
                </button>
              </div>

              <button
                type="button"
                onClick={() => setVoiceEnabled((v) => !v)}
                className="inline-flex items-center gap-1.5 min-h-[40px] px-3 py-2 rounded-lg bg-[#edf2e8] text-[#223926] text-xs font-medium hover:bg-[#e1ead9] transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1e5631]"
              >
                {voiceEnabled ? (
                  <Volume2 className="w-4 h-4 text-[#1e5631]" />
                ) : (
                  <VolumeX className="w-4 h-4 text-[#5d6e60]" />
                )}
                <span>{voiceEnabled ? 'Read Aloud On' : 'Silent Mode'}</span>
              </button>

              <button
                type="button"
                onClick={handleDownloadPage}
                disabled={isExporting}
                className="inline-flex items-center gap-1.5 min-h-[40px] px-3.5 py-2 rounded-lg bg-[#edf2e8] text-[#223926] text-xs font-medium hover:bg-[#e1ead9] disabled:opacity-60 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1e5631]"
              >
                <Download className="w-4 h-4 text-[#1e5631]" />
                <span>{isExporting ? 'Saving Page...' : 'Download Storybook Page'}</span>
              </button>

              <button
                type="button"
                onClick={() => window.print()}
                className="inline-flex items-center gap-1.5 min-h-[40px] px-3 py-2 rounded-lg bg-[#edf2e8] text-[#223926] text-xs font-medium hover:bg-[#e1ead9] transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1e5631]"
              >
                <Printer className="w-4 h-4 text-[#1e5631]" />
                <span className="hidden sm:inline">Print</span>
              </button>
            </div>
          </div>

          {/* 5 Panels in One Balanced Storybook Page (3 top + 2 bottom on desktop) */}
          <div className="mt-8 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-6 gap-6">
            {STORY_PANELS.map((panel, index) => (
              <div
                key={panel.id}
                className={
                  index < 3
                    ? 'lg:col-span-2'
                    : index === 3
                      ? 'lg:col-span-3'
                      : 'md:col-span-2 lg:col-span-3'
                }
              >
                <StoryPanelCard
                  panel={panel}
                  showBubbles={showBubbles}
                  isHighlighted={activePanelIndex === index}
                  onOpenLightbox={setLightboxPanel}
                />
              </div>
            ))}
          </div>

          {/* Moral Footer of the Storybook Page */}
          <div
            id="moral"
            className="mt-10 pt-8 border-t border-[#e4eadf] flex flex-col sm:flex-row items-center justify-between gap-4 text-center sm:text-left"
          >
            <div>
              <p className="text-xs font-semibold text-[#3b6a46]">Moral of the Story</p>
              <p className="mt-1 font-display text-2xl sm:text-3xl font-semibold text-[#193b21]">
                “{STORY_MORAL}”
              </p>
            </div>
            <p className="text-xs text-[#546856] max-w-xs">
              Click any panel to inspect the watercolor illustration up close, or press Play Story
              for a guided read-along.
            </p>
          </div>
        </section>
      </main>

      <footer className="w-full border-t border-[#dde4d7] mt-6">
        <div className="max-w-7xl mx-auto px-6 py-4 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-[#566a58]">
          <span>{STORY_TITLE} · Soft Watercolor Storybook</span>
          <span>Moral: {STORY_MORAL}</span>
        </div>
      </footer>

      {/* Fullscreen Panel Lightbox */}
      {lightboxPanel && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={lightboxPanel.title}
          onClick={() => setLightboxPanel(null)}
          className="fixed inset-0 z-50 bg-[#101c13]/85 backdrop-blur-sm flex items-center justify-center p-4 sm:p-8"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="relative w-full max-w-4xl rounded-2xl bg-[#fcfdf9] border border-[#d7e0cf] shadow-2xl overflow-hidden"
          >
            <div className="flex items-center justify-between px-5 py-3.5 border-b border-[#e4eadf]">
              <div className="flex items-center gap-2 text-sm">
                <span className="font-semibold text-[#1e5631]">Panel {lightboxPanel.id}</span>
                <span aria-hidden="true" className="text-[#94a696]">
                  ·
                </span>
                <span className="font-display font-semibold text-[#193b21]">
                  {lightboxPanel.title.split('·')[1]?.trim()}
                </span>
              </div>
              <button
                type="button"
                onClick={() => setLightboxPanel(null)}
                aria-label="Close panel preview"
                className="w-9 h-9 inline-flex items-center justify-center rounded-lg hover:bg-[#edf2e8] text-[#223926] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1e5631]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="relative aspect-[4/3] bg-[#edf2e8]">
              <img
                src={lightboxPanel.imageSrc}
                alt={lightboxPanel.alt}
                referrerPolicy="no-referrer"
                className="w-full h-full object-contain"
              />
              {showBubbles && lightboxPanel.speechBubble && (
                <div className="absolute top-4 left-4 max-w-[65%] rounded-xl bg-[#fffdf7]/95 border border-[#2c432f]/25 px-4 py-2.5 shadow-sm">
                  <p className="text-xs font-semibold text-[#23542e]">
                    {lightboxPanel.speechBubble.speaker}
                  </p>
                  <p className="mt-0.5 text-sm font-medium text-[#1b271c]">
                    “{lightboxPanel.speechBubble.text}”
                  </p>
                </div>
              )}
            </div>

            <div className="px-5 py-4 flex items-center justify-between gap-4 bg-white border-t border-[#e4eadf]">
              <p className="text-sm text-[#222d23] leading-relaxed">{lightboxPanel.caption}</p>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  aria-label="Previous panel"
                  onClick={() => {
                    const idx = STORY_PANELS.findIndex((p) => p.id === lightboxPanel.id);
                    setLightboxPanel(
                      STORY_PANELS[(idx - 1 + STORY_PANELS.length) % STORY_PANELS.length],
                    );
                  }}
                  className="w-10 h-10 inline-flex items-center justify-center rounded-lg bg-[#edf2e8] hover:bg-[#e1ead9] text-[#1e5631] transition-colors"
                >
                  <ChevronLeft className="w-5 h-5" />
                </button>
                <button
                  type="button"
                  aria-label="Next panel"
                  onClick={() => {
                    const idx = STORY_PANELS.findIndex((p) => p.id === lightboxPanel.id);
                    setLightboxPanel(STORY_PANELS[(idx + 1) % STORY_PANELS.length]);
                  }}
                  className="w-10 h-10 inline-flex items-center justify-center rounded-lg bg-[#edf2e8] hover:bg-[#e1ead9] text-[#1e5631] transition-colors"
                >
                  <ChevronRight className="w-5 h-5" />
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
