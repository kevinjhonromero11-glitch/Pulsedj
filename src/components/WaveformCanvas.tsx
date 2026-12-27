import React, { useEffect, useRef } from 'react';
import { audioEngine } from '../audio/audioEngine';
import { DeckId } from '../types/soundboard';

interface WaveformCanvasProps {
  source: 'master' | DeckId;
  accentColor?: string;
  progressRatio?: number;
  isPlaying?: boolean;
  height?: number;
  onSeek?: (ratio: number) => void;
  mode?: 'oscilloscope' | 'bars';
}

export const WaveformCanvas: React.FC<WaveformCanvasProps> = ({
  source,
  accentColor = '#F97316',
  progressRatio = 0,
  isPlaying = false,
  height = 46,
  onSeek,
  mode = 'oscilloscope',
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const progressRef = useRef(progressRatio);
  const playingRef = useRef(isPlaying);
  const colorRef = useRef(accentColor);

  progressRef.current = progressRatio;
  playingRef.current = isPlaying;
  colorRef.current = accentColor;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let rafId = 0;

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = Math.max(10, Math.floor(rect.width * dpr));
      const h = Math.max(10, Math.floor(rect.height * dpr));
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
      }
    };

    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(canvas);

    const draw = () => {
      const w = canvas.width;
      const h = canvas.height;
      const midY = h / 2;

      ctx.clearRect(0, 0, w, h);

      // Subtle recessed background grid
      ctx.fillStyle = '#09090B';
      ctx.fillRect(0, 0, w, h);

      ctx.strokeStyle = 'rgba(255, 255, 255, 0.045)';
      ctx.lineWidth = 1;
      for (let gx = 0; gx < w; gx += w / 12) {
        ctx.beginPath();
        ctx.moveTo(gx, 0);
        ctx.lineTo(gx, h);
        ctx.stroke();
      }
      ctx.strokeStyle = 'rgba(249, 115, 22, 0.16)';
      ctx.beginPath();
      ctx.moveTo(0, midY);
      ctx.lineTo(w, midY);
      ctx.stroke();

      const analyser = audioEngine.getAnalyser(source);
      const accent = colorRef.current || '#F97316';

      if (analyser && playingRef.current) {
        if (mode === 'bars') {
          const freqData = new Uint8Array(analyser.frequencyBinCount);
          analyser.getByteFrequencyData(freqData);
          const barCount = Math.min(48, Math.floor(w / 10));
          const gap = 2;
          const barW = Math.max(2, (w - gap * (barCount - 1)) / barCount);

          for (let i = 0; i < barCount; i++) {
            // Focus on musical frequencies (bins 1..60% of spectrum)
            const bin = Math.floor((i / barCount) * (freqData.length * 0.55));
            const val = freqData[bin] / 255;
            const barH = Math.max(2, val * (h - 6));
            const x = i * (barW + gap);
            const grad = ctx.createLinearGradient(0, midY - barH / 2, 0, midY + barH / 2);
            grad.addColorStop(0, '#FB923C');
            grad.addColorStop(0.5, '#F97316');
            grad.addColorStop(1, '#EA580C');
            ctx.fillStyle = grad;
            ctx.fillRect(x, midY - barH / 2, barW, barH);
          }
        } else {
          // Real-time oscilloscope waveform + subtle spectrum glow
          const timeData = new Uint8Array(analyser.fftSize);
          analyser.getByteTimeDomainData(timeData);

          const freqData = new Uint8Array(analyser.frequencyBinCount);
          analyser.getByteFrequencyData(freqData);
          const barCount = 40;
          const stepW = w / barCount;
          ctx.fillStyle = 'rgba(249, 115, 22, 0.16)';
          for (let i = 0; i < barCount; i++) {
            const idx = Math.floor((i / barCount) * (freqData.length * 0.45));
            const amp = (freqData[idx] / 255) * (h * 0.46);
            ctx.fillRect(i * stepW + 1, midY - amp, Math.max(1, stepW - 2), amp * 2);
          }

          ctx.lineWidth = Math.max(1.75, w / 280);
          ctx.strokeStyle = accent;
          ctx.beginPath();
          const slice = w / timeData.length;
          for (let i = 0; i < timeData.length; i++) {
            const v = (timeData[i] - 128) / 128;
            const y = midY + v * (h * 0.46);
            const x = i * slice;
            if (i === 0) ctx.moveTo(x, y);
            else ctx.lineTo(x, y);
          }
          ctx.stroke();
        }
      } else {
        // Calm idle center line with subtle tick marks
        ctx.strokeStyle = 'rgba(249, 115, 22, 0.35)';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(0, midY);
        ctx.lineTo(w, midY);
        ctx.stroke();
      }

      // Playhead cursor line for decks
      if (source !== 'master' && progressRef.current > 0) {
        const px = Math.min(w - 1, Math.max(1, progressRef.current * w));
        ctx.fillStyle = 'rgba(249, 115, 22, 0.12)';
        ctx.fillRect(0, 0, px, h);
        ctx.strokeStyle = '#FB923C';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(px, 0);
        ctx.lineTo(px, h);
        ctx.stroke();
      }

      rafId = requestAnimationFrame(draw);
    };

    rafId = requestAnimationFrame(draw);
    return () => {
      cancelAnimationFrame(rafId);
      ro.disconnect();
    };
  }, [source, mode]);

  const handleClick = (e: React.MouseEvent<HTMLCanvasElement>) => {
    if (!onSeek || !canvasRef.current) return;
    const rect = canvasRef.current.getBoundingClientRect();
    if (rect.width <= 0) return;
    const ratio = (e.clientX - rect.left) / rect.width;
    onSeek(Math.max(0, Math.min(1, ratio)));
  };

  return (
    <canvas
      ref={canvasRef}
      onClick={onSeek ? handleClick : undefined}
      style={{ height: `${height}px` }}
      className={`w-full block rounded-sm border border-zinc-800 ${onSeek ? 'cursor-pointer' : ''}`}
      aria-label={`${source === 'master' ? 'Master' : `Deck ${source}`} real-time audio waveform`}
    />
  );
};
