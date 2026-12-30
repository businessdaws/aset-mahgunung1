import { useEffect, useMemo, useRef, useState } from 'react';
import { INTRO_PANELS } from '../game/levels';

interface IntroCinematicProps {
  onFinish: () => void;
}

/**
 * Urutan intro sinematik: tiap panel 5 detik, zoom/geser halus (Ken Burns),
 * partikel kabut lembut, teks narasi muncul bertahap, transisi fade.
 * Bila file video (.mp4, muted) tersedia maka otomatis dipakai.
 */
export function IntroCinematic({ onFinish }: IntroCinematicProps) {
  const [panelIdx, setPanelIdx] = useState(0);
  const [fading, setFading] = useState(false);
  const [typedLen, setTypedLen] = useState(0);
  const [videoFailed, setVideoFailed] = useState<Record<string, boolean>>({});
  const advanceRef = useRef<number | null>(null);
  const fadeRef = useRef<number | null>(null);

  const panel = INTRO_PANELS[panelIdx];
  const fullText = panel.text;
  const useVideo = Boolean(panel.video) && !videoFailed[panel.id];

  // Soft deterministic floating mist motes (lightweight CSS, zero WebGL overhead)
  const mistMotes = useMemo(
    () =>
      Array.from({ length: 18 }, (_, i) => ({
        id: i,
        left: `${(i * 19 + 7) % 100}%`,
        top: `${(i * 29 + 14) % 92}%`,
        size: 64 + (i % 4) * 38,
        delay: `${(i * 0.65).toFixed(2)}s`,
        duration: `${7 + (i % 5) * 1.6}s`,
        opacity: 0.08 + (i % 3) * 0.04,
      })),
    [],
  );

  // Typewriter reveal for narration text
  useEffect(() => {
    setTypedLen(0);
    const stepMs = Math.max(28, Math.floor(2400 / Math.max(1, fullText.length)));
    const id = window.setInterval(() => {
      setTypedLen((prev) => {
        if (prev >= fullText.length) {
          window.clearInterval(id);
          return prev;
        }
        return prev + 1;
      });
    }, stepMs);
    return () => window.clearInterval(id);
  }, [panelIdx, fullText]);

  // Auto-advance every 5 seconds with smooth fade transition
  useEffect(() => {
    if (advanceRef.current) window.clearTimeout(advanceRef.current);
    if (fadeRef.current) window.clearTimeout(fadeRef.current);
    setFading(false);

    fadeRef.current = window.setTimeout(() => {
      setFading(true);
    }, panel.durationMs - 650);

    advanceRef.current = window.setTimeout(() => {
      if (panelIdx + 1 < INTRO_PANELS.length) {
        setPanelIdx((p) => p + 1);
      } else {
        onFinish();
      }
    }, panel.durationMs);

    return () => {
      if (advanceRef.current) window.clearTimeout(advanceRef.current);
      if (fadeRef.current) window.clearTimeout(fadeRef.current);
    };
  }, [panelIdx, panel.durationMs, onFinish]);

  const handleTapAdvance = () => {
    if (typedLen < fullText.length) {
      setTypedLen(fullText.length);
      return;
    }
    if (panelIdx + 1 < INTRO_PANELS.length) {
      setPanelIdx((p) => p + 1);
    } else {
      onFinish();
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 overflow-hidden bg-[#090F1A] select-none cursor-pointer"
      onClick={handleTapAdvance}
      role="region"
      aria-label="Intro cerita Legenda Mah Gunung"
    >
      {/* Full-bleed background media with smooth Ken Burns zoom/pan */}
      <div
        key={panel.id}
        className={`absolute inset-0 transition-opacity duration-700 ${
          fading ? 'opacity-0' : 'opacity-100'
        }`}
      >
        {useVideo ? (
          <video
            src={panel.video}
            poster={panel.image}
            autoPlay
            muted
            loop
            playsInline
            onError={() =>
              setVideoFailed((prev) => ({ ...prev, [panel.id]: true }))
            }
            className="h-full w-full object-cover"
            style={{
              objectPosition: panel.objectPosition,
              animation: `introKenBurns ${panel.durationMs}ms ease-out forwards`,
              ['--kb-from' as string]: `scale(${panel.zoomFrom}) translate(${panel.panX[0]}%, ${panel.panY[0]}%)`,
              ['--kb-to' as string]: `scale(${panel.zoomTo}) translate(${panel.panX[1]}%, ${panel.panY[1]}%)`,
            }}
          />
        ) : (
          <img
            src={panel.image}
            alt={panel.text}
            referrerPolicy="no-referrer"
            className="h-full w-full object-cover"
            style={{
              objectPosition: panel.objectPosition,
              animation: `introKenBurns ${panel.durationMs}ms ease-out forwards`,
              ['--kb-from' as string]: `scale(${panel.zoomFrom}) translate(${panel.panX[0]}%, ${panel.panY[0]}%)`,
              ['--kb-to' as string]: `scale(${panel.zoomTo}) translate(${panel.panX[1]}%, ${panel.panY[1]}%)`,
            }}
          />
        )}
      </div>

      {/* Atmospheric drifting mist particles */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        {mistMotes.map((m) => (
          <div
            key={m.id}
            className="absolute rounded-full"
            style={{
              left: m.left,
              top: m.top,
              width: m.size,
              height: m.size,
              opacity: m.opacity,
              background:
                'radial-gradient(circle, rgba(212,226,242,0.85) 0%, rgba(164,194,218,0) 70%)',
              animation: `introMistDrift ${m.duration} ease-in-out ${m.delay} infinite alternate`,
            }}
          />
        ))}
      </div>

      {/* Soft cinematic vignette & bottom narration scrim */}
      <div
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            'radial-gradient(circle at 50% 42%, rgba(9,15,26,0.08) 0%, rgba(9,15,26,0.45) 75%, rgba(7,11,19,0.84) 100%)',
        }}
      />
      <div
        className="pointer-events-none absolute inset-x-0 bottom-0 h-[44%]"
        style={{
          background:
            'linear-gradient(180deg, rgba(8,13,22,0) 0%, rgba(8,13,22,0.72) 55%, rgba(6,10,18,0.95) 100%)',
        }}
      />

      {/* Top bar: panel indicator + always-visible Lewati button */}
      <div className="fixed inset-x-0 top-0 z-10 flex items-center justify-between px-5 pt-5">
        <div className="flex items-center gap-2" aria-label={`Adegan ${panelIdx + 1} dari ${INTRO_PANELS.length}`}>
          {INTRO_PANELS.map((item, idx) => (
            <span
              key={item.id}
              className={`h-1.5 rounded-full transition-all duration-300 ${
                idx === panelIdx
                  ? 'w-8 bg-[#F2B45C]'
                  : idx < panelIdx
                  ? 'w-3 bg-[#F2B45C]/55'
                  : 'w-3 bg-[#DCE6F2]/30'
              }`}
            />
          ))}
        </div>

        <button
          type="button"
          data-skip="true"
          onClick={(e) => {
            e.stopPropagation();
            onFinish();
          }}
          className="wood-btn font-display rounded-lg px-4 py-2 text-[13px] font-semibold tracking-wider text-[#F2D399] cursor-pointer focus-visible:outline-2 focus-visible:outline-[#F2B45C]"
        >
          Lewati
        </button>
      </div>

      {/* Progressive narration caption */}
      <div className="fixed inset-x-0 bottom-14 z-10 mx-auto max-w-[460px] px-6 text-center">
        <p className="font-display text-[21px] font-semibold leading-snug tracking-wide text-[#FFF4DE] text-shadow-strong sm:text-[26px]">
          {fullText.slice(0, typedLen)}
          <span className="inline-block w-1.5 align-baseline text-[#F2B45C]/80">
            {typedLen < fullText.length ? '▏' : ''}
          </span>
        </p>
        <p className="mt-4 text-[11px] uppercase tracking-[0.2em] text-[#E6D6B8]/65">
          Ketuk untuk lanjut
        </p>
      </div>

      {/* Keyframe animations injected cleanly without separate CSS files */}
      <style>{`
        @keyframes introKenBurns {
          from { transform: var(--kb-from, scale(1.02)); }
          to { transform: var(--kb-to, scale(1.14)); }
        }
        @keyframes introMistDrift {
          0% { transform: translate(-18px, 10px) scale(0.95); }
          100% { transform: translate(22px, -16px) scale(1.12); }
        }
      `}</style>
    </div>
  );
}
