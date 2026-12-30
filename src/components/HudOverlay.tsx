import { useRef, useState } from 'react';
import { Camera, Pause, Shield, Volume2, VolumeX } from 'lucide-react';
import {
  WORLD_HALF_H,
  WORLD_HALF_W,
  type CameraViewMode,
  type GameSettings,
  type HudSnapshot,
} from '../game/types';

const CAMERA_OPTIONS: Array<{ id: CameraViewMode; label: string }> = [
  { id: 'dekat', label: 'Dekat' },
  { id: 'normal', label: 'Normal' },
  { id: 'jauh', label: 'Jauh' },
];

interface HudOverlayProps {
  hud: HudSnapshot;
  settings: GameSettings;
  eyangPortraitUrl: string | null;
  bambooIconUrl: string | null;
  onChangeCameraView: (view: CameraViewMode) => void;
  onPause: () => void;
  onToggleMute: () => void;
  onJoystickMove: (dx: number, dz: number) => void;
  onAttack: () => void;
  onDash: () => void;
  onTrap: () => void;
  onParry: () => void;
  onAction: () => void;
}

export function HudOverlay({
  hud,
  settings,
  eyangPortraitUrl,
  bambooIconUrl: _bambooIconUrl,
  onChangeCameraView,
  onPause,
  onToggleMute,
  onJoystickMove,
  onAttack,
  onDash,
  onTrap,
  onParry,
  onAction,
}: HudOverlayProps) {
  const [joyKnob, setJoyKnob] = useState({ x: 0, y: 0, active: false });
  const [floatOrigin, setFloatOrigin] = useState<{ x: number; y: number } | null>(null);
  const [camMenuOpen, setCamMenuOpen] = useState(false);
  const joyRef = useRef<{ id: number; cx: number; cy: number } | null>(null);

  const isFloating = settings.joystickMode === 'mengikuti';
  const sens = settings.joystickSensitivity;
  const muted = settings.sfxVolume <= 0.01 && settings.musicVolume <= 0.01;
  const leftHanded = settings.leftHanded;

  const updateJoy = (x: number, y: number, cx: number, cy: number) => {
    const maxR = 42;
    const dx = (x - cx) * sens;
    const dy = (y - cy) * sens;
    const dist = Math.hypot(dx, dy);
    const clamped = Math.min(dist, maxR);
    const angle = Math.atan2(dy, dx);
    const kx = Math.cos(angle) * clamped;
    const ky = Math.sin(angle) * clamped;
    setJoyKnob({ x: kx, y: ky, active: true });
    onJoystickMove(kx / maxR, ky / maxR);
  };

  const handleJoyDown = (e: React.PointerEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.currentTarget.setPointerCapture(e.pointerId);
    const rect = e.currentTarget.getBoundingClientRect();
    const cx = isFloating ? e.clientX : rect.left + rect.width / 2;
    const cy = isFloating ? e.clientY : rect.top + rect.height / 2;
    joyRef.current = { id: e.pointerId, cx, cy };
    if (isFloating) {
      setFloatOrigin({ x: e.clientX - rect.left, y: e.clientY - rect.top });
    }
    updateJoy(e.clientX, e.clientY, cx, cy);
  };

  const handleJoyMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!joyRef.current || joyRef.current.id !== e.pointerId) return;
    updateJoy(e.clientX, e.clientY, joyRef.current.cx, joyRef.current.cy);
  };

  const handleJoyUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (joyRef.current && joyRef.current.id === e.pointerId) {
      joyRef.current = null;
      setFloatOrigin(null);
      setJoyKnob({ x: 0, y: 0, active: false });
      onJoystickMove(0, 0);
    }
  };

  const hpPct = Math.max(0, Math.min(100, (hud.hp / hud.maxHp) * 100));
  const stPct = Math.max(0, Math.min(100, (hud.stamina / hud.maxStamina) * 100));
  const vilPct = Math.max(0, Math.min(100, hud.villageIntegrity));
  const rhinoPct = Math.max(0, Math.min(100, (hud.rhinoHp / hud.rhinoMaxHp) * 100));

  const lowHp = hpPct <= 30;
  const isSwamp = hud.levelId === 'rancabala';
  const missionLabel = isSwamp
    ? hud.exitUnlocked
      ? 'Pulang lewat dermaga utara!'
      : `Ikan ${hud.fishCaught}/${hud.fishGoal} · Air ${hud.waterFilled}/${hud.waterGoal}`
    : hud.phase === 'rescue'
    ? `Warga ${hud.rescuedCount}/${hud.totalVillagers} · Bawa ke Balai`
    : 'Tahan Badak sampai kelelahan';

  const padOpacity = Math.max(0.55, Math.min(1, settings.buttonOpacity));
  const padScale = Math.max(0.8, Math.min(1.25, settings.buttonScale));

  return (
    <div
      className="pointer-events-none fixed inset-0 z-20 overflow-hidden select-none"
      style={{
        paddingTop: 'env(safe-area-inset-top)',
        paddingBottom: 'env(safe-area-inset-bottom)',
      }}
    >
      {/* Subtle peripheral red vignette when Eyang HP is critical */}
      {lowHp && (
        <div
          className="pointer-events-none fixed inset-0"
          style={{
            boxShadow: 'inset 0 0 88px 16px rgba(217, 72, 59, 0.44)',
          }}
        />
      )}

      {/* ULTRA-COMPACT TOP BAR (status panel shrunk ~35% for unobstructed 3D view) */}
      <div className="flex items-start justify-between gap-1 px-2 pt-1.5">
        {/* Top-left: Compact Eyang Portrait + Vitality / Stamina / Kampung */}
        <div
          className="flex items-center gap-1 rounded-md px-1 py-1"
          style={{
            background: 'rgba(13, 21, 34, 0.76)',
            boxShadow: '0 3px 10px rgba(5,8,14,0.42)',
          }}
        >
          <div className="relative h-6 w-6 shrink-0 overflow-hidden rounded bg-[#1F2D42] ring-1 ring-[#F2B45C]/45">
            {eyangPortraitUrl ? (
              <img
                src={eyangPortraitUrl}
                alt="Potret Eyang"
                className="h-full w-full object-cover object-[50%_14%] scale-125"
              />
            ) : (
              <div className="flex h-full w-full items-center justify-center font-display text-[10px] font-bold text-[#F2B45C]">
                E
              </div>
            )}
          </div>
          <div className="flex w-[66px] flex-col gap-[2px]">
            <StatBar label="HP" value={hud.hp} pct={hpPct} color="#68B86A" />
            <StatBar label="ST" value={hud.stamina} pct={stPct} color="#F2B45C" />
            <StatBar
              label="Desa"
              value={hud.villageIntegrity}
              pct={vilPct}
              color="#62B3D1"
              suffix="%"
            />
          </div>
        </div>

        {/* Top-right: Compact Minimap + Pause/Mute/Camera */}
        <div className="flex items-start gap-1">
          <MiniMap minimap={hud.minimap} />
          <div className="pointer-events-auto flex flex-col gap-1">
            <button
              type="button"
              tabIndex={-1}
              aria-label="Jeda permainan"
              onClick={(e) => {
                e.currentTarget.blur();
                onPause();
              }}
              className="flex h-6 w-6 items-center justify-center rounded-md bg-[#142033]/88 text-[#F5EAD2] shadow hover:bg-[#1E2E47] cursor-pointer"
            >
              <Pause className="h-3 w-3" />
            </button>
            <button
              type="button"
              tabIndex={-1}
              aria-label={muted ? 'Aktifkan suara' : 'Bisukan suara'}
              onClick={(e) => {
                e.currentTarget.blur();
                onToggleMute();
              }}
              className="flex h-6 w-6 items-center justify-center rounded-md bg-[#142033]/88 text-[#F5EAD2] shadow hover:bg-[#1E2E47] cursor-pointer"
            >
              {muted ? (
                <VolumeX className="h-3 w-3 text-[#D9483B]" />
              ) : (
                <Volume2 className="h-3 w-3" />
              )}
            </button>
            <div className="relative">
              <button
                type="button"
                tabIndex={-1}
                aria-label="Pilih jarak kamera"
                aria-expanded={camMenuOpen}
                onClick={(e) => {
                  e.currentTarget.blur();
                  setCamMenuOpen((prev) => !prev);
                }}
                className={`flex h-6 w-6 items-center justify-center rounded-md shadow cursor-pointer ${
                  camMenuOpen
                    ? 'bg-[#C98632] text-[#FFF6E5]'
                    : 'bg-[#142033]/88 text-[#F5EAD2] hover:bg-[#1E2E47]'
                }`}
              >
                <Camera className="h-3 w-3" />
              </button>
              {camMenuOpen && (
                <div
                  className="absolute right-0 top-7 z-30 flex w-[96px] flex-col gap-0.5 rounded-lg p-1 shadow-xl"
                  style={{ background: 'rgba(13, 21, 34, 0.95)' }}
                  role="menu"
                >
                  {CAMERA_OPTIONS.map((opt) => {
                    const active = settings.cameraView === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        role="menuitemradio"
                        aria-checked={active}
                        onClick={() => {
                          onChangeCameraView(opt.id);
                          setCamMenuOpen(false);
                        }}
                        className={`rounded-md px-2 py-1 text-left text-[10px] font-semibold cursor-pointer ${
                          active
                            ? 'bg-[#C98632] text-[#FFF6E5]'
                            : 'text-[#E8DCC5] hover:bg-[#1E2E47]'
                        }`}
                      >
                        {opt.label}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Ultra-thin Boss / Swamp bar + neatly separated Mission line */}
      <div className="mx-auto mt-1 flex w-full max-w-[216px] flex-col items-center gap-1.5 px-2">
        <div className="w-full rounded-md bg-[#0E1624]/55 px-1.5 py-1">
          <div className="mb-1 flex items-center justify-between text-[8px] font-semibold leading-none drop-shadow-[0_1px_3px_rgba(0,0,0,0.95)]">
            <span className="font-display tracking-wide text-[#F5EAD2]">
              {isSwamp
                ? `Badak · ${
                    hud.rhinoMode === 'patrol'
                      ? 'Patroli'
                      : hud.rhinoMode === 'stun'
                      ? 'Pusing'
                      : hud.rhinoMode === 'aim'
                      ? 'Waspada'
                      : 'Seruduk'
                  }`
                : `Badak${
                    hud.rhinoMode === 'stun'
                      ? ' · Pusing'
                      : hud.rhinoMode === 'aim'
                      ? ' · Ancang'
                      : ''
                  }`}
            </span>
            <span className="tabular-nums text-[#F2B45C]">
              {isSwamp
                ? `${hud.fishCaught}/${hud.fishGoal} · ${hud.waterFilled}/${hud.waterGoal}`
                : `${hud.rhinoHp}/${hud.rhinoMaxHp}`}
            </span>
          </div>
          {isSwamp ? (
            <div className="grid grid-cols-2 gap-1">
              <div className="h-1 w-full overflow-hidden rounded-full bg-[#0A131C]/85">
                <div
                  className="h-full origin-left rounded-full transition-transform duration-150"
                  style={{
                    transform: `scaleX(${Math.min(1, hud.fishCaught / Math.max(1, hud.fishGoal))})`,
                    background: 'linear-gradient(90deg, #3BB6CC 0%, #86E6F2 100%)',
                  }}
                />
              </div>
              <div className="h-1 w-full overflow-hidden rounded-full bg-[#0D1E17]/85">
                <div
                  className="h-full origin-left rounded-full transition-transform duration-150"
                  style={{
                    transform: `scaleX(${Math.min(1, hud.waterFilled / Math.max(1, hud.waterGoal))})`,
                    background: 'linear-gradient(90deg, #52B87A 0%, #A2F0BA 100%)',
                  }}
                />
              </div>
            </div>
          ) : (
            <div className="h-1 w-full overflow-hidden rounded-full bg-[#180E0D]/85 shadow-[0_1px_4px_rgba(0,0,0,0.65)]">
              <div
                className="h-full origin-left rounded-full transition-transform duration-150"
                style={{
                  transform: `scaleX(${rhinoPct / 100})`,
                  background: 'linear-gradient(90deg, #B5362C 0%, #D9483B 75%, #F28B5C 100%)',
                }}
              />
            </div>
          )}
        </div>

        <p
          className="text-center text-[9px] font-semibold leading-tight tracking-wide text-[#F2D9A2] text-shadow-strong"
          aria-live="polite"
        >
          {missionLabel}
          {isSwamp && hud.inReeds ? ' · Tersembunyi' : ''}
          {isSwamp && hud.inMud ? ' · Lumpur' : ''}
        </p>
      </div>

      {/* Single-line transient callout notification (auto-hides after 2s) */}
      {hud.calloutText && (
        <div className="mx-auto mt-2.5 flex justify-center px-3">
          <div
            className="max-w-[260px] truncate whitespace-nowrap rounded-md px-2.5 py-0.5 text-center text-[9px] font-semibold text-[#FFF4DE] shadow"
            style={{ background: 'rgba(18, 26, 40, 0.84)' }}
          >
            {hud.calloutText}
          </div>
        </div>
      )}

      {/* Off-screen Badak directional red arrow pinned safely inside viewport edge */}
      {hud.rhinoOffscreen?.visible && (
        <div
          className="pointer-events-none fixed z-30 flex h-8 w-8 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full bg-[#240B09]/85 ring-2 ring-[#D9483B] shadow-[0_0_12px_rgba(217,72,59,0.75)]"
          style={{
            left: `${hud.rhinoOffscreen.xPct}%`,
            top: `${hud.rhinoOffscreen.yPct}%`,
          }}
          aria-label="Arah Badak"
        >
          <svg
            viewBox="0 0 24 24"
            className="h-4 w-4 text-[#FF6454]"
            style={{ transform: `rotate(${hud.rhinoOffscreen.angleDeg}deg)` }}
            fill="currentColor"
          >
            <path d="M12 2L20 18L12 14L4 18L12 2Z" />
          </svg>
        </div>
      )}

      {/* BOTTOM CONTROLS (~30% smaller, curved skill arc around Tusuk) */}
      <div
        className={`fixed inset-x-0 bottom-0 flex items-end justify-between px-2.5 pb-3 ${
          leftHanded ? 'flex-row-reverse' : 'flex-row'
        }`}
        style={{ paddingBottom: 'max(12px, env(safe-area-inset-bottom))' }}
      >
        {/* Compact Joystick Zone (Fixed or Floating) */}
        <div
          className="pointer-events-auto relative flex h-[98px] w-[98px] items-center justify-center touch-none"
          style={{ opacity: padOpacity }}
          onPointerDown={handleJoyDown}
          onPointerMove={handleJoyMove}
          onPointerUp={handleJoyUp}
          onPointerCancel={handleJoyUp}
          aria-label="Joystick arah gerak"
        >
          <div
            className="pointer-events-none flex h-[80px] w-[80px] items-center justify-center rounded-full"
            style={{
              position: isFloating && floatOrigin ? 'absolute' : 'relative',
              left: isFloating && floatOrigin ? floatOrigin.x - 40 : undefined,
              top: isFloating && floatOrigin ? floatOrigin.y - 40 : undefined,
              transform: `scale(${padScale})`,
              background:
                'radial-gradient(circle, rgba(242,180,92,0.08) 0%, rgba(12,18,28,0.56) 100%)',
              boxShadow: 'inset 0 0 0 1.5px rgba(242,180,92,0.22)',
            }}
          >
            <div
              className="pointer-events-none h-8 w-8 rounded-full"
              style={{
                transform: `translate(${joyKnob.x * 0.72}px, ${joyKnob.y * 0.72}px)`,
                background: joyKnob.active
                  ? 'radial-gradient(circle at 35% 32%, #F6CE8D 0%, #B8762C 100%)'
                  : 'radial-gradient(circle at 35% 32%, rgba(242,180,92,0.72) 0%, rgba(90,67,47,0.88) 100%)',
                boxShadow: '0 3px 10px rgba(5,8,14,0.65)',
              }}
            />
          </div>
        </div>

        {/* Curved Arc Action Cluster: Jebakan (top), Tangkis (upper-mid), Hindar (lower-left) orbiting Tusuk! */}
        <div
          className="pointer-events-auto relative h-[136px] w-[144px]"
          style={{
            opacity: padOpacity,
            transform: `scale(${padScale})`,
            transformOrigin: leftHanded ? 'bottom left' : 'bottom right',
          }}
        >
          {/* Contextual Aksi (E) pill */}
          {hud.nearbyAction.kind !== 'none' && (
            <button
              type="button"
              tabIndex={-1}
              aria-label={`${hud.nearbyAction.label} tombol E`}
              onPointerDown={(e) => {
                e.preventDefault();
                onAction();
              }}
              className="action-pad absolute -top-9 right-1 flex h-7 items-center gap-1 rounded-full px-2.5 text-[10px] font-bold text-[#9CECF5] ring-1 ring-[#7BE4F2]/80 cursor-pointer"
            >
              <span>{hud.nearbyAction.label}</span>
              <span className="kbd-hint text-[8.5px] opacity-80">E</span>
            </button>
          )}

          {/* Arc 1 (Top / ~105°): Jebakan (L, max 2) */}
          <ActionPad
            className="absolute right-[10px] top-[0px] h-[44px] w-[44px]"
            ariaLabel={`Jebakan (${hud.trapCount}/${hud.maxTraps}) tombol L`}
            disabled={!hud.trapReady}
            cdRatio={hud.trapCdRatio}
            cdLeft={hud.trapCdLeft}
            onPress={onTrap}
            label="Jebak"
            subLabel={`${hud.trapCount}/${hud.maxTraps}`}
            icon={
              <svg
                viewBox="0 0 24 24"
                className="h-3.5 w-3.5 text-[#F2B45C]"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.5"
                strokeLinecap="round"
              >
                <path d="M5 5l14 14M19 5L5 19" />
              </svg>
            }
          />

          {/* Arc 2 (Diagonal / ~140°): Tangkis (I) */}
          <ActionPad
            className="absolute right-[60px] top-[24px] h-[44px] w-[44px]"
            ariaLabel="Tangkis bambu tombol I"
            disabled={!hud.parryReady}
            activeGlow={hud.parryActive}
            cdRatio={hud.parryCdRatio}
            cdLeft={hud.parryCdLeft}
            onPress={onParry}
            label="Tangkis"
            subLabel="I"
            subIsKey
            icon={<Shield className="h-3.5 w-3.5 text-[#FFE08A]" />}
          />

          {/* Arc 3 (Left / ~175°): Hindar (K) */}
          <ActionPad
            className="absolute bottom-[8px] right-[80px] h-[46px] w-[46px]"
            ariaLabel="Hindar tombol K"
            disabled={!hud.dashReady}
            cdRatio={hud.dashCdRatio}
            cdLeft={hud.dashCdLeft}
            onPress={onDash}
            label="Hindar"
            subLabel="K"
            subIsKey
            icon={
              <svg
                viewBox="0 0 24 24"
                className="h-3.5 w-3.5 text-[#8DD4EA]"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.5"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="M4 12h12m0 0l-4-4m4 4l-4 4M18 6v12" />
              </svg>
            }
          />

          {/* Primary Center Anchor: Tusuk (J, Golden Haur Kuning Bamboo!) */}
          <ActionPad
            className="action-pad-primary absolute bottom-[2px] right-[2px] h-[64px] w-[64px]"
            ariaLabel="Tusuk bambu kuning tombol J"
            disabled={!hud.attackReady}
            cdRatio={hud.attackCdRatio}
            cdLeft={hud.attackCdLeft}
            onPress={onAttack}
            label="Tusuk"
            subLabel="J"
            subIsKey
            primary
            icon={
              <svg
                viewBox="0 0 40 40"
                className="h-6 w-6 drop-shadow-[0_2px_3px_rgba(0,0,0,0.65)]"
                fill="none"
                aria-hidden="true"
              >
                <defs>
                  <linearGradient id="haurGrad" x1="6" y1="34" x2="34" y2="6" gradientUnits="userSpaceOnUse">
                    <stop offset="0%" stopColor="#A96E18" />
                    <stop offset="48%" stopColor="#FFE796" />
                    <stop offset="100%" stopColor="#D79928" />
                  </linearGradient>
                </defs>
                <path
                  d="M7 33L31 9"
                  stroke="url(#haurGrad)"
                  strokeWidth="6.2"
                  strokeLinecap="round"
                />
                <path d="M12.5 23.5L16.5 27.5" stroke="#6E440B" strokeWidth="2.1" strokeLinecap="round" />
                <path d="M19.5 16.5L23.5 20.5" stroke="#6E440B" strokeWidth="2.1" strokeLinecap="round" />
                <path d="M28 8L35 5L32 12Z" fill="#FFF1BA" stroke="#7A4C0E" strokeWidth="1.2" />
                <path d="M17 20C14 14 10 13 8 15C11 18 14 19 17 20Z" fill="#77B866" />
              </svg>
            }
          />
        </div>
      </div>
    </div>
  );
}

interface ActionPadProps {
  className: string;
  ariaLabel: string;
  disabled: boolean;
  activeGlow?: boolean;
  cdRatio: number;
  cdLeft: number;
  onPress: () => void;
  label: string;
  subLabel: string;
  subIsKey?: boolean;
  icon: React.ReactNode;
  primary?: boolean;
}

function ActionPad({
  className,
  ariaLabel,
  disabled,
  activeGlow,
  cdRatio,
  cdLeft,
  onPress,
  label,
  subLabel,
  subIsKey,
  icon,
  primary,
}: ActionPadProps) {
  const showCd = cdRatio > 0.02;
  return (
    <button
      type="button"
      tabIndex={-1}
      disabled={disabled}
      aria-label={ariaLabel}
      onPointerDown={(e) => {
        e.preventDefault();
        onPress();
      }}
      className={`action-pad ${className} overflow-hidden flex flex-col items-center justify-center rounded-full cursor-pointer disabled:opacity-55 ${
        activeGlow ? 'ring-2 ring-[#FFE484]' : ''
      }`}
    >
      {/* Radial cooldown sweep */}
      {showCd && (
        <div
          className="pointer-events-none absolute inset-0 rounded-full"
          style={{
            background: `conic-gradient(rgba(8, 12, 20, 0.72) ${cdRatio * 360}deg, transparent 0deg)`,
          }}
        />
      )}
      <div className="relative z-10 flex flex-col items-center justify-center leading-none">
        {icon}
        <span className={`mt-0.5 font-bold text-[#FFF6E5] ${primary ? 'text-[10px]' : 'text-[8px]'}`}>
          {showCd ? `${cdLeft.toFixed(1)}d` : label}
        </span>
        {!showCd && (
          <span
            className={`${subIsKey ? 'kbd-hint ' : ''}tabular-nums text-[7px] text-[#FFE0A3]/90 leading-tight`}
          >
            {subLabel}
          </span>
        )}
      </div>
    </button>
  );
}

function StatBar({
  label,
  value,
  pct,
  color,
  suffix,
}: {
  label: string;
  value: number;
  pct: number;
  color: string;
  suffix?: string;
}) {
  return (
    <div className="flex flex-col gap-[1px]">
      <div className="flex items-center justify-between text-[6.5px] leading-none">
        <span className="font-semibold text-[#E8DCC5]">{label}</span>
        <span className="tabular-nums font-bold text-[#FFF6E5]">
          {value}
          {suffix ?? ''}
        </span>
      </div>
      <div className="h-[3px] w-full overflow-hidden rounded-full bg-[#0A0F18]/90">
        <div
          className="h-full origin-left rounded-full transition-transform duration-150 ease-out"
          style={{ transform: `scaleX(${pct / 100})`, backgroundColor: color }}
        />
      </div>
    </div>
  );
}

function MiniMap({ minimap }: { minimap: HudSnapshot['minimap'] }) {
  const size = 42;
  const toMapX = (wx: number) => ((wx + WORLD_HALF_W) / (WORLD_HALF_W * 2)) * size;
  const toMapY = (wz: number) => ((wz + WORLD_HALF_H) / (WORLD_HALF_H * 2)) * size;

  return (
    <svg
      width={size}
      height={size}
      viewBox={`0 0 ${size} ${size}`}
      className="rounded-lg shadow-md"
      style={{ background: 'rgba(13, 24, 24, 0.86)' }}
      aria-label="Minimap arena"
    >
      <line
        x1={size / 2}
        y1={6}
        x2={size / 2}
        y2={size - 6}
        stroke="#5A432F"
        strokeWidth="5"
        strokeLinecap="round"
        opacity="0.65"
      />
      <line
        x1={10}
        y1={size / 2}
        x2={size - 10}
        y2={size / 2}
        stroke="#5A432F"
        strokeWidth="3.5"
        strokeLinecap="round"
        opacity="0.55"
      />

      {minimap.mudPatches.map((m, idx) => (
        <ellipse
          key={`m-${idx}`}
          cx={toMapX(m.x)}
          cy={toMapY(m.z)}
          rx={(m.rx / (WORLD_HALF_W * 2)) * size}
          ry={(m.rz / (WORLD_HALF_H * 2)) * size}
          fill="rgba(68, 48, 30, 0.72)"
        />
      ))}

      <circle
        cx={toMapX(minimap.balai.x)}
        cy={toMapY(minimap.balai.z)}
        r={5}
        fill={minimap.exitUnlocked ? 'rgba(110,235,160,0.42)' : 'rgba(242,180,92,0.32)'}
        stroke={minimap.exitUnlocked ? '#7BE8A2' : '#F2B45C'}
        strokeWidth="1"
      />

      {minimap.houses.map((h, idx) => {
        if (h.kind === 'balai') return null;
        const fill = h.hp <= 0 ? '#2D2620' : h.hp < h.maxHp ? '#A37043' : '#7B6142';
        return (
          <rect
            key={idx}
            x={toMapX(h.x) - 2.5}
            y={toMapY(h.z) - 2}
            width={5}
            height={4}
            rx={1}
            fill={fill}
          />
        );
      })}

      {minimap.fishSpots.map((f, idx) =>
        f.caught ? null : (
          <circle key={`f-${idx}`} cx={toMapX(f.x)} cy={toMapY(f.z)} r={2.2} fill="#7BE4F2" />
        ),
      )}

      {minimap.springs.map((s, idx) =>
        s.filled ? null : (
          <rect
            key={`s-${idx}`}
            x={toMapX(s.x) - 2}
            y={toMapY(s.z) - 2}
            width={4}
            height={4}
            rx={1}
            fill="#68D8A0"
          />
        ),
      )}

      {minimap.traps.map((t, idx) => (
        <circle key={`t-${idx}`} cx={toMapX(t.x)} cy={toMapY(t.z)} r={2} fill="#F2B45C" />
      ))}

      {minimap.villagers.map((v, idx) =>
        v.status === 'rescued' ? null : (
          <circle
            key={`v-${idx}`}
            cx={toMapX(v.x)}
            cy={toMapY(v.z)}
            r={v.status === 'following' ? 2.4 : 2.8}
            fill={v.status === 'following' ? '#7BD68A' : '#FFD978'}
          />
        ),
      )}

      <circle cx={toMapX(minimap.rhino.x)} cy={toMapY(minimap.rhino.z)} r={3.4} fill="#D9483B" />
      <circle cx={toMapX(minimap.player.x)} cy={toMapY(minimap.player.z)} r={2.8} fill="#FFFFFF" />
    </svg>
  );
}
