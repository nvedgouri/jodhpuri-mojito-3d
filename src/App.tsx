import { useCallback, useEffect, useRef, useState } from 'react';
import { MojitoScene } from './bottle/MojitoScene';
import { ExperiencePhase } from './bottle/MojitoBottle';
import { fizzAudio } from './audio/fizzSound';

const RING_RADIUS = 8.5;
const RING_CIRCUMFERENCE = 2 * Math.PI * RING_RADIUS;

export default function App() {
  const [phase, setPhase] = useState<ExperiencePhase>('explore');
  const [rotationProgress, setRotationProgress] = useState(0.12);
  const [unlocked, setUnlocked] = useState(false);
  const [burstKey, setBurstKey] = useState(0);
  const [resetSignal, setResetSignal] = useState(0);
  const [muted, setMuted] = useState(false);

  const timersRef = useRef<number[]>([]);

  const clearTimers = useCallback(() => {
    timersRef.current.forEach((id) => window.clearTimeout(id));
    timersRef.current = [];
  }, []);

  useEffect(() => {
    return () => clearTimers();
  }, [clearTimers]);

  const handleRotationProgress = useCallback((progress: number, isUnlocked: boolean) => {
    setRotationProgress(progress);
    if (isUnlocked) {
      setUnlocked(true);
    }
  }, []);

  const handleShake = useCallback(() => {
    if (phase !== 'explore') return;
    clearTimers();

    fizzAudio.muted = muted;
    fizzAudio.unlock();
    fizzAudio.playShakeSwish(1.15);
    setPhase('shaking');

    const burstTimer = window.setTimeout(() => {
      setPhase('burst');
      setBurstKey((k) => k + 1);
      fizzAudio.playCapPopAndFizz();
    }, 1150);

    const revealTimer = window.setTimeout(() => {
      setPhase('revealed');
    }, 1680);

    timersRef.current.push(burstTimer, revealTimer);
  }, [phase, muted, clearTimers]);

  const handleReset = useCallback(() => {
    clearTimers();
    setPhase('explore');
    setResetSignal((s) => s + 1);
  }, [clearTimers]);

  const toggleMute = useCallback(() => {
    setMuted((prev) => {
      const next = !prev;
      fizzAudio.muted = next;
      if (!next) fizzAudio.unlock();
      return next;
    });
  }, []);

  const dashOffset = RING_CIRCUMFERENCE * (1 - rotationProgress);
  const showExploreHint = phase === 'explore' && !unlocked;
  const showShakeButton = phase === 'explore' && unlocked;
  const showReveal = phase === 'revealed';

  return (
    <main className="app-shell">
      {/* Full-screen bright studio 3D canvas */}
      <MojitoScene
        phase={phase}
        burstKey={burstKey}
        resetSignal={resetSignal}
        onRotationProgress={handleRotationProgress}
      />

      {/* Minimal top-right sound & quick reset icon controls */}
      <div className="top-controls">
        <button
          type="button"
          className="icon-btn"
          onClick={toggleMute}
          aria-label={muted ? 'Unmute fizz sound' : 'Mute fizz sound'}
          title={muted ? 'Unmute sound' : 'Mute sound'}
        >
          {muted ? (
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round">
              <path d="M11 5L6 9H2v6h4l5 4V5z" />
              <line x1="23" y1="9" x2="17" y2="15" />
              <line x1="17" y1="9" x2="23" y2="15" />
            </svg>
          ) : (
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round">
              <path d="M11 5L6 9H2v6h4l5 4V5z" />
              <path d="M15.54 8.46a5 5 0 0 1 0 7.07" />
              <path d="M19.07 4.93a10 10 0 0 1 0 14.14" />
            </svg>
          )}
        </button>

        <button
          type="button"
          className={`icon-btn ${phase === 'explore' ? 'hidden' : ''}`}
          onClick={handleReset}
          aria-label="Replay and reset bottle"
          title="Replay / Reset"
        >
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M3 12a9 9 0 1 0 3-6.7L3 8" />
            <path d="M3 3v5h5" />
          </svg>
        </button>
      </div>

      {/* Stylish typography reveal after fizz burst */}
      <header className={`reveal-overlay ${showReveal ? 'visible' : ''}`} aria-live="polite">
        <h1 className="reveal-title">Jodhpuri Mojito</h1>
        <p className="reveal-subtitle">Created by Mr. Mojito</p>
      </header>

      {/* Bottom floating HUD: 360 progress -> Shake! CTA -> Replay button */}
      <div className="bottom-hud">
        {!unlocked && (
          <div className={`explore-pill ${showExploreHint ? '' : 'hidden'}`}>
            <svg className="progress-ring" viewBox="0 0 22 22" aria-hidden="true">
              <circle className="progress-ring-bg" cx="11" cy="11" r={RING_RADIUS} />
              <circle
                className="progress-ring-fill"
                cx="11"
                cy="11"
                r={RING_RADIUS}
                strokeDasharray={RING_CIRCUMFERENCE}
                strokeDashoffset={dashOffset}
              />
            </svg>
            <span>Spin 360° to explore</span>
          </div>
        )}

        {phase === 'explore' && (
          <button
            type="button"
            className={`shake-cta ${showShakeButton ? '' : 'hidden'}`}
            onClick={handleShake}
          >
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M9 3h6" />
              <path d="M10 3v3.2a2 2 0 0 1-.6 1.4L7.6 9.4A2 2 0 0 0 7 10.8V19a2 2 0 0 0 2 2h6a2 2 0 0 0 2-2v-8.2a2 2 0 0 0-.6-1.4l-1.8-1.8A2 2 0 0 1 14 6.2V3" />
              <path d="M4 11l-1.5 1.5" />
              <path d="M20 11l1.5 1.5" />
            </svg>
            <span>Shake!</span>
          </button>
        )}

        <div className={`replay-bar ${showReveal ? 'visible' : ''}`}>
          <button type="button" className="replay-pill" onClick={handleReset}>
            <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M3 12a9 9 0 1 0 3-6.7L3 8" />
              <path d="M3 3v5h5" />
            </svg>
            <span>Replay / Reset</span>
          </button>
        </div>
      </div>
    </main>
  );
}
