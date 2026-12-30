/**
 * Data terpusat untuk intro sinematik, konfigurasi level, dan dialog cerita
 * Legenda Mah Gunung — Davsplace Studio.
 */

export const CREDITS_TEXT =
  'Diadaptasi dari legenda Desa Cimari, Cikoneng, Ciamis. Sumber: cimari.desa.id. Dialog dan sebagian adegan adalah fiksi adaptasi Davsplace Studio.';

export interface IntroPanelData {
  id: 'intro1' | 'intro2' | 'intro3';
  text: string;
  image: string;
  /** Video muted (.mp4) opsional; bila file introX.mp4 tersedia di /public/assets/ akan dipakai otomatis */
  video?: string;
  durationMs: number;
  zoomFrom: number;
  zoomTo: number;
  panX: [number, number];
  panY: [number, number];
  objectPosition: string;
}

export type SpeakerId = 'eyang' | 'warga' | 'nyimas' | 'narator';

export interface DialogueLine {
  speaker: string;
  role: SpeakerId;
  portrait: string;
  portraitPos: string;
  portraitScale: number;
  text: string;
}

export interface LevelAtmosphere {
  bgHex: string;
  fogHex: number;
  fogDensity: number;
  hemiSky: number;
  hemiGround: number;
  hemiIntensity: number;
  moonColor: number;
  moonIntensity: number;
  warmRimColor: number;
  warmRimIntensity: number;
}

export interface LevelDefinition {
  id: 'cimari' | 'rancabala';
  order: number;
  shortName: string;
  title: string;
  subtitle: string;
  description: string;
  thumbnail: string;
  mode: 'village_defense' | 'swamp_gather';
  rhinoMaxHp: number;
  rhinoSpeedMult: number;
  fishGoal: number;
  waterGoal: number;
  atmosphere: LevelAtmosphere;
  openingDialogue: DialogueLine[];
  closingDialogue: DialogueLine[];
}

// Deteksi otomatis file video intro1.mp4 / intro2.mp4 / intro3.mp4 di /public/assets/
const discoveredIntroVideos: Record<string, string> =
  typeof (import.meta as unknown as { glob?: unknown }).glob === 'function'
    ? (import.meta.glob('/public/assets/intro*.mp4', { eager: true }) as Record<string, string>)
    : {};

function resolveOptionalIntroVideo(name: string, fallback?: string): string | undefined {
  const hit = Object.keys(discoveredIntroVideos).find((p) => p.endsWith(`/${name}.mp4`));
  if (hit) return hit.replace(/^\/public/, '');
  return fallback;
}

export const PORTRAITS: Record<SpeakerId, { src: string; pos: string; scale: number }> = {
  eyang: {
    src: '/assets/aistudio/575058133_1798507379791718_0ff08c8c.jpg',
    pos: '38% 47%',
    scale: 1.95,
  },
  warga: {
    src: '/assets/aistudio/575058133_1798507379791718_0ff08c8c.jpg',
    pos: '65.5% 58.8%',
    scale: 5.4,
  },
  nyimas: {
    src: '/assets/aistudio/575058133_1798507379791718_0ff08c8c.jpg',
    pos: '80.5% 59.5%',
    scale: 6.2,
  },
  narator: {
    src: '/assets/aistudio/156617581_1798507267879360_51497567.jpg',
    pos: '50% 45%',
    scale: 1.05,
  },
};

export const INTRO_PANELS: IntroPanelData[] = [
  {
    id: 'intro1',
    text: 'Di Ciamis, ada kampung yang hidup tenang.',
    image: '/assets/aistudio/153471263_1798507267644926_bd356728.jpg',
    video: resolveOptionalIntroVideo('intro1'),
    durationMs: 5000,
    zoomFrom: 1.02,
    zoomTo: 1.14,
    panX: [0, -1.8],
    panY: [1.5, -2.5],
    objectPosition: '50% 50%',
  },
  {
    id: 'intro2',
    text: 'Lima sesepuh menjaganya.',
    image: '/assets/aistudio/575058133_1798507379791718_0ff08c8c.jpg',
    video: resolveOptionalIntroVideo('intro2'),
    durationMs: 5000,
    zoomFrom: 1.0,
    zoomTo: 1.12,
    panX: [-1.5, 1.5],
    panY: [2.0, -1.5],
    objectPosition: '50% 46%',
  },
  {
    id: 'intro3',
    text: 'Sampai suatu malam, tanah bergetar.',
    image: '/assets/aistudio/831919854_1798507315339545_ab562996.jpg',
    video: resolveOptionalIntroVideo(
      'intro3',
      '/assets/aistudio/685675459_1798507458010926_32812f50.mp4',
    ),
    durationMs: 5000,
    zoomFrom: 1.03,
    zoomTo: 1.15,
    panX: [1.5, -1.2],
    panY: [0, -2.0],
    objectPosition: '50% 52%',
  },
];

