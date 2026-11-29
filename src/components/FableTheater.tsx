import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Download,
  Maximize2,
  Minimize2,
  Pause,
  Play,
  RotateCcw,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { FableAudioEngine } from '../fable/audio';
import { renderFableFrame } from '../fable/renderer';
import {
  FABLE_ACTS,
  TOTAL_DURATION,
  clamp,
  getActAtTime,
} from '../fable/types';

interface FableTheaterProps {
  currentTime: number;
  isPlaying: boolean;
  onTimeChange: (nextTime: number) => void;
  onPlayStateChange: (playing: boolean) => void;
  onAudioUnlockRequest?: number;
}

function formatClock(sec: number): string {
  const s = Math.max(0, Math.floor(sec));
  const mins = Math.floor(s / 60);
  const rem = s % 60;
  return `${String(mins).padStart(2, '0')}:${String(rem).padStart(2, '0')}`;
}

export const FableTheater: React.FC<FableTheaterProps> = ({
  currentTime,
  isPlaying,
  onTimeChange,
  onPlayStateChange,
  onAudioUnlockRequest = 0,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const stageRef = useRef<HTMLDivElement | null>(null);
  const scrubberRef = useRef<HTMLDivElement | null>(null);
  const audioRef = useRef<FableAudioEngine | null>(null);

  const timeRef = useRef(currentTime);
  const playingRef = useRef(isPlaying);
  const speedRef = useRef(1);

  const [playbackSpeed, setPlaybackSpeed] = useState<number>(1);
  const [isMuted, setIsMuted] = useState<boolean>(false);
  const [audioReady, setAudioReady] = useState<boolean>(false);
  const [isFullscreen, setIsFullscreen] = useState<boolean>(false);
  const [hoverTime, setHoverTime] = useState<number | null>(null);
  const [hoverPercent, setHoverPercent] = useState<number>(0);
  const [isRecording, setIsRecording] = useState<boolean>(false);
  const [recordProgress, setRecordProgress] = useState<number>(0);
  const [exportError, setExportError] = useState<string | null>(null);

  const recorderRef = useRef<MediaRecorder | null>(null);

  // Lazily instantiate audio engine
  const getAudio = useCallback((): FableAudioEngine => {
    if (!audioRef.current) {
      audioRef.current = new FableAudioEngine();
    }
    return audioRef.current;
  }, []);

  // Sync external state into animation refs
  useEffect(() => {
    const diff = Math.abs(timeRef.current - currentTime);
    timeRef.current = currentTime;
    if (diff > 0.2) {
      getAudio().resetAt(currentTime);
      const canvas = canvasRef.current;
      const ctx = canvas?.getContext('2d');
      if (ctx) {
        renderFableFrame(ctx, currentTime);
      }
    }
  }, [currentTime, getAudio]);

  useEffect(() => {
    playingRef.current = isPlaying;
  }, [isPlaying]);

  useEffect(() => {
    speedRef.current = playbackSpeed;
  }, [playbackSpeed]);

  useEffect(() => {
    if (onAudioUnlockRequest > 0) {
      const audio = getAudio();
      audio.init();
      audio.setMuted(isMuted);
      setAudioReady(true);
    }
  }, [onAudioUnlockRequest, getAudio, isMuted]);

  // Listen for fullscreen changes
  useEffect(() => {
    const onFsChange = () => {
      setIsFullscreen(Boolean(document.fullscreenElement));
    };
    document.addEventListener('fullscreenchange', onFsChange);
    return () => document.removeEventListener('fullscreenchange', onFsChange);
  }, []);

  // Main 60fps animation loop
  useEffect(() => {
    let rafId = 0;
    let lastTs = performance.now();

    const loop = (now: number) => {
      const dt = Math.min(0.05, Math.max(0, (now - lastTs) / 1000));
      lastTs = now;

      if (playingRef.current) {
        let next = timeRef.current + dt * speedRef.current;
        if (next >= TOTAL_DURATION) {
          next = TOTAL_DURATION;
          timeRef.current = next;
          playingRef.current = false;
          onTimeChange(next);
          onPlayStateChange(false);
        } else {
          timeRef.current = next;
          onTimeChange(next);
        }

        if (audioReady) {
          getAudio().tick(timeRef.current, playingRef.current);
        }
      }

      const canvas = canvasRef.current;
      const ctx = canvas?.getContext('2d');
      if (ctx) {
        renderFableFrame(ctx, timeRef.current);
      }

      rafId = requestAnimationFrame(loop);
    };

    rafId = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(rafId);
  }, [audioReady, getAudio, onPlayStateChange, onTimeChange]);

  const unlockAudio = useCallback(() => {
    const audio = getAudio();
    audio.init();
    audio.setMuted(isMuted);
    setAudioReady(true);
  }, [getAudio, isMuted]);

  const handleTogglePlay = useCallback(() => {
    unlockAudio();
    if (timeRef.current >= TOTAL_DURATION - 0.05) {
      timeRef.current = 0;
      getAudio().resetAt(0);
      onTimeChange(0);
      onPlayStateChange(true);
      return;
    }
    onPlayStateChange(!playingRef.current);
  }, [getAudio, onPlayStateChange, onTimeChange, unlockAudio]);

  const handleRestart = useCallback(() => {
    unlockAudio();
    timeRef.current = 0;
    getAudio().resetAt(0);
    onTimeChange(0);
    onPlayStateChange(true);
  }, [getAudio, onPlayStateChange, onTimeChange, unlockAudio]);

  const handleToggleMute = useCallback(() => {
    const nextMuted = !isMuted;
    const audio = getAudio();
    audio.init();
    audio.setMuted(nextMuted);
    setIsMuted(nextMuted);
    setAudioReady(true);
  }, [getAudio, isMuted]);

  const seekToClientX = useCallback(
    (clientX: number) => {
      const el = scrubberRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      const ratio = clamp((clientX - rect.left) / rect.width, 0, 1);
      const nextTime = ratio * TOTAL_DURATION;
      timeRef.current = nextTime;
      getAudio().resetAt(nextTime);
      onTimeChange(nextTime);
    },
    [getAudio, onTimeChange],
  );

  const handleScrubPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (isRecording) return;
    unlockAudio();
    e.currentTarget.setPointerCapture(e.pointerId);
    seekToClientX(e.clientX);
  };

  const handleScrubPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const el = scrubberRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const ratio = clamp((e.clientX - rect.left) / rect.width, 0, 1);
    setHoverPercent(ratio * 100);
    setHoverTime(ratio * TOTAL_DURATION);
    if (e.buttons === 1 && !isRecording) {
      seekToClientX(e.clientX);
    }
  };

  const handleToggleFullscreen = async () => {
    const el = stageRef.current;
    if (!el) return;
    try {
      if (!document.fullscreenElement) {
        await el.requestFullscreen();
      } else {
        await document.exitFullscreen();
      }
    } catch {
      // Ignore fullscreen denial in restricted iframe contexts
    }
  };

  const handleExportVideo = () => {
    if (isRecording) {
      recorderRef.current?.stop();
      return;
    }
    setExportError(null);
    const canvas = canvasRef.current;
    if (!canvas || typeof MediaRecorder === 'undefined') {
      setExportError('Video recording is not supported in this browser.');
      return;
    }

    try {
      unlockAudio();
      const videoStream = canvas.captureStream(30);
      const audioStream = getAudio().getStreamForRecording();
      const tracks: MediaStreamTrack[] = [...videoStream.getVideoTracks()];
      if (audioStream) {
        tracks.push(...audioStream.getAudioTracks());
      }
      const combined = new MediaStream(tracks);

      const mimeType = MediaRecorder.isTypeSupported('video/webm;codecs=vp9,opus')
        ? 'video/webm;codecs=vp9,opus'
        : MediaRecorder.isTypeSupported('video/webm')
          ? 'video/webm'
          : '';

      const recorder = mimeType
        ? new MediaRecorder(combined, { mimeType, videoBitsPerSecond: 4_500_000 })
        : new MediaRecorder(combined);

      const chunks: BlobPart[] = [];
      recorder.ondataavailable = (ev) => {
        if (ev.data.size > 0) chunks.push(ev.data);
      };
      recorder.onstop = () => {
        setIsRecording(false);
        setRecordProgress(0);
        if (chunks.length > 0) {
          const blob = new Blob(chunks, { type: mimeType || 'video/webm' });
          const url = URL.createObjectURL(blob);
          const a = document.createElement('a');
          a.href = url;
          a.download = 'clever-fox-and-wolf-fable.webm';
          document.body.appendChild(a);
          a.click();
          a.remove();
          URL.revokeObjectURL(url);
        }
      };

      recorderRef.current = recorder;
      setPlaybackSpeed(1);
      speedRef.current = 1;
      timeRef.current = 0;
      getAudio().resetAt(0);
      onTimeChange(0);
      onPlayStateChange(true);
      setIsRecording(true);
      recorder.start(250);
    } catch {
      setExportError('Unable to start video capture in this browser.');
      setIsRecording(false);
    }
  };

  // Stop recording automatically when the fable finishes
  useEffect(() => {
    if (!isRecording) return;
    setRecordProgress(Math.round((currentTime / TOTAL_DURATION) * 100));
    if (currentTime >= TOTAL_DURATION - 0.05 && recorderRef.current?.state === 'recording') {
      recorderRef.current.stop();
    }
  }, [currentTime, isRecording]);

  const currentAct = useMemo(() => getActAtTime(currentTime), [currentTime]);
  const hoverAct = useMemo(
    () => (hoverTime !== null ? getActAtTime(hoverTime) : null),
    [hoverTime],
  );
  const progressPct = clamp((currentTime / TOTAL_DURATION) * 100, 0, 100);

  return (
    <div
      ref={stageRef}
      className={`w-full ${isFullscreen ? 'bg-[#0b0f0d] flex flex-col justify-center p-4 sm:p-8' : ''}`}
    >
      {/* 16:9 Cinema Stage */}
      <div className="relative w-full aspect-video rounded-2xl overflow-hidden bg-[#171d19] border border-white/10 shadow-2xl group">
        <canvas
          ref={canvasRef}
          width={1280}
          height={720}
          onClick={handleTogglePlay}
          className="w-full h-full block cursor-pointer select-none"
          aria-label="Animated storybook fable: The Clever Fox and The Wolf"
        />

        {/* Subtle end-of-film replay button overlay when finished */}
        {!isPlaying && currentTime >= TOTAL_DURATION - 0.1 && (
          <div className="absolute bottom-5 right-5 z-10">
            <button
              type="button"
              onClick={handleRestart}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-amber-400 text-[#131714] text-sm font-semibold shadow-lg hover:bg-amber-300 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-300 whitespace-nowrap shrink-0"
            >
              <RotateCcw className="w-4 h-4" />
              <span>Watch Again</span>
            </button>
          </div>
        )}
      </div>

      {/* Cinema Transport & Timeline Bar */}
      <div className="mt-4 rounded-xl bg-[#161c19] border border-white/10 px-4 py-3">
        {/* Interactive Scrubber Track */}
        <div
          ref={scrubberRef}
          role="slider"
          tabIndex={0}
          aria-label="Fable timeline"
          aria-valuemin={0}
          aria-valuemax={TOTAL_DURATION}
          aria-valuenow={Math.round(currentTime * 10) / 10}
          onPointerDown={handleScrubPointerDown}
          onPointerMove={handleScrubPointerMove}
          onPointerLeave={() => setHoverTime(null)}
          onKeyDown={(e) => {
            if (e.key === 'ArrowRight') {
              onTimeChange(clamp(currentTime + 2, 0, TOTAL_DURATION));
            } else if (e.key === 'ArrowLeft') {
              onTimeChange(clamp(currentTime - 2, 0, TOTAL_DURATION));
            } else if (e.key === ' ') {
              e.preventDefault();
              handleTogglePlay();
            }
          }}
          className="relative h-6 flex items-center cursor-pointer select-none group/track focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400 rounded"
        >
          {/* Hover Act Preview */}
          {hoverTime !== null && hoverAct && (
            <div
              style={{ left: `${clamp(hoverPercent, 8, 92)}%` }}
              className="pointer-events-none absolute -top-8 -translate-x-1/2 px-2.5 py-1 rounded bg-[#0c100e] border border-white/15 text-xs text-[#f3efe6] whitespace-nowrap shadow-md"
            >
              <span className="font-medium text-amber-300">{hoverAct.numeral}. {hoverAct.title}</span>
              <span className="mx-1.5 text-white/30">·</span>
              <span className="font-mono-tabular text-white/75">{formatClock(hoverTime)}</span>
            </div>
          )}

          {/* Track Background */}
          <div className="relative w-full h-1.5 rounded-full bg-white/12 overflow-hidden">
            <div
              style={{ width: `${progressPct}%` }}
              className="h-full bg-amber-400 rounded-full transition-[width] duration-75"
            />
          </div>

          {/* Act Tick Dividers */}
          {FABLE_ACTS.slice(1).map((act) => (
            <div
              key={act.id}
              style={{ left: `${(act.start / TOTAL_DURATION) * 100}%` }}
              className="pointer-events-none absolute top-1/2 -translate-y-1/2 w-0.5 h-3 bg-[#0f1412]"
            />
          ))}

          {/* Playhead Thumb */}
          <div
            style={{ left: `${progressPct}%` }}
            className="pointer-events-none absolute top-1/2 -translate-y-1/2 -translate-x-1/2 w-3.5 h-3.5 rounded-full bg-amber-300 border-2 border-[#131714] shadow transition-transform group-hover/track:scale-125"
          />
        </div>

        {/* Controls Row */}
        <div className="mt-2 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2 sm:gap-3">
            <button
              type="button"
              onClick={handleTogglePlay}
              disabled={isRecording}
              className="inline-flex items-center justify-center gap-2 min-h-[40px] px-4 py-2 rounded-lg bg-amber-400 text-[#131714] text-xs font-semibold hover:bg-amber-300 disabled:opacity-60 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-300 whitespace-nowrap shrink-0"
            >
              {isPlaying ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
              <span>{isPlaying ? 'Pause' : currentTime >= TOTAL_DURATION - 0.1 ? 'Replay' : 'Play'}</span>
            </button>

            <button
              type="button"
              onClick={handleRestart}
              disabled={isRecording}
              aria-label="Restart fable"
              className="inline-flex items-center justify-center gap-1.5 min-h-[40px] px-3 py-2 rounded-lg bg-white/6 text-[#e7e2d6] text-xs font-medium hover:bg-white/12 disabled:opacity-50 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-300 whitespace-nowrap shrink-0"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Restart</span>
            </button>

            <div className="pl-1 text-xs text-white/75 font-mono-tabular whitespace-nowrap shrink-0">
              <span>{formatClock(currentTime)}</span>
              <span className="mx-1 text-white/35">/</span>
              <span className="text-white/50">{formatClock(TOTAL_DURATION)}</span>
            </div>

            <div className="hidden md:flex items-center gap-2 pl-2 text-xs text-white/60 truncate max-w-[280px]">
              <span className="text-amber-300/90 font-medium whitespace-nowrap">
                Act {currentAct.numeral}
              </span>
              <span aria-hidden="true">·</span>
              <span className="truncate">{currentAct.title}</span>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {/* Speed Segmented Control */}
            <div
              role="group"
              aria-label="Playback speed"
              className="hidden sm:flex items-center p-1 rounded-lg bg-[#0f1412] border border-white/10"
            >
              {[0.75, 1, 1.25].map((rate) => (
                <button
                  key={rate}
                  type="button"
                  disabled={isRecording}
                  onClick={() => setPlaybackSpeed(rate)}
                  className={`px-2.5 py-1 text-xs font-mono-tabular rounded-md transition-colors whitespace-nowrap shrink-0 ${
                    playbackSpeed === rate
                      ? 'bg-white/14 text-amber-300 font-medium'
                      : 'text-white/60 hover:text-white'
                  }`}
                >
                  {rate}x
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={handleToggleMute}
              aria-label={isMuted ? 'Unmute audio' : 'Mute audio'}
              className="inline-flex items-center justify-center gap-1.5 min-h-[40px] px-3 py-2 rounded-lg bg-white/6 text-[#e7e2d6] text-xs font-medium hover:bg-white/12 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-300 whitespace-nowrap shrink-0"
            >
              {isMuted || !audioReady ? (
                <VolumeX className="w-4 h-4 text-white/70" />
              ) : (
                <Volume2 className="w-4 h-4 text-amber-300" />
              )}
              <span className="hidden sm:inline">
                {isMuted ? 'Muted' : audioReady ? 'Sound On' : 'Enable Sound'}
              </span>
            </button>

            <button
              type="button"
              onClick={handleExportVideo}
              title="Record and download the animated fable as a WebM video"
              className="inline-flex items-center justify-center gap-1.5 min-h-[40px] px-3 py-2 rounded-lg bg-white/6 text-[#e7e2d6] text-xs font-medium hover:bg-white/12 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-300 whitespace-nowrap shrink-0"
            >
              <Download className={`w-4 h-4 ${isRecording ? 'text-amber-300' : ''}`} />
              <span>{isRecording ? `Saving ${recordProgress}%` : 'Save Video'}</span>
            </button>

            <button
              type="button"
              onClick={handleToggleFullscreen}
              aria-label={isFullscreen ? 'Exit fullscreen' : 'Enter fullscreen'}
              className="inline-flex items-center justify-center min-h-[40px] min-w-[40px] p-2 rounded-lg bg-white/6 text-[#e7e2d6] hover:bg-white/12 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-300 shrink-0"
            >
              {isFullscreen ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
            </button>
          </div>
        </div>

        {exportError && (
          <p className="mt-2 text-xs text-amber-300">{exportError}</p>
        )}
      </div>
    </div>
  );
};
