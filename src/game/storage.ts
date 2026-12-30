import { unlockNextLevel } from './levels';
import type {
  CameraViewMode,
  CampaignProgress,
  GameSettings,
  GraphicsQuality,
  JoystickMode,
  LevelId,
  SaveSnapshot,
  SimulationState,
} from './types';

const SETTINGS_KEY = 'lmg_settings_v2';
const SAVE_KEY = 'lmg_save_v2';
const BEST_KEY = 'lmg_best_time_v1';
const PROGRESS_KEY = 'lmg_progress_v1';

export const DEFAULT_SETTINGS: GameSettings = {
  cameraView: 'normal',
  buttonScale: 1.0,
  buttonOpacity: 0.9,
  joystickMode: 'tetap',
  joystickSensitivity: 1.0,
  leftHanded: false,
  vibrationEnabled: true,
  graphicsQuality: 'tinggi',
  musicVolume: 0.55,
  sfxVolume: 0.85,
};

export const DEFAULT_PROGRESS: CampaignProgress = {
  unlockedCount: 1,
  completedIds: [],
  lastSelectedLevelId: 'cimari',
};

function clampNum(v: unknown, min: number, max: number, fallback: number): number {
  return typeof v === 'number' && Number.isFinite(v)
    ? Math.max(min, Math.min(max, v))
    : fallback;
}

export function loadSettings(): GameSettings {
  try {
    const raw = window.localStorage.getItem(SETTINGS_KEY);
    if (!raw) return { ...DEFAULT_SETTINGS };
    const parsed = JSON.parse(raw) as Partial<GameSettings>;
    const cameraView: CameraViewMode =
      parsed.cameraView === 'dekat' || parsed.cameraView === 'normal' || parsed.cameraView === 'jauh'
        ? parsed.cameraView
        : 'normal';
    const joystickMode: JoystickMode =
      parsed.joystickMode === 'tetap' || parsed.joystickMode === 'mengikuti'
        ? parsed.joystickMode
        : 'tetap';
    const graphicsQuality: GraphicsQuality =
      parsed.graphicsQuality === 'ringan' ||
      parsed.graphicsQuality === 'seimbang' ||
      parsed.graphicsQuality === 'tinggi'
        ? parsed.graphicsQuality
        : 'tinggi';

    return {
      cameraView,
      buttonScale: clampNum(parsed.buttonScale, 0.8, 1.25, DEFAULT_SETTINGS.buttonScale),
      buttonOpacity: clampNum(parsed.buttonOpacity, 0.55, 1.0, DEFAULT_SETTINGS.buttonOpacity),
      joystickMode,
      joystickSensitivity: clampNum(
        parsed.joystickSensitivity,
        0.7,
        1.5,
        DEFAULT_SETTINGS.joystickSensitivity,
      ),
      leftHanded: typeof parsed.leftHanded === 'boolean' ? parsed.leftHanded : false,
      vibrationEnabled:
        typeof parsed.vibrationEnabled === 'boolean' ? parsed.vibrationEnabled : true,
      graphicsQuality,
      musicVolume: clampNum(parsed.musicVolume, 0, 1, DEFAULT_SETTINGS.musicVolume),
      sfxVolume: clampNum(parsed.sfxVolume, 0, 1, DEFAULT_SETTINGS.sfxVolume),
    };
  } catch {
    return { ...DEFAULT_SETTINGS };
  }
}

export function saveSettings(settings: GameSettings): void {
  try {
    window.localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
  } catch {
    // Ignore storage errors
  }
}

export function loadCampaignProgress(): CampaignProgress {
  try {
    const raw = window.localStorage.getItem(PROGRESS_KEY);
    if (!raw) return { ...DEFAULT_PROGRESS, completedIds: [] };
    const parsed = JSON.parse(raw) as Partial<CampaignProgress>;
    const unlockedCount =
      typeof parsed.unlockedCount === 'number' && Number.isFinite(parsed.unlockedCount)
        ? Math.max(1, Math.min(2, Math.floor(parsed.unlockedCount)))
        : 1;
    const completedIds = Array.isArray(parsed.completedIds)
      ? parsed.completedIds.filter((id): id is LevelId => id === 'cimari' || id === 'rancabala')
      : [];
    const lastSelectedLevelId: LevelId =
      parsed.lastSelectedLevelId === 'rancabala' && unlockedCount >= 2 ? 'rancabala' : 'cimari';
    return { unlockedCount, completedIds, lastSelectedLevelId };
  } catch {
    return { ...DEFAULT_PROGRESS, completedIds: [] };
  }
}

export function saveCampaignProgress(progress: CampaignProgress): void {
  try {
    window.localStorage.setItem(PROGRESS_KEY, JSON.stringify(progress));
  } catch {
    // Ignore storage errors
  }
}

export function markLevelCompleted(current: CampaignProgress, levelId: LevelId): CampaignProgress {
  const completedIds = current.completedIds.includes(levelId)
    ? [...current.completedIds]
    : [...current.completedIds, levelId];
  const unlockedCount = unlockNextLevel(current.unlockedCount, levelId);
  const next: CampaignProgress = {
    unlockedCount,
    completedIds,
    lastSelectedLevelId: unlockedCount >= 2 && levelId === 'cimari' ? 'rancabala' : levelId,
  };
  saveCampaignProgress(next);
  return next;
}

export function saveProgress(sim: SimulationState): void {
  if (sim.outcome !== 'none') return;
  try {
    const { events: _events, ...rest } = sim;
    const payload: SaveSnapshot = {
      version: 3,
      savedAt: Date.now(),
      sim: rest,
    };
    window.localStorage.setItem(SAVE_KEY, JSON.stringify(payload));
  } catch {
    // Ignore storage errors
  }
}

export function loadProgress(): SimulationState | null {
  try {
    const raw = window.localStorage.getItem(SAVE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as SaveSnapshot;
    if (!parsed || parsed.version !== 3 || !parsed.sim || parsed.sim.outcome !== 'none') {
      return null;
    }
    return {
      ...parsed.sim,
      events: [],
    };
  } catch {
    return null;
  }
}

export function hasSavedProgress(): boolean {
  return loadProgress() !== null;
}

export function clearSavedProgress(): void {
  try {
    window.localStorage.removeItem(SAVE_KEY);
  } catch {
    // Ignore storage errors
  }
}

export function loadBestTime(levelId: LevelId = 'cimari'): number | null {
  try {
    const key = levelId === 'cimari' ? BEST_KEY : `${BEST_KEY}_${levelId}`;
    const raw = window.localStorage.getItem(key);
    if (!raw) return null;
    const n = Number(raw);
    return Number.isFinite(n) && n > 0 ? n : null;
  } catch {
    return null;
  }
}

export function recordBestTime(elapsedSeconds: number, levelId: LevelId = 'cimari'): number {
  const key = levelId === 'cimari' ? BEST_KEY : `${BEST_KEY}_${levelId}`;
  const current = loadBestTime(levelId);
  if (current === null || elapsedSeconds < current) {
    try {
      window.localStorage.setItem(key, String(Math.round(elapsedSeconds)));
    } catch {
      // Ignore storage errors
    }
    return Math.round(elapsedSeconds);
  }
  return Math.round(current);
}