function line(role: SpeakerId, speaker: string, text: string): DialogueLine {
  const p = PORTRAITS[role];
  return {
    speaker,
    role,
    portrait: p.src,
    portraitPos: p.pos,
    portraitScale: p.scale,
    text,
  };
}

export const LEVELS: LevelDefinition[] = [
  {
    id: 'cimari',
    order: 1,
    shortName: 'Cimari',
    title: 'Kampung Cimari',
    subtitle: 'Level 1 · Kampung Cimari',
    description:
      'Antar 3 warga (ibu, bapak, anak) ke balai kampung, lalu tahan serudukan badak sampai kelelahan.',
    thumbnail: '/assets/aistudio/153471263_1798507267644926_bd356728.jpg',
    mode: 'village_defense',
    rhinoMaxHp: 120,
    rhinoSpeedMult: 1.0,
    fishGoal: 0,
    waterGoal: 0,
    atmosphere: {
      bgHex: '#17243A',
      fogHex: 0x17243a,
      fogDensity: 0.0115,
      hemiSky: 0x8bb2dc,
      hemiGround: 0x3f2f21,
      hemiIntensity: 0.88,
      moonColor: 0xd4e6ff,
      moonIntensity: 1.2,
      warmRimColor: 0xf2b45c,
      warmRimIntensity: 0.55,
    },
    openingDialogue: [
      line('warga', 'Warga', 'Eyang! Badaknya turun ke ladang!'),
      line('eyang', 'Eyang Setia', 'Bawa anak-anak ke balai. Jangan ada yang keluar.'),
      line('warga', 'Warga', 'Eyang sendiri bagaimana?'),
      line('eyang', 'Eyang Setia', 'Aku yang menahannya.'),
    ],
    closingDialogue: [
      line('eyang', 'Eyang Setia', 'Ia pergi, tapi besok pasti kembali.'),
      line('nyimas', 'Nyi Mas Cimari', 'Lumbung rusak, Kang. Kita perlu bekal.'),
      line('eyang', 'Eyang Setia', 'Aku ke Rancabala.'),
    ],
  },
  {
    id: 'rancabala',
    order: 2,
    shortName: 'Rancabala',
    title: 'Rawa Rancabala',
    subtitle: 'Level 2 · Rawa Rancabala',
    description:
      'Tangkap 6 ikan, isi 3 wadah air di mata air, lalu pulang tanpa terlihat badak.',
    thumbnail: '/assets/aistudio/43659297_1798507260523355_d65aaaf2.jpg',
    mode: 'swamp_gather',
    rhinoMaxHp: 140,
    rhinoSpeedMult: 1.04,
    fishGoal: 6,
    waterGoal: 3,
    atmosphere: {
      bgHex: '#11222E',
      fogHex: 0x142b38,
      fogDensity: 0.014,
      hemiSky: 0x7cb8cf,
      hemiGround: 0x243025,
      hemiIntensity: 0.82,
      moonColor: 0xb6e3ef,
      moonIntensity: 1.15,
      warmRimColor: 0xf2b45c,
      warmRimIntensity: 0.5,
    },
    openingDialogue: [
      line('nyimas', 'Nyi Mas Cimari', 'Air di sini dalam. Lihat dulu sebelum melangkah.'),
      line('eyang', 'Eyang Setia', 'Dan badaknya?'),
      line('nyimas', 'Nyi Mas Cimari', 'Ia juga haus. Jangan berisik.'),
    ],
    closingDialogue: [
      line('nyimas', 'Nyi Mas Cimari', 'Cukup untuk tiga hari.'),
      line('eyang', 'Eyang Setia', 'Tiga hari untuk mencari cara.'),
      line(
        'nyimas',
        'Nyi Mas Cimari',
        'Cari haur kuning di Gunung Cupu. Dan pulanglah, Kang.',
      ),
    ],
  },
];

export function getLevelById(id: string | undefined | null): LevelDefinition {
  const found = LEVELS.find((lvl) => lvl.id === id);
  return found ?? LEVELS[0];
}

export function getLevelIndex(id: string | undefined | null): number {
  const idx = LEVELS.findIndex((lvl) => lvl.id === id);
  return idx >= 0 ? idx : 0;
}

export function getNextLevel(id: string | undefined | null): LevelDefinition | null {
  const idx = getLevelIndex(id);
  return idx + 1 < LEVELS.length ? LEVELS[idx + 1] : null;
}

export function unlockNextLevel(currentUnlocked: number, wonLevelId: string): number {
  const idx = getLevelIndex(wonLevelId);
  const candidate = Math.min(LEVELS.length, idx + 2);
  return Math.max(1, Math.max(currentUnlocked, candidate));
}
