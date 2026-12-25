export default function ScoreHud({
  score,
  bestScore,
  isPaused,
  soundEnabled,
  onTogglePause,
  onToggleSound,
}) {
  return (
    <section className="card hud-card w-100 rounded-3 shadow border-0" aria-label="Scoreboard">
      <div className="card-body py-2 px-3 d-flex align-items-center justify-content-between gap-2">
        <div className="d-flex align-items-center">
          <div className="d-flex flex-column pe-3">
            <span className="stat-label text-uppercase fw-semibold">Score</span>
            <span className="stat-value font-display fw-bold">{score}</span>
          </div>
          <div className="d-flex flex-column ps-3 stat-divider">
            <span className="stat-label text-uppercase fw-semibold">Best</span>
            <span className="stat-value stat-gold font-display fw-bold">{bestScore}</span>
          </div>
        </div>

        <div className="d-flex align-items-center gap-2">
          <button
            type="button"
            className="btn btn-hud-icon rounded-3 p-0 d-grid align-items-center justify-content-center"
            onClick={onTogglePause}
            aria-label="Pause or resume game"
            title="Pause (P)"
          >
            {isPaused ? (
              <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
                <path d="M7 4.5l12 7.5-12 7.5V4.5z" fill="currentColor" />
              </svg>
            ) : (
              <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
                <rect x="6" y="4" width="4" height="16" rx="1.2" fill="currentColor" />
                <rect x="14" y="4" width="4" height="16" rx="1.2" fill="currentColor" />
              </svg>
            )}
          </button>

          <button
            type="button"
            className="btn btn-hud-icon rounded-3 p-0 d-grid align-items-center justify-content-center"
            onClick={onToggleSound}
            aria-label="Toggle sound"
            aria-pressed={soundEnabled}
            title="Sound on/off"
          >
            {soundEnabled ? (
              <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
                <path d="M4 9v6h4l5 4V5L8 9H4z" fill="currentColor" />
                <path
                  d="M16.5 8.2a5 5 0 0 1 0 7.6M19.2 5.5a8.8 8.8 0 0 1 0 13"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                />
              </svg>
            ) : (
              <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
                <path d="M4 9v6h4l5 4V5L8 9H4z" fill="currentColor" />
                <path
                  d="M16 9l5 6M21 9l-5 6"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                />
              </svg>
            )}
          </button>
        </div>
      </div>
    </section>
  );
}
