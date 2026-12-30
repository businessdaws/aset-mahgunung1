import { useEffect, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { ASSET_PATHS } from '../game/assets';

interface BonusChaseGameProps {
  eyangBelakangUrl?: string | null;
  eyangLariUrl: string | null;
  badakSerudukUrl: string | null;
  onComplete: (bonusScore: number) => void;
  onSkip: () => void;
}

interface ChaseObstacle {
  id: number;
  lane: 0 | 1 | 2;
  y: number; // 0 (horizon) -> 1 (player row) -> 1.25 (off bottom)
  kind: 'batu' | 'lumpur' | 'bambu';
  hit?: boolean;
}

const GOAL_DISTANCE = 320;
const BASE_SPEED = 24;

/**
 * Bonus Kejar-Kejaran 3 Jalur (setelah menang Level 1: Kampung Cimari).
 * Eyang berlari di jalur tanah desa melewati batu, lumpur & rintangan sembari mengumpulkan haur kuning,
 * sementara badak Jawa terus mengejar di belakang!
 */
export function BonusChaseGame({
  eyangBelakangUrl,
  eyangLariUrl,
  badakSerudukUrl,
  onComplete,
  onSkip,
}: BonusChaseGameProps) {
  const [lane, setLane] = useState<0 | 1 | 2>(1);
  const [distance, setDistance] = useState(0);
  const [score, setScore] = useState(0);
  const [rhinoGap, setRhinoGap] = useState(1.0); // 1.0 = safe, 0 = caught!
  const [obstacles, setObstacles] = useState<ChaseObstacle[]>([]);
  const [status, setStatus] = useState<'playing' | 'won' | 'caught'>('playing');
  const [roadOffset, setRoadOffset] = useState(0);
  const [hurtFlash, setHurtFlash] = useState(false);

  const laneRef = useRef<0 | 1 | 2>(1);
  const distanceRef = useRef(0);
  const scoreRef = useRef(0);
  const gapRef = useRef(1.0);
  const statusRef = useRef<'playing' | 'won' | 'caught'>('playing');
  const obsRef = useRef<ChaseObstacle[]>([]);
  const nextIdRef = useRef(1);
  const spawnAccumRef = useRef(0.35);
  const swipeStartRef = useRef<number | null>(null);

  const moveLane = (delta: -1 | 1) => {
    if (statusRef.current !== 'playing') return;
    const next = Math.max(0, Math.min(2, laneRef.current + delta)) as 0 | 1 | 2;
    laneRef.current = next;
    setLane(next);
  };

  const resetChase = () => {
    laneRef.current = 1;
    distanceRef.current = 0;
    scoreRef.current = 0;
    gapRef.current = 1.0;
    obsRef.current = [];
    spawnAccumRef.current = 0.4;
    statusRef.current = 'playing';
    setLane(1);
    setDistance(0);
    setScore(0);
    setRhinoGap(1.0);
    setObstacles([]);
    setHurtFlash(false);
    setStatus('playing');
  };

  // Keyboard controls (A/D, ArrowLeft/ArrowRight)
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const k = e.key.toLowerCase();
      if (k === 'a' || k === 'arrowleft') {
        e.preventDefault();
        moveLane(-1);
      } else if (k === 'd' || k === 'arrowright') {
        e.preventDefault();
        moveLane(1);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  // Main 3-lane chase loop
  useEffect(() => {
    let raf = 0;
    let last = performance.now();

    const step = (now: number) => {
      const dt = Math.min(0.05, Math.max(0.001, (now - last) / 1000));
      last = now;

      if (statusRef.current === 'playing') {
        const progress = distanceRef.current / GOAL_DISTANCE;
        const speed = BASE_SPEED + progress * 11;
        distanceRef.current = Math.min(GOAL_DISTANCE, distanceRef.current + speed * dt);
        setRoadOffset((prev) => (prev + dt * (1.2 + progress * 0.6)) % 1);

        // Slow natural rhino gap recovery if dodging cleanly
        gapRef.current = Math.min(1.0, gapRef.current + dt * 0.08);

        // Spawn obstacles & haur kuning pickups
        spawnAccumRef.current -= dt;
        if (spawnAccumRef.current <= 0) {
          spawnAccumRef.current = Math.max(0.55, 1.05 - progress * 0.32);
          const pickLane = Math.floor(Math.random() * 3) as 0 | 1 | 2;
          const r = Math.random();
          const kind: ChaseObstacle['kind'] = r < 0.34 ? 'bambu' : r < 0.68 ? 'batu' : 'lumpur';
          obsRef.current.push({
            id: nextIdRef.current++,
            lane: pickLane,
            y: 0.0,
            kind,
          });
        }

        // Advance & resolve collisions at player row (y ~ 0.72..0.82)
        const nextObs: ChaseObstacle[] = [];
        for (const o of obsRef.current) {
          const ny = o.y + dt * (0.58 + progress * 0.24);
          let hit = o.hit;
          if (!hit && ny >= 0.67 && ny <= 0.79 && o.lane === laneRef.current) {
            hit = true;
            if (o.kind === 'bambu') {
              scoreRef.current += 25;
              gapRef.current = Math.min(1.0, gapRef.current + 0.14);
            } else {
              const penalty = o.kind === 'batu' ? 0.38 : 0.24;
              gapRef.current = Math.max(0, gapRef.current - penalty);
              setHurtFlash(true);
              window.setTimeout(() => setHurtFlash(false), 200);
            }
          }
          if (ny < 1.15 && !(hit && o.kind === 'bambu')) {
            nextObs.push({ ...o, y: ny, hit });
          }
        }
        obsRef.current = nextObs;

        setDistance(distanceRef.current);
        setScore(scoreRef.current);
        setRhinoGap(gapRef.current);
        setObstacles([...nextObs]);

        if (gapRef.current <= 0) {
          statusRef.current = 'caught';
          setStatus('caught');
        } else if (distanceRef.current >= GOAL_DISTANCE) {
          statusRef.current = 'won';
          setStatus('won');
        }
      }

      raf = requestAnimationFrame(step);
    };

    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, []);

  const lanePercent = (l: number) => 22 + l * 28; // 22%, 50%, 78%
  const progressPct = Math.round((distance / GOAL_DISTANCE) * 100);

  return (
    <div
      className="fixed inset-0 z-40 overflow-hidden bg-[#101C2C] select-none touch-none"
      onPointerDown={(e) => {
        swipeStartRef.current = e.clientX;
      }}
      onPointerUp={(e) => {
        if (swipeStartRef.current === null) return;
        const dx = e.clientX - swipeStartRef.current;
        swipeStartRef.current = null;
        if (Math.abs(dx) > 36) moveLane(dx > 0 ? 1 : -1);
      }}
      role="region"
      aria-label="Bonus kejar-kejaran 3 jalur"
    >
      {/* Night sky horizon header */}
      <div className="absolute inset-x-0 top-0 h-[34%] overflow-hidden">
        <img
          src={ASSET_PATHS.langit}
          alt="Langit malam bulan purnama"
          className="h-full w-full object-cover object-center"
        />
        <div
          className="absolute inset-0"
          style={{
            background:
              'linear-gradient(180deg, rgba(16,28,44,0.12) 0%, rgba(23,36,58,0.88) 100%)',
          }}
        />
      </div>

      {/* 3-Lane Scrolling Perspective Dirt Track */}
      <div
        className="absolute inset-x-0 bottom-0 top-[26%] overflow-hidden"
        style={{
          background:
            'linear-gradient(180deg, #17243A 0%, #1F3328 18%, #182820 100%)',
        }}
      >
        {/* Full-bleed winding dirt track scrolling down with soft edge foliage vignette */}
        <div
          className="relative mx-auto h-full w-full max-w-[460px] overflow-hidden"
          style={{
            backgroundImage: `url(${ASSET_PATHS.jalan})`,
            backgroundSize: '100% 390px',
            backgroundPosition: `center ${roadOffset * 390}px`,
            boxShadow:
              'inset 42px 0 48px rgba(13,22,18,0.88), inset -42px 0 48px rgba(13,22,18,0.88)',
          }}
        >
          {/* Horizon mist fade into sky */}
          <div
            className="pointer-events-none absolute inset-x-0 top-0 h-20 z-[1]"
            style={{
              background:
                'linear-gradient(180deg, rgba(23,36,58,0.92) 0%, rgba(23,36,58,0) 100%)',
            }}
          />

          {/* Subtle lane divider ropes */}
          {[36, 64].map((xPct) => (
            <div
              key={xPct}
              className="absolute inset-y-0 w-[2px]"
              style={{
                left: `${xPct}%`,
                background:
                  'repeating-linear-gradient(180deg, rgba(242,180,92,0.34) 0 18px, transparent 18px 46px)',
              }}
            />
          ))}

          {/* Obstacles & Haur Kuning pickups */}
          {obstacles.map((o) => {
            const scale = 0.52 + o.y * 0.62;
            return (
              <div
                key={o.id}
                className="pointer-events-none absolute -translate-x-1/2 -translate-y-1/2"
                style={{
                  left: `${lanePercent(o.lane)}%`,
                  top: `${8 + o.y * 86}%`,
                  transform: `translate(-50%, -50%) scale(${scale})`,
                }}
              >
                {o.kind === 'bambu' ? (
                  <div className="flex flex-col items-center">
                    <div
                      className="h-11 w-3.5 rounded-full shadow-[0_0_16px_rgba(242,180,92,0.8)]"
                      style={{
                        background: 'linear-gradient(90deg, #B57920 0%, #FFE28C 55%, #C98B2A 100%)',
                        transform: 'rotate(24deg)',
                      }}
                    />
                  </div>
                ) : o.kind === 'lumpur' ? (
                  <div
                    className="h-9 w-16 rounded-full"
                    style={{
                      background:
                        'radial-gradient(ellipse, #3D2B1D 20%, #2B1F16 70%, rgba(43,31,22,0) 100%)',
                    }}
                  />
                ) : (
                  <div
                    className="h-11 w-14 rounded-[42%] shadow-lg"
                    style={{
                      background:
                        'radial-gradient(circle at 35% 30%, #7C8180 0%, #444A48 70%, #232726 100%)',
                    }}
                  />
                )}
              </div>
            );
          })}

          {/* Eyang rear-view running sprite with contact shadow UNDER feet */}
          <div
            className={`pointer-events-none absolute -translate-x-1/2 -translate-y-1/2 transition-all duration-150 ${
              hurtFlash ? 'opacity-50' : 'opacity-100'
            }`}
            style={{
              left: `${lanePercent(lane)}%`,
              top: '63%',
            }}
          >
            <div className="relative flex items-end justify-center">
              <div
                className="pointer-events-none absolute bottom-0 left-1/2 h-4 w-16 -translate-x-1/2 translate-y-1 rounded-full blur-[2px]"
                style={{ background: 'rgba(5,9,14,0.68)' }}
              />
              {eyangBelakangUrl || eyangLariUrl ? (
                <img
                  src={eyangBelakangUrl ?? eyangLariUrl ?? ''}
                  alt="Eyang berlari"
                  className="relative z-10 h-28 w-auto object-contain drop-shadow-[0_6px_12px_rgba(0,0,0,0.65)]"
                  style={{
                    transform: `translateY(${Math.sin(roadOffset * Math.PI * 6) * 4}px) rotate(${
                      Math.sin(roadOffset * Math.PI * 6) * 2.5
                    }deg)`,
                  }}
                />
              ) : (
                <div className="relative z-10 h-16 w-10 rounded-full bg-[#242A3C]" />
              )}
            </div>
          </div>

          {/* Charging Rhino sprite pursuing closely from behind (fully visible with ground shadow under hooves) */}
          <div
            className="pointer-events-none absolute -translate-x-1/2 -translate-y-1/2 transition-all duration-200"
            style={{
              left: `${lanePercent(lane)}%`,
              top: `${82 + rhinoGap * 5}%`,
            }}
          >
            <div className="relative flex items-end justify-center">
              <div
                className="pointer-events-none absolute bottom-1 left-1/2 h-5 w-32 -translate-x-1/2 translate-y-1 rounded-full blur-[3px]"
                style={{ background: 'rgba(5,9,14,0.74)' }}
              />
              {badakSerudukUrl ? (
                <img
                  src={badakSerudukUrl}
                  alt="Badak Jawa mengejar"
                  className="relative z-10 h-28 w-auto object-contain drop-shadow-[0_8px_16px_rgba(0,0,0,0.75)]"
                  style={{
                    transform: `scaleX(-1) translateY(${Math.abs(Math.sin(roadOffset * Math.PI * 6)) * -4}px)`,
                  }}
                />
              ) : (
                <div className="relative z-10 h-20 w-24 rounded-full bg-[#666B78]" />
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Top HUD */}
      <div className="fixed inset-x-0 top-0 z-10 flex items-center justify-between gap-3 px-4 pt-5">
        <div
          className="flex-1 rounded-xl px-3 py-2"
          style={{ background: 'rgba(13,21,34,0.82)' }}
        >
          <div className="flex items-center justify-between text-[11px] font-bold">
            <span className="font-display text-[#F2B45C]">Kejar-Kejaran 3 Jalur</span>
            <span className="tabular-nums text-[#FFF5E2]">{progressPct}% · +{score}</span>
          </div>
          <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-[#0A1018]">
            <div
              className="h-full origin-left rounded-full transition-transform duration-100"
              style={{
                transform: `scaleX(${progressPct / 100})`,
                background: 'linear-gradient(90deg, #C98632 0%, #FFE094 100%)',
              }}
            />
          </div>
        </div>

        <button
          type="button"
          onClick={onSkip}
          className="wood-btn font-display rounded-lg px-3.5 py-2 text-[12px] font-semibold text-[#F2D399] cursor-pointer"
        >
          Lewati
        </button>
      </div>

      {/* Bottom mobile Left / Right lane buttons */}
      {status === 'playing' && (
        <div className="fixed inset-x-0 bottom-6 z-10 flex items-center justify-between px-6">
          <button
            type="button"
            aria-label="Geser ke jalur kiri"
            onPointerDown={(e) => {
              e.preventDefault();
              moveLane(-1);
            }}
            className="action-pad flex h-16 w-16 items-center justify-center rounded-full text-[#FFF1C2] cursor-pointer"
          >
            <ChevronLeft className="h-8 w-8" />
          </button>
          <button
            type="button"
            aria-label="Geser ke jalur kanan"
            onPointerDown={(e) => {
              e.preventDefault();
              moveLane(1);
            }}
            className="action-pad flex h-16 w-16 items-center justify-center rounded-full text-[#FFF1C2] cursor-pointer"
          >
            <ChevronRight className="h-8 w-8" />
          </button>
        </div>
      )}

      {/* Win / Caught modal */}
      {status !== 'playing' && (
        <div
          className="fixed inset-0 z-20 flex items-center justify-center bg-[#070B13]/84 px-5"
          role="dialog"
          aria-modal="true"
        >
          <div className="shadow-wood w-full max-w-[330px] rounded-xl bg-[#182233] p-6 text-center">
            <h2
              className={`font-display text-2xl font-bold ${
                status === 'won' ? 'text-[#F2B45C]' : 'text-[#EB7C70]'
              }`}
            >
              {status === 'won' ? 'Lolos dari Badak!' : 'Hampir Tertabrak!'}
            </h2>
            <p className="mt-2 text-[13px] text-[#DCE4EE]">
              {status === 'won'
                ? `Eyang berhasil menjauh dengan skor bonus ${score}. Perjalanan ke Rawa Rancabala siap!`
                : 'Badak terlalu dekat! Coba hindari batu dan lumpur.'}
            </p>
            <div className="mt-5 flex flex-col gap-2.5">
              {status === 'won' ? (
                <button
                  type="button"
                  onClick={() => onComplete(score)}
                  className="wood-btn wood-btn-primary font-display h-11 w-full rounded-lg text-[14px] font-bold tracking-wider cursor-pointer"
                >
                  Lanjut ke Rawa Rancabala
                </button>
              ) : (
                <>
                  <button
                    type="button"
                    onClick={resetChase}
                    className="wood-btn wood-btn-primary font-display h-11 w-full rounded-lg text-[14px] font-bold tracking-wider cursor-pointer"
                  >
                    Coba Lagi
                  </button>
                  <button
                    type="button"
                    onClick={onSkip}
                    className="wood-btn font-display h-10 w-full rounded-lg text-[13px] font-semibold text-[#E6D6B8] cursor-pointer"
                  >
                    Lanjut ke Rawa Rancabala
                  </button>
                </>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
