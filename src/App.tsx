import { useCallback, useEffect, useRef, useState } from 'react';
import { RotateCcw } from 'lucide-react';
import { BonusChaseGame } from './components/BonusChaseGame';
import { DialogueOverlay } from './components/DialogueOverlay';
import { FishingMiniGame } from './components/FishingMiniGame';
import { HudOverlay } from './components/HudOverlay';
import { IntroCinematic } from './components/IntroCinematic';
import { LoadingScreen } from './components/LoadingScreen';
import { MenuScreen } from './components/MenuScreen';
import { OutcomeModal, PauseModal } from './components/StatusModals';
import { GameEngine, type LoadedUiAssets } from './game/engine';
import { getLevelById } from './game/levels';
import { buildHudSnapshot, createInitialSimulation } from './game/rules';
import {
  clearSavedProgress,
  hasSavedProgress,
  loadBestTime,
  loadCampaignProgress,
  loadProgress,
  loadSettings,
  markLevelCompleted,
  recordBestTime,
  saveCampaignProgress,
  saveProgress,
  saveSettings,
} from './game/storage';
import type {
  CameraViewMode,
  CampaignProgress,
  GameSettings,
  HudSnapshot,
  LevelId,
  ScreenMode,
} from './game/types';

interface ActiveDialogue {
  levelId: LevelId;
  part: 'opening' | 'closing';
  afterAction: 'play' | 'bonus_chase' | 'outcome' | 'menu';
}

