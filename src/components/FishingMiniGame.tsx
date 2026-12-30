import { useEffect, useRef, useState } from 'react';
import { Fish } from 'lucide-react';

interface FishingMiniGameProps {
  onResult: (success: boolean) => void;
}

/**
 * Mini game memancing sederhana: ketuk tepat waktu saat penanda ikan
 * berada di dalam zona emas untuk menangkap ikan & memulihkan nyawa.
 */
export function FishingMiniGame({ onResult }: FishingMiniGameProps) {
  const [pos, setPos] = useState(0); // 0..100
  const [resolved, setResolved] = useState<'none' | 'win' | 'miss'>('none');
  const posRef = useRef(0);
  const dirRef = useRef(1);
  const zoneStart = useRef(36 + Math.floor(Math.random() * 18)); // 36..54
  const zoneWidth = 24;

  useEffect(() => {
    if (resolved !== 'none') return;
    let raf = 0;
    let last = performance.now();
    const speed = 74; // % per second

    const tick = (now: number) => {
      const dt = Math.min(0.05, Math.max(0.001, (now - last) / 1000));
      last = now;
      let next = posRef.current + dirRef.current * speed * dt;
      if (next >= 100) {
        next = 100;
        dirRef.current = -1;
      } else if (next <= 0) {
        next = 0;
        dirRef.current = 1;
      }
      posRef.current = next;
      setPos(next);
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [resolved]);

  const handleCatch = () => {
    if (resolved !== 'none') return;
    const hit =
      posRef.current >= zoneStart.current - 2 &&
      posRef.current <= zoneStart.current + zoneWidth + 2;
    setResolved(hit ? 'win' : 'miss');
    window.setTimeout(() => {
      onResult(hit);
    }, 360);
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const k = e.key.toLowerCase();
      if (k === 'e' || k === ' ' || k === 'j' || k === 'enter') {
        e.preventDefault();
        handleCatch();
      } else if (k === 'escape') {
        e.preventDefault();
        onResult(false);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  return (
    <div
      className="fixed inset-0 z-40 flex items-end justify-center bg-[#060E18]/45 px-5 pb-16 sm:items-center sm:pb-0"
      role="dialog"
      aria-modal="true"
      aria-label="Mini game menangkap ikan"
      onClick={handleCatch}
    >
      <div
        className="shadow-wood w-full max-w-[340px] rounded-2xl p-5 text-center"
        style={{ background: 'rgba(15, 29, 41, 0.96)' }}
        onClick={(e) => {
          e.stopPropagation();
          handleCatch();
        }}
      >
        <div className="flex items-center justify-center gap-2 text-[#7CE6F2]">
          <Fish className="h-5 w-5" />
          <h3 className="font-display text-lg font-bold tracking-wide text-[#FFF4DC]">
            Tangkap Ikan
          </h3>
        </div>
        <p className="mt-1 text-[12px] text-[#C6DAE8]">
          {resolved === 'win'
            ? 'Berhasil! +18 Nyawa Eyang!'
            : resolved === 'miss'
            ? 'Meleset, ikan lolos!'
            : 'Ketuk saat ikan berada di zona emas.'}
        </p>

        {/* Timing bar */}
        <div className="relative mt-5 h-8 w-full overflow-hidden rounded-full bg-[#09121C]">
          {/* Target sweet zone */}
          <div
            className="absolute top-0 bottom-0 rounded-full"
            style={{
              left: `${zoneStart.current}%`,
              width: `${zoneWidth}%`,
              background:
                resolved === 'win'
                  ? 'linear-gradient(90deg, #52C97D 0%, #8CEEA6 100%)'
                  : 'linear-gradient(90deg, rgba(242,180,92,0.45) 0%, rgba(255,216,122,0.92) 50%, rgba(242,180,92,0.45) 100%)',
              boxShadow: '0 0 14px rgba(242, 180, 92, 0.55)',
            }}
          />

          {/* Moving cursor */}
          <div
            className="absolute top-1 bottom-1 w-3.5 -translate-x-1/2 rounded-full bg-[#FFF6E5] shadow-md"
            style={{
              left: `${pos}%`,
              boxShadow: '0 0 10px rgba(255, 255, 255, 0.85)',
            }}
          />
        </div>

        <button
          type="button"
          onClick={handleCatch}
          disabled={resolved !== 'none'}
          className="wood-btn wood-btn-primary font-display mt-5 h-11 w-full rounded-lg text-[15px] font-bold tracking-wider cursor-pointer disabled:opacity-70"
        >
          {resolved === 'win' ? 'Dapat!' : resolved === 'miss' ? 'Lepas...' : 'Tangkap! (E)'}
        </button>
      </div>
    </div>
  );
}
