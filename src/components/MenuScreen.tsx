import { useState } from 'react';
import { BookOpen, Camera, CheckCircle2, Lock, Play, X } from 'lucide-react';
import { ASSET_PATHS } from '../game/assets';
import { CREDITS_TEXT, LEVELS } from '../game/levels';
import type {
  CameraViewMode,
  CampaignProgress,
  GameSettings,
  GraphicsQuality,
  JoystickMode,
  LevelId,
} from '../game/types';

const CAMERA_OPTIONS: Array<{ id: CameraViewMode; label: string }> = [
  { id: 'dekat', label: 'Dekat' },
  { id: 'normal', label: 'Normal' },
  { id: 'jauh', label: 'Jauh' },
];

const GRAPHICS_OPTIONS: Array<{ id: GraphicsQuality; label: string }> = [
  { id: 'ringan', label: 'Ringan' },
  { id: 'seimbang', label: 'Seimbang' },
  { id: 'tinggi', label: 'Tinggi' },
];

const JOY_OPTIONS: Array<{ id: JoystickMode; label: string }> = [
  { id: 'tetap', label: 'Tetap' },
  { id: 'mengikuti', label: 'Mengikuti' },
];

interface MenuScreenProps {
  hasSave: boolean;
  eyangCutoutUrl: string | null;
  settings: GameSettings;
  campaign: CampaignProgress;
  onStartLevel: (levelId: LevelId) => void;
  onContinue: () => void;
  onReplayIntro: () => void;
  onReplayDialogue: (levelId: LevelId, part: 'opening' | 'closing') => void;
  onUpdateSettings: (next: GameSettings) => void;
}