export default function App() {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<GameEngine | null>(null);
  const pendingOutcomeRef = useRef<'victory' | 'defeat' | null>(null);
  const unlockedOnWinRef = useRef(false);

  const [mode, setMode] = useState<ScreenMode>('loading');
  const [loadPct, setLoadPct] = useState(8);
  const [uiAssets, setUiAssets] = useState<LoadedUiAssets>({
    eyangCutoutUrl: null,
    eyangBelakangUrl: null,
    eyangLariUrl: null,
    badakSerudukUrl: null,
    bambooWeaponUrl: null,
    jalanTextureUrl: '',
  });
  const [settings, setSettings] = useState<GameSettings>(() => loadSettings());
  const [campaign, setCampaign] = useState<CampaignProgress>(() => loadCampaignProgress());
  const [hasSave, setHasSave] = useState<boolean>(() => hasSavedProgress());
  const [bestTime, setBestTime] = useState<number | null>(() => loadBestTime('cimari'));
  const [activeDialogue, setActiveDialogue] = useState<ActiveDialogue | null>(null);
  const [fishingSpotId, setFishingSpotId] = useState<string | null>(null);
  const [hud, setHud] = useState<HudSnapshot>(() =>
    buildHudSnapshot(createInitialSimulation('cimari')),
  );

  // Sync game state to body attribute for testing & accessibility
  useEffect(() => {
    const mapped = mode === 'victory' || mode === 'defeat' ? 'gameover' : mode;
    document.body.dataset.state = mapped;
  }, [mode]);

  const launchLevelGameplay = useCallback((levelId: LevelId) => {
    const engine = engineRef.current;
    if (!engine) return;
    if (document.activeElement instanceof HTMLElement) {
      document.activeElement.blur();
    }
    clearSavedProgress();
    setHasSave(false);
    setFishingSpotId(null);
    engine.startNewGame(levelId);
    setCampaign((prev) => {
      const next: CampaignProgress = { ...prev, lastSelectedLevelId: levelId };
      saveCampaignProgress(next);
      return next;
    });
    setBestTime(loadBestTime(levelId));
    setMode('playing');
  }, []);

  const handleStartLevelWithDialogue = useCallback((levelId: LevelId) => {
    const engine = engineRef.current;
    if (!engine) return;
    if (document.activeElement instanceof HTMLElement) {
      document.activeElement.blur();
    }
    setActiveDialogue({
      levelId,
      part: 'opening',
      afterAction: 'play',
    });
    setMode('dialogue');
  }, []);

  const handleReplayIntro = useCallback(() => {
    setMode('intro');
  }, []);

  const handleReplayDialogue = useCallback((levelId: LevelId, part: 'opening' | 'closing') => {
    setActiveDialogue({
      levelId,
      part,
      afterAction: 'menu',
    });
    setMode('dialogue');
  }, []);

  const handleDialogueComplete = useCallback(() => {
    const ctx = activeDialogue;
    setActiveDialogue(null);
    if (!ctx) {
      setMode('title');
      return;
    }
    if (ctx.afterAction === 'play') {
      launchLevelGameplay(ctx.levelId);
    } else if (ctx.afterAction === 'bonus_chase') {
      setMode('bonus_chase');
    } else if (ctx.afterAction === 'outcome') {
      const pending = pendingOutcomeRef.current ?? 'victory';
      pendingOutcomeRef.current = null;
      setMode(pending);
    } else {
      setMode('title');
    }
  }, [activeDialogue, launchLevelGameplay]);

  const handleContinueSave = useCallback(() => {
    const engine = engineRef.current;
    const saved = loadProgress();
    if (!engine || !saved) return;
    if (document.activeElement instanceof HTMLElement) {
      document.activeElement.blur();
    }
    setFishingSpotId(null);
    engine.resumeSavedGame(saved);
    setBestTime(loadBestTime(saved.levelId));
    setMode('playing');
  }, []);

  const handlePauseToggle = useCallback(() => {
    const engine = engineRef.current;
    if (!engine || fishingSpotId) return;
    setMode((prev) => {
      if (prev === 'playing') {
        engine.setPaused(true);
        setHasSave(hasSavedProgress());
        return 'paused';
      }
      if (prev === 'paused') {
        engine.setPaused(false);
        return 'playing';
      }
      return prev;
    });
  }, [fishingSpotId]);

  const handleReturnTitle = useCallback(() => {
    const engine = engineRef.current;
    setFishingSpotId(null);
    setActiveDialogue(null);
    pendingOutcomeRef.current = null;
    if (engine) engine.returnToTitle();
    setHasSave(hasSavedProgress());
    setMode('title');
  }, []);

  const handleUpdateSettings = useCallback((next: GameSettings) => {
    setSettings(next);
    saveSettings(next);
    engineRef.current?.updateSettings(next);
  }, []);

  const handleToggleMute = useCallback(() => {
    setSettings((prev) => {
      const isMuted = prev.sfxVolume <= 0.01 && prev.musicVolume <= 0.01;
      const next: GameSettings = {
        ...prev,
        sfxVolume: isMuted ? 0.85 : 0,
        musicVolume: isMuted ? 0.55 : 0,
      };
      saveSettings(next);
      engineRef.current?.updateSettings(next);
      return next;
    });
  }, []);

  const handleChangeCameraView = useCallback((view: CameraViewMode) => {
    setSettings((prev) => {
      const next = { ...prev, cameraView: view };
      saveSettings(next);
      engineRef.current?.setCameraView(view);
      return next;
    });
  }, []);

  const handleFishingResult = useCallback(
    (success: boolean) => {
      const id = fishingSpotId;
      setFishingSpotId(null);
      if (id) engineRef.current?.finishFishing(id, success);
    },
    [fishingSpotId],
  );

  // Initialize isolated Three.js engine once
  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const params = new URLSearchParams(window.location.search);
    const autoStart = params.get('autostart') === '1';
    const skipIntro = params.get('skipintro') === '1';
    const bonusDemo = params.get('bonus') === '1';
    const startLevelParam = params.get('level') === 'rancabala' ? 'rancabala' : 'cimari';
    let finishedLoad = false;

    const engine = new GameEngine(container, loadSettings(), {
      onLoadProgress: (pct, assets) => {
        setLoadPct(pct);
        if (assets) setUiAssets(assets);
        if (pct >= 100 && !finishedLoad) {
          finishedLoad = true;
          const delay = autoStart || bonusDemo ? 80 : 600;
          window.setTimeout(() => {
            if (bonusDemo) {
              setMode('bonus_chase');
            } else if (autoStart) {
              engine.startNewGame(startLevelParam);
              setMode('playing');
            } else if (skipIntro) {
              setMode('title');
            } else {
              setMode('intro');
            }
          }, delay);
        }
      },
      onHudUpdate: (snapshot) => {
        setHud(snapshot);
      },
      onFishingStart: (spotId) => {
        setFishingSpotId(spotId);
      },
      onOutcome: (outcome, snapshot) => {
        setHud(snapshot);
        setFishingSpotId(null);
        clearSavedProgress();
        setHasSave(false);
        if (outcome === 'victory') {
          setBestTime(recordBestTime(snapshot.elapsedTime, snapshot.levelId));
          setCampaign((prev) => {
            const wasUnlocked = prev.unlockedCount;
            const next = markLevelCompleted(prev, snapshot.levelId);
            unlockedOnWinRef.current = next.unlockedCount > wasUnlocked;
            return next;
          });
          pendingOutcomeRef.current = 'victory';
          setActiveDialogue({
            levelId: snapshot.levelId,
            part: 'closing',
            // After winning Level 1 Kampung Cimari, launch the bonus 3-lane chase!
            afterAction: snapshot.levelId === 'cimari' ? 'bonus_chase' : 'outcome',
          });
          setMode('dialogue');
        } else {
          unlockedOnWinRef.current = false;
          setMode('defeat');
        }
      },
      onCheckpointSave: (sim) => {
        saveProgress(sim);
        setHasSave(true);
      },
      onAutoPause: () => {
        setMode((prev) => (prev === 'playing' ? 'paused' : prev));
      },
    });

    engineRef.current = engine;

    return () => {
      engine.dispose();
      engineRef.current = null;
    };
  }, []);

  // Global keyboard shortcuts (Esc/P Pause, M Mute)
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const k = e.key.toLowerCase();
      if (
        (mode === 'playing' || mode === 'paused') &&
        !fishingSpotId &&
        (k === 'escape' || k === 'p')
      ) {
        e.preventDefault();
        handlePauseToggle();
      } else if (k === 'm') {
        handleToggleMute();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [mode, fishingSpotId, handlePauseToggle, handleToggleMute]);

  const dialogueLevel = activeDialogue ? getLevelById(activeDialogue.levelId) : null;
  const dialogueLines =
    activeDialogue && dialogueLevel
      ? activeDialogue.part === 'opening'
        ? dialogueLevel.openingDialogue
        : dialogueLevel.closingDialogue
      : [];

  return (
    <main className="relative h-[100dvh] w-screen overflow-hidden bg-[#17243A]">
      {/* Isolated WebGL canvas container */}
      <div
        ref={mountRef}
        className="absolute inset-0 h-full w-full"
        aria-label="Arena permainan Legenda Mah Gunung"
      />

      {mode === 'loading' && <LoadingScreen progress={loadPct} />}

      {mode === 'intro' && <IntroCinematic onFinish={() => setMode('title')} />}

      {mode === 'title' && (
        <MenuScreen
          hasSave={hasSave}
          eyangCutoutUrl={uiAssets.eyangCutoutUrl}
          settings={settings}
          campaign={campaign}
          onStartLevel={handleStartLevelWithDialogue}
          onContinue={handleContinueSave}
          onReplayIntro={handleReplayIntro}
          onReplayDialogue={handleReplayDialogue}
          onUpdateSettings={handleUpdateSettings}
        />
      )}

      {mode === 'dialogue' && dialogueLevel && (
        <DialogueOverlay
          title={dialogueLevel.title}
          badgeLabel={
            activeDialogue?.part === 'opening'
              ? `Pembuka · Level ${dialogueLevel.order}`
              : `Penutup · Level ${dialogueLevel.order}`
          }
          lines={dialogueLines}
          onComplete={handleDialogueComplete}
        />
      )}

      {mode === 'bonus_chase' && (
        <BonusChaseGame
          eyangBelakangUrl={uiAssets.eyangBelakangUrl}
          eyangLariUrl={uiAssets.eyangLariUrl}
          badakSerudukUrl={uiAssets.badakSerudukUrl}
          onComplete={() => setMode('victory')}
          onSkip={() => setMode('victory')}
        />
      )}

      {(mode === 'playing' || mode === 'paused') && (
        <HudOverlay
          hud={hud}
          settings={settings}
          eyangPortraitUrl={uiAssets.eyangCutoutUrl}
          bambooIconUrl={uiAssets.bambooWeaponUrl}
          onChangeCameraView={handleChangeCameraView}
          onPause={handlePauseToggle}
          onToggleMute={handleToggleMute}
          onJoystickMove={(dx, dz) => engineRef.current?.setJoystick(dx, dz)}
          onAttack={() => engineRef.current?.triggerAttack()}
          onDash={() => engineRef.current?.triggerDash()}
          onTrap={() => engineRef.current?.triggerTrap()}
          onParry={() => engineRef.current?.triggerParry()}
          onAction={() => engineRef.current?.triggerAction()}
        />
      )}

      {mode === 'playing' && fishingSpotId && (
        <FishingMiniGame onResult={handleFishingResult} />
      )}

      {mode === 'paused' && (
        <PauseModal
          levelName={hud.levelName}
          onResume={handlePauseToggle}
          onRestart={() => launchLevelGameplay(hud.levelId)}
          onTitle={handleReturnTitle}
        />
      )}

      {(mode === 'victory' || mode === 'defeat') && (
        <OutcomeModal
          outcome={mode}
          hud={hud}
          bestTime={bestTime}
          unlockedNextLevel={unlockedOnWinRef.current}
          onNextLevel={(nextId) => handleStartLevelWithDialogue(nextId)}
          onRetry={() => launchLevelGameplay(hud.levelId)}
          onTitle={handleReturnTitle}
        />
      )}

      {/* Mobile landscape orientation warning */}
      <div className="landscape-guard fixed inset-0 z-[100] flex-col items-center justify-center bg-[#0D1624] px-6 text-center">
        <RotateCcw className="h-12 w-12 text-[#F2B45C] mb-4" />
        <h2 className="font-display text-xl font-bold text-[#F5EAD2]">
          Putar HP ke posisi tegak
        </h2>
        <p className="mt-2 text-[13px] text-[#B8C6D8]">
          Legenda Mah Gunung dirancang untuk layar portrait 9:16.
        </p>
      </div>
    </main>
  );
}
