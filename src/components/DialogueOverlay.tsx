import { useEffect, useState } from 'react';
import type { DialogueLine } from '../game/levels';

interface DialogueOverlayProps {
  title: string;
  badgeLabel: string;
  lines: DialogueLine[];
  onComplete: () => void;
}

/**
 * Dialog cerita dengan potret karakter + nama + teks.
 * Ketuk di mana saja (atau Enter/Spasi) untuk lanjut, tombol "Lewati" selalu tersedia.
 * Tanpa backdrop-filter agar performa WebGL tetap ringan.
 */
export function DialogueOverlay({
  title,
  badgeLabel,
  lines,
  onComplete,
}: DialogueOverlayProps) {
  const [index, setIndex] = useState(0);
  const current = lines[index] ?? lines[0];

  useEffect(() => {
    setIndex(0);
  }, [lines]);

  const handleAdvance = () => {
    if (index + 1 < lines.length) {
      setIndex((i) => i + 1);
    } else {
      onComplete();
    }
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const k = e.key.toLowerCase();
      if (k === 'enter' || k === ' ') {
        e.preventDefault();
        if (index + 1 < lines.length) {
          setIndex((i) => i + 1);
        } else {
          onComplete();
        }
      } else if (k === 'escape') {
        e.preventDefault();
        onComplete();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [index, lines.length, onComplete]);

  if (!current) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex flex-col justify-between bg-[#08101C]/58 px-4 pb-6 pt-5 sm:px-8 sm:pb-10"
      onClick={handleAdvance}
      role="dialog"
      aria-modal="true"
      aria-label={`Dialog ${title}`}
    >
      {/* Top gradient scrim so level badge & Lewati button stay crisp */}
      <div className="pointer-events-none fixed inset-x-0 top-0 h-28 bg-gradient-to-b from-[#070D17]/85 to-transparent" />
      <div className="pointer-events-none fixed inset-x-0 bottom-0 h-64 bg-gradient-to-t from-[#060B14]/95 via-[#070E19]/75 to-transparent" />

      {/* Header bar */}
      <div className="relative z-10 flex items-center justify-between gap-3">
        <div className="flex flex-col">
          <span className="text-[10px] font-semibold uppercase tracking-[0.2em] text-[#F2B45C]">
            {badgeLabel}
          </span>
          <h2 className="font-display text-[17px] font-bold text-[#FFF5E2] text-shadow-strong sm:text-[20px]">
            {title}
          </h2>
        </div>

        <button
          type="button"
          data-skip="true"
          onClick={(e) => {
            e.stopPropagation();
            onComplete();
          }}
          className="wood-btn font-display rounded-lg px-4 py-2 text-[13px] font-semibold tracking-wider text-[#F2D399] cursor-pointer focus-visible:outline-2 focus-visible:outline-[#F2B45C]"
        >
          Lewati
        </button>
      </div>

      {/* Bottom dialogue card */}
      <div className="relative z-10 mx-auto w-full max-w-[520px]">
        <div
          className="shadow-wood flex items-end gap-3.5 rounded-2xl p-4 sm:gap-5 sm:p-5"
          style={{
            background:
              'linear-gradient(180deg, rgba(20, 31, 48, 0.96) 0%, rgba(12, 19, 31, 0.98) 100%)',
          }}
        >
          {/* Portrait frame cropped tightly onto the speaker */}
          <div
            className="relative h-20 w-20 shrink-0 overflow-hidden rounded-xl sm:h-24 sm:w-24"
            style={{
              backgroundColor: '#101826',
              boxShadow: 'inset 0 0 0 2px rgba(242, 180, 92, 0.55), 0 6px 16px rgba(0,0,0,0.55)',
            }}
          >
            <img
              src={current.portrait}
              alt={current.speaker}
              referrerPolicy="no-referrer"
              className="h-full w-full object-cover"
              style={{
                objectPosition: current.portraitPos,
                transform: `scale(${current.portraitScale})`,
                transformOrigin: current.portraitPos,
              }}
            />
          </div>

          <div className="min-w-0 flex-1">
            <div className="flex items-center justify-between gap-2">
              <span className="font-display text-[15px] font-bold tracking-wide text-[#F2B45C] sm:text-[17px]">
                {current.speaker}
              </span>
              <span className="tabular-nums text-[11px] font-semibold text-[#B4C3D4]">
                {index + 1}/{lines.length}
              </span>
            </div>

            <p className="mt-1.5 min-h-[48px] text-[14px] leading-relaxed text-[#F5EAD2] sm:text-[16px]">
              “{current.text}”
            </p>

            <div className="mt-2.5 flex items-center justify-between">
              <div className="flex items-center gap-1.5">
                {lines.map((_, i) => (
                  <span
                    key={i}
                    className={`h-1.5 rounded-full transition-all ${
                      i === index ? 'w-5 bg-[#F2B45C]' : 'w-1.5 bg-[#DCE4EE]/30'
                    }`}
                  />
                ))}
              </div>
              <span className="animate-pulse text-[11px] font-semibold tracking-wide text-[#F6CE8D]">
                Ketuk untuk lanjut ▸
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
