import { ASSET_PATHS } from '../game/assets';

interface LoadingScreenProps {
  progress: number;
}

export function LoadingScreen({ progress }: LoadingScreenProps) {
  const clamped = Math.max(4, Math.min(100, Math.round(progress)));

  return (
    <div
      className="fixed inset-0 z-50 flex flex-col items-center justify-end bg-[#040608] overflow-hidden"
      role="status"
      aria-live="polite"
    >
      {/* Dramatic rhino amber-eye illustration */}
      <img
        src={ASSET_PATHS.loadingEye}
        alt="Mata badak Jawa berkilau amber"
        referrerPolicy="no-referrer"
        className="absolute inset-0 h-full w-full object-cover object-center scale-[1.03]"
      />

      {/* Smooth dark scrim hiding the baked-in bottom text area seamlessly */}
      <div
        className="absolute inset-0"
        style={{
          background:
            'linear-gradient(180deg, rgba(4,6,8,0.28) 0%, rgba(4,6,8,0.08) 42%, rgba(4,6,8,0.88) 76%, #040608 88%)',
        }}
      />

      {/* Real animated progress bar */}
      <div className="relative z-10 w-full max-w-[340px] px-7 pb-14 text-center">
        <p className="font-display text-lg tracking-wider text-[#F2B45C] text-shadow-strong mb-3">
          Memuat...
        </p>

        <div className="h-2.5 w-full rounded-full bg-[#1C1610]/90 overflow-hidden shadow-[inset_0_1px_3px_rgba(0,0,0,0.9)]">
          <div
            className="h-full rounded-full transition-transform duration-150 ease-out origin-left"
            style={{
              width: '100%',
              transform: `scaleX(${clamped / 100})`,
              background: 'linear-gradient(90deg, #8F551D 0%, #F2B45C 78%, #FFE2A0 100%)',
            }}
          />
        </div>

        <p className="mt-3 text-[13px] text-[#E6D6B8]/90 tracking-wide text-shadow-strong">
          Jaga kampung, bukan hanya nyawamu.
        </p>
      </div>
    </div>
  );
}