export function MenuScreen({
  hasSave,
  eyangCutoutUrl,
  settings,
  campaign,
  onStartLevel,
  onContinue,
  onReplayIntro,
  onReplayDialogue,
  onUpdateSettings,
}: MenuScreenProps) {
  const [modal, setModal] = useState<'none' | 'story' | 'settings' | 'credits'>('none');

  const activeLevel = LEVELS.find((l) => l.id === campaign.lastSelectedLevelId) ?? LEVELS[0];

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-[#0E1726] overflow-hidden select-none">
      {/* Night mountain backdrop */}
      <img
        src={ASSET_PATHS.menuBackdrop}
        alt="Lembah berkabut Desa Cimari saat malam"
        referrerPolicy="no-referrer"
        className="absolute inset-0 h-full w-full object-cover object-[50%_76%]"
        style={{ filter: 'brightness(0.86) saturate(1.06)' }}
      />

      <div
        className="absolute inset-0"
        style={{
          background:
            'radial-gradient(circle at 68% 35%, rgba(242,180,92,0.12) 0%, rgba(23,36,58,0.28) 46%, rgba(11,17,28,0.84) 100%)',
        }}
      />
      <div
        className="absolute inset-0"
        style={{
          background:
            'linear-gradient(90deg, rgba(11,18,30,0.74) 0%, rgba(11,18,30,0.34) 58%, rgba(11,18,30,0.12) 100%)',
        }}
      />

      {eyangCutoutUrl && (
        <img
          src={eyangCutoutUrl}
          alt="Eyang Setia Tirta Wiguna"
          referrerPolicy="no-referrer"
          className="pointer-events-none absolute -right-8 bottom-6 h-[48vh] max-h-[520px] w-auto object-contain opacity-95 drop-shadow-[0_14px_26px_rgba(6,9,16,0.9)]"
          style={{ transform: 'scaleX(-1)' }}
        />
      )}

      {/* Main Title & 5-Button Stack: Mulai, Lanjutkan, Cerita, Pengaturan, Kredit */}
      <div className="relative z-10 flex h-full w-full max-w-[430px] flex-col justify-between px-6 py-8">
        <div className="flex flex-col items-start">
          <svg
            viewBox="0 0 360 156"
            className="w-[244px] max-w-full drop-shadow-[0_6px_14px_rgba(5,8,14,0.9)]"
            role="img"
            aria-label="Legenda Mah Gunung"
          >
            <defs>
              <linearGradient id="lmgGold" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#FFE6A8" />
                <stop offset="48%" stopColor="#F2B45C" />
                <stop offset="100%" stopColor="#A96420" />
              </linearGradient>
              <filter id="lmgShadow" x="-10%" y="-10%" width="120%" height="130%">
                <feDropShadow dx="0" dy="4" stdDeviation="3" floodColor="#07090F" floodOpacity="0.92" />
              </filter>
            </defs>
            <g filter="url(#lmgShadow)" textAnchor="middle">
              <text
                x="180"
                y="48"
                fontFamily="Cinzel, Georgia, serif"
                fontWeight="800"
                fontSize="44"
                letterSpacing="3"
                fill="url(#lmgGold)"
              >
                LEGENDA
              </text>
              <path d="M58 84 L96 78 L112 84 L96 90 Z" fill="#D4923A" opacity="0.88" />
              <path d="M302 84 L264 78 L248 84 L264 90 Z" fill="#D4923A" opacity="0.88" />
              <text
                x="180"
                y="98"
                fontFamily="Cinzel, Georgia, serif"
                fontWeight="800"
                fontSize="40"
                letterSpacing="4"
                fill="url(#lmgGold)"
              >
                MAH
              </text>
              <text
                x="180"
                y="144"
                fontFamily="Cinzel, Georgia, serif"
                fontWeight="800"
                fontSize="46"
                letterSpacing="3"
                fill="url(#lmgGold)"
              >
                GUNUNG
              </text>
            </g>
          </svg>

          <p className="mt-1.5 pl-1 text-[13px] tracking-wide text-[#E6D6B8]/88 text-shadow-strong">
            {activeLevel.subtitle}
          </p>

          <nav className="mt-5 flex w-[228px] flex-col gap-2.5" aria-label="Menu Utama">
            <button
              type="button"
              data-start="true"
              onClick={() => onStartLevel(activeLevel.id)}
              className="wood-btn wood-btn-primary font-display h-11 w-full rounded-lg px-5 text-[15px] font-bold tracking-wider whitespace-nowrap cursor-pointer"
            >
              Mulai
            </button>
            <button
              type="button"
              disabled={!hasSave}
              onClick={onContinue}
              className="wood-btn font-display h-10 w-full rounded-lg px-5 text-[14px] font-semibold tracking-wider text-[#F2D399] whitespace-nowrap cursor-pointer disabled:cursor-not-allowed disabled:opacity-45"
            >
              Lanjutkan
            </button>
            <button
              type="button"
              data-story="true"
              onClick={() => setModal('story')}
              className="wood-btn font-display h-10 w-full rounded-lg px-5 text-[14px] font-semibold tracking-wider text-[#F2D399] whitespace-nowrap cursor-pointer"
            >
              Cerita
            </button>
            <button
              type="button"
              onClick={() => setModal('settings')}
              className="wood-btn font-display h-10 w-full rounded-lg px-5 text-[14px] font-semibold tracking-wider text-[#F2D399] whitespace-nowrap cursor-pointer"
            >
              Pengaturan
            </button>
            <button
              type="button"
              onClick={() => setModal('credits')}
              className="wood-btn font-display h-10 w-full rounded-lg px-5 text-[14px] font-semibold tracking-wider text-[#F2D399] whitespace-nowrap cursor-pointer"
            >
              Kredit
            </button>
          </nav>
        </div>

        <p className="relative z-20 max-w-full text-[11px] text-[#DCE4EE]/82 text-shadow-strong">
          WASD · J Tusuk · K Hindar · L Jebakan · I Tangkis
        </p>
      </div>

      {/* Cerita & Pilih Level Modal */}
      {modal === 'story' && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#080D16]/86 px-4 py-6"
          role="dialog"
          aria-modal="true"
          aria-label="Cerita dan pilihan level"
        >
          <div className="shadow-wood flex max-h-[86dvh] w-full max-w-[380px] flex-col rounded-xl bg-[#192334] p-5">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <BookOpen className="h-5 w-5 text-[#F2B45C]" />
                <h2 className="font-display text-xl font-bold text-[#F2B45C]">Cerita</h2>
              </div>
              <button
                type="button"
                aria-label="Tutup cerita"
                onClick={() => setModal('none')}
                className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#25334A] text-[#F5EAD2] hover:bg-[#31425E] cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-4 flex flex-col gap-3 overflow-y-auto pr-1">
              <button
                type="button"
                onClick={() => {
                  setModal('none');
                  onReplayIntro();
                }}
                className="flex items-center justify-between rounded-xl bg-[#111926] px-4 py-3 text-left hover:bg-[#162235] cursor-pointer"
              >
                <div>
                  <div className="font-display text-[14px] font-bold text-[#F6CE8D]">
                    Intro Sinematik
                  </div>
                  <div className="text-[12px] text-[#B4C3D4]">
                    Putar ulang kisah pembuka Ciamis
                  </div>
                </div>
                <Play className="h-4 w-4 shrink-0 text-[#F2B45C]" />
              </button>

              {LEVELS.map((lvl) => {
                const unlocked = lvl.order <= campaign.unlockedCount;
                const completed = campaign.completedIds.includes(lvl.id);
                return (
                  <div
                    key={lvl.id}
                    className={`overflow-hidden rounded-xl bg-[#111926] ${unlocked ? '' : 'opacity-65'}`}
                  >
                    <div className="relative h-24 w-full overflow-hidden">
                      <img
                        src={lvl.thumbnail}
                        alt={lvl.title}
                        referrerPolicy="no-referrer"
                        className="h-full w-full object-cover object-center"
                        style={{
                          filter: unlocked ? 'brightness(0.82)' : 'grayscale(0.9) brightness(0.45)',
                        }}
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-[#111926] via-[#111926]/35 to-transparent" />
                      <div className="absolute inset-x-3 bottom-2 flex items-center justify-between gap-2">
                        <div>
                          <div className="text-[10px] font-semibold uppercase tracking-wider text-[#F2B45C]">
                            Level {lvl.order}
                          </div>
                          <div className="font-display text-[15px] font-bold text-[#FFF5E2]">
                            {lvl.title}
                          </div>
                        </div>
                        {!unlocked ? (
                          <Lock className="h-4 w-4 text-[#B4C3D4]" />
                        ) : completed ? (
                          <CheckCircle2 className="h-5 w-5 text-[#68B86A]" />
                        ) : null}
                      </div>
                    </div>

                    <div className="p-3">
                      <p className="text-[12px] leading-relaxed text-[#CAD6E2]">
                        {unlocked
                          ? lvl.description
                          : 'Selesaikan Level 1: Kampung Cimari untuk membuka.'}
                      </p>

                      {unlocked && (
                        <div className="mt-3 flex flex-wrap gap-2">
                          <button
                            type="button"
                            onClick={() => {
                              setModal('none');
                              onStartLevel(lvl.id);
                            }}
                            className="wood-btn wood-btn-primary font-display flex-1 rounded-lg px-3 py-1.5 text-[12px] font-bold tracking-wide cursor-pointer"
                          >
                            Mainkan
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setModal('none');
                              onReplayDialogue(lvl.id, 'opening');
                            }}
                            className="wood-btn rounded-lg px-2.5 py-1.5 text-[11px] font-semibold text-[#F2D399] cursor-pointer"
                          >
                            Pembuka
                          </button>
                          {completed && (
                            <button
                              type="button"
                              onClick={() => {
                                setModal('none');
                                onReplayDialogue(lvl.id, 'closing');
                              }}
                              className="wood-btn rounded-lg px-2.5 py-1.5 text-[11px] font-semibold text-[#F2D399] cursor-pointer"
                            >
                              Penutup
                            </button>
                          )}
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>

            <button
              type="button"
              onClick={() => setModal('none')}
              className="wood-btn font-display mt-4 h-10 w-full rounded-lg text-[13px] font-semibold text-[#E6D6B8] cursor-pointer"
            >
              Tutup
            </button>
          </div>
        </div>
      )}

      {/* Full Pengaturan Modal */}
      {modal === 'settings' && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#080D16]/86 px-4 py-6"
          role="dialog"
          aria-modal="true"
          aria-label="Pengaturan"
        >
          <div className="shadow-wood flex max-h-[86dvh] w-full max-w-[360px] flex-col rounded-xl bg-[#192334] p-5">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-xl font-bold text-[#F2B45C]">Pengaturan</h2>
              <button
                type="button"
                aria-label="Tutup pengaturan"
                onClick={() => setModal('none')}
                className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#25334A] text-[#F5EAD2] hover:bg-[#31425E] cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-4 flex flex-col gap-3 overflow-y-auto pr-1">
              {/* Kamera */}
              <div className="rounded-lg bg-[#111926] px-3.5 py-2.5">
                <div className="mb-1.5 flex items-center gap-1.5 text-[13px] font-semibold text-[#F5EAD2]">
                  <Camera className="h-4 w-4 text-[#F2B45C]" />
                  Kamera
                </div>
                <div className="grid grid-cols-3 gap-1.5">
                  {CAMERA_OPTIONS.map((opt) => (
                    <OptionBtn
                      key={opt.id}
                      label={opt.label}
                      active={settings.cameraView === opt.id}
                      onClick={() => onUpdateSettings({ ...settings, cameraView: opt.id })}
                    />
                  ))}
                </div>
              </div>

              {/* Grafis */}
              <div className="rounded-lg bg-[#111926] px-3.5 py-2.5">
                <div className="mb-1.5 text-[13px] font-semibold text-[#F5EAD2]">
                  Grafis (turun otomatis &lt; 45 fps)
                </div>
                <div className="grid grid-cols-3 gap-1.5">
                  {GRAPHICS_OPTIONS.map((opt) => (
                    <OptionBtn
                      key={opt.id}
                      label={opt.label}
                      active={settings.graphicsQuality === opt.id}
                      onClick={() => onUpdateSettings({ ...settings, graphicsQuality: opt.id })}
                    />
                  ))}
                </div>
              </div>

              {/* Joystick Mode */}
              <div className="rounded-lg bg-[#111926] px-3.5 py-2.5">
                <div className="mb-1.5 text-[13px] font-semibold text-[#F5EAD2]">
                  Mode Joystick
                </div>
                <div className="grid grid-cols-2 gap-1.5">
                  {JOY_OPTIONS.map((opt) => (
                    <OptionBtn
                      key={opt.id}
                      label={opt.label}
                      active={settings.joystickMode === opt.id}
                      onClick={() => onUpdateSettings({ ...settings, joystickMode: opt.id })}
                    />
                  ))}
                </div>
              </div>

              {/* Sliders */}
              <SliderRow
                label="Ukuran Tombol"
                valueText={`${Math.round(settings.buttonScale * 100)}%`}
                min={0.8}
                max={1.25}
                step={0.05}
                value={settings.buttonScale}
                onChange={(v) => onUpdateSettings({ ...settings, buttonScale: v })}
              />
              <SliderRow
                label="Transparansi Tombol"
                valueText={`${Math.round(settings.buttonOpacity * 100)}%`}
                min={0.55}
                max={1.0}
                step={0.05}
                value={settings.buttonOpacity}
                onChange={(v) => onUpdateSettings({ ...settings, buttonOpacity: v })}
              />
              <SliderRow
                label="Sensitivitas Joystick"
                valueText={`${settings.joystickSensitivity.toFixed(1)}×`}
                min={0.7}
                max={1.5}
                step={0.1}
                value={settings.joystickSensitivity}
                onChange={(v) => onUpdateSettings({ ...settings, joystickSensitivity: v })}
              />
              <SliderRow
                label="Volume Musik"
                valueText={`${Math.round(settings.musicVolume * 100)}%`}
                min={0}
                max={1}
                step={0.05}
                value={settings.musicVolume}
                onChange={(v) => onUpdateSettings({ ...settings, musicVolume: v })}
              />
              <SliderRow
                label="Volume Efek"
                valueText={`${Math.round(settings.sfxVolume * 100)}%`}
                min={0}
                max={1}
                step={0.05}
                value={settings.sfxVolume}
                onChange={(v) => onUpdateSettings({ ...settings, sfxVolume: v })}
              />

              {/* Toggles */}
              <SwitchRow
                label="Mode Kidal"
                desc="Tukar posisi joystick & tombol"
                enabled={settings.leftHanded}
                onToggle={() => onUpdateSettings({ ...settings, leftHanded: !settings.leftHanded })}
              />
              <SwitchRow
                label="Getar Sentuh"
                desc="Umpan balik getar di ponsel"
                enabled={settings.vibrationEnabled}
                onToggle={() =>
                  onUpdateSettings({ ...settings, vibrationEnabled: !settings.vibrationEnabled })
                }
              />
            </div>

            <button
              type="button"
              onClick={() => setModal('none')}
              className="wood-btn wood-btn-primary font-display mt-4 h-11 w-full rounded-lg text-[14px] font-bold tracking-wider cursor-pointer"
            >
              Selesai
            </button>
          </div>
        </div>
      )}

      {/* Kredit Modal */}
      {modal === 'credits' && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#080D16]/86 px-5"
          role="dialog"
          aria-modal="true"
          aria-label="Kredit"
        >
          <div className="shadow-wood w-full max-w-[360px] rounded-xl bg-[#192334] p-6">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-xl font-bold text-[#F2B45C]">Kredit</h2>
              <button
                type="button"
                aria-label="Tutup kredit"
                onClick={() => setModal('none')}
                className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#25334A] text-[#F5EAD2] hover:bg-[#31425E] cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <p className="mt-4 text-[14px] leading-relaxed text-[#E9DEC6]">{CREDITS_TEXT}</p>
            <button
              type="button"
              onClick={() => setModal('none')}
              className="wood-btn wood-btn-primary font-display mt-6 h-11 w-full rounded-lg text-[14px] font-bold tracking-wider cursor-pointer"
            >
              Tutup
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

function OptionBtn({
  label,
  active,
  onClick,
}: {
  label: string;
  active: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`rounded-md px-2 py-1.5 text-[12px] font-semibold cursor-pointer ${
        active ? 'bg-[#C98632] text-[#FFF6E5]' : 'bg-[#1B2638] text-[#D8CBB0] hover:bg-[#24344C]'
      }`}
    >
      {label}
    </button>
  );
}

function SliderRow({
  label,
  valueText,
  min,
  max,
  step,
  value,
  onChange,
}: {
  label: string;
  valueText: string;
  min: number;
  max: number;
  step: number;
  value: number;
  onChange: (v: number) => void;
}) {
  return (
    <label className="flex flex-col gap-1.5 rounded-lg bg-[#111926] px-3.5 py-2.5">
      <div className="flex items-center justify-between text-[13px]">
        <span className="font-semibold text-[#F5EAD2]">{label}</span>
        <span className="tabular-nums text-[12px] font-bold text-[#F2B45C]">{valueText}</span>
      </div>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(parseFloat(e.target.value))}
        className="w-full accent-[#F2B45C] cursor-pointer"
      />
    </label>
  );
}

function SwitchRow({
  label,
  desc,
  enabled,
  onToggle,
}: {
  label: string;
  desc: string;
  enabled: boolean;
  onToggle: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onToggle}
      className="flex w-full items-center justify-between rounded-lg bg-[#111926] px-3.5 py-2.5 text-left hover:bg-[#152031] cursor-pointer"
    >
      <div>
        <div className="text-[13px] font-semibold text-[#F5EAD2]">{label}</div>
        <div className="text-[11px] text-[#B2C0D1]">{desc}</div>
      </div>
      <span
        className={`relative h-6 w-11 rounded-full transition-colors ${
          enabled ? 'bg-[#C98632]' : 'bg-[#263244]'
        }`}
      >
        <span
          className={`absolute top-1 h-4 w-4 rounded-full bg-[#FFF6E5] transition-transform ${
            enabled ? 'translate-x-6' : 'translate-x-1'
          }`}
        />
      </span>
    </button>
  );
}
