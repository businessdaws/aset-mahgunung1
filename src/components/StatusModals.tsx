import { ASSET_PATHS } from '../game/assets';
import { getNextLevel } from '../game/levels';
import type { HudSnapshot, LevelId } from '../game/types';

interface PauseModalProps {
  levelName: string;
  onResume: () => void;
  onRestart: () => void;
  onTitle: () => void;
}

export function PauseModal({ levelName, onResume, onRestart, onTitle }: PauseModalProps) {
  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center bg-[#090F1A]/78 px-5"
      role="dialog"
      aria-modal="true"
      aria-label="Jeda"
    >
      <div className="shadow-wood w-full max-w-[330px] rounded-xl bg-[#192438] p-6 text-center">
        <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#F2B45C]">
          {levelName}
        </p>
        <h2 className="font-display mt-0.5 text-2xl font-bold tracking-wider text-[#FFF5E2]">
          Jeda
        </h2>
        <p className="mt-1.5 text-[13px] text-[#C8D4E3]">
          Perjalanan berhenti sejenak.
        </p>

        <div className="mt-6 flex flex-col gap-3">
          <button
            type="button"
            onClick={onResume}
            className="wood-btn wood-btn-primary font-display h-11 w-full rounded-lg text-[15px] font-bold tracking-wider cursor-pointer"
          >
            Lanjutkan
          </button>
          <button
            type="button"
            onClick={onRestart}
            className="wood-btn font-display h-11 w-full rounded-lg text-[14px] font-semibold tracking-wider text-[#F2D399] cursor-pointer"
          >
            Mulai Ulang
          </button>
          <button
            type="button"
            onClick={onTitle}
            className="wood-btn font-display h-11 w-full rounded-lg text-[14px] font-semibold tracking-wider text-[#D2D9E4] cursor-pointer"
          >
            Kembali ke Menu
          </button>
        </div>
      </div>
    </div>
  );
}

interface OutcomeModalProps {
  outcome: 'victory' | 'defeat';
  hud: HudSnapshot;
  bestTime: number | null;
  unlockedNextLevel: boolean;
  onNextLevel: (nextId: LevelId) => void;
  onRetry: () => void;
  onTitle: () => void;
}

export function OutcomeModal({
  outcome,
  hud,
  bestTime,
  unlockedNextLevel,
  onNextLevel,
  onRetry,
  onTitle,
}: OutcomeModalProps) {
  const isVictory = outcome === 'victory';
  const isSwamp = hud.levelId === 'rancabala';
  const nextLvl = isVictory ? getNextLevel(hud.levelId) : null;
  const art = isVictory ? ASSET_PATHS.victoryArt : ASSET_PATHS.defeatArt;
  const elapsedSec = Math.round(hud.elapsedTime);

  const heading = isVictory
    ? isSwamp
      ? 'Bekal Rancabala Aman!'
      : 'Kampung Cimari Selamat!'
    : isSwamp
    ? 'Gagal di Rawa Rancabala'
    : 'Kampung Belum Aman';

  const summaryText = isVictory
    ? isSwamp
      ? 'Ikan dan wadah air telah terkumpul. Perjalanan menuju Gunung Cupu siap dimulai.'
      : 'Badak Jawa pergi ke hutan berkat keteguhan Eyang Setia Tirta Wiguna.'
    : hud.defeatReason || 'Coba hindari serudukan badak dan manfaatkan jebakan.';

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center bg-[#070B13]/88 px-5"
      role="dialog"
      aria-modal="true"
      aria-label={isVictory ? 'Menang' : 'Kalah'}
    >
      <div className="shadow-wood w-full max-w-[360px] overflow-hidden rounded-xl bg-[#182233] text-center">
        {/* Atmospheric story illustration header */}
        <div className="relative h-44 w-full overflow-hidden">
          <img
            src={art}
            alt={isVictory ? 'Kisah selamat di bawah cahaya bulan' : 'Badak mengamuk di badai malam'}
            referrerPolicy="no-referrer"
            className="h-full w-full object-cover object-center"
          />
          <div
            className="absolute inset-0"
            style={{
              background:
                'linear-gradient(180deg, rgba(16,24,36,0.12) 0%, rgba(24,34,51,0.96) 100%)',
            }}
          />
          <div className="absolute inset-x-0 bottom-2 px-5">
            <h2
              className={`font-display text-2xl font-bold tracking-wider ${
                isVictory ? 'text-[#F2B45C]' : 'text-[#EB7C70]'
              }`}
            >
              {heading}
            </h2>
          </div>
        </div>

        <div className="px-6 pb-6 pt-2">
          <p className="text-[13px] leading-relaxed text-[#E3DAC6]">
            {summaryText}
          </p>

          {isVictory && unlockedNextLevel && nextLvl && (
            <div className="mt-3 rounded-lg bg-[#243227] px-3 py-2 text-[12px] font-semibold text-[#9CEBA8]">
              Level {nextLvl.order} terbuka: {nextLvl.title}
            </div>
          )}

          {/* Compact tabular metrics */}
          <div className="mt-4 grid grid-cols-3 gap-2">
            {isSwamp ? (
              <>
                <MetricTile label="Ikan" value={`${hud.fishCaught}/${hud.fishGoal}`} />
                <MetricTile label="Air" value={`${hud.waterFilled}/${hud.waterGoal}`} />
                <MetricTile label="Waktu" value={`${elapsedSec}d`} />
              </>
            ) : (
              <>
                <MetricTile
                  label="Warga"
                  value={`${hud.rescuedCount}/${hud.totalVillagers}`}
                />
                <MetricTile
                  label="Kampung"
                  value={`${hud.villageIntegrity}%`}
                />
                <MetricTile
                  label={isVictory ? 'Waktu' : 'Badak'}
                  value={isVictory ? `${elapsedSec}d` : `${hud.rhinoHp} HP`}
                />
              </>
            )}
          </div>

          {isVictory && bestTime !== null && (
            <p className="mt-3 text-[12px] text-[#B8C6D8] tabular-nums">
              Waktu tercepat: {bestTime} detik
            </p>
          )}

          <div className="mt-5 flex flex-col gap-2.5">
            {isVictory && nextLvl ? (
              <button
                type="button"
                data-next-level="true"
                onClick={() => onNextLevel(nextLvl.id)}
                className="wood-btn wood-btn-primary font-display h-11 w-full rounded-lg text-[14px] font-bold tracking-wider cursor-pointer"
              >
                Lanjut ke {nextLvl.title}
              </button>
            ) : null}

            <button
              type="button"
              data-start="true"
              onClick={onRetry}
              className={`wood-btn font-display h-11 w-full rounded-lg text-[14px] font-bold tracking-wider cursor-pointer ${
                isVictory && nextLvl ? 'text-[#F2D399]' : 'wood-btn-primary'
              }`}
            >
              {isVictory ? 'Main Lagi' : 'Coba Lagi'}
            </button>
            <button
              type="button"
              onClick={onTitle}
              className="wood-btn font-display h-10 w-full rounded-lg text-[14px] font-semibold tracking-wider text-[#D7DFEA] cursor-pointer"
            >
              Kembali ke Menu
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

function MetricTile({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-lg bg-[#101826] px-2 py-2.5">
      <div className="text-[10px] uppercase tracking-wider text-[#9FB0C4]">{label}</div>
      <div className="tabular-nums font-display mt-0.5 text-[16px] font-bold text-[#F5EAD2]">
        {value}
      </div>
    </div>
  );
}
