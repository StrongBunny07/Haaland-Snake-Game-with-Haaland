import { SPEED_PRESETS } from "../game/constants.js";

export default function TempoSelector({ speedKey, onChange }) {
  return (
    <section className="d-flex justify-content-center w-100" aria-label="Tempo">
      <div className="btn-group tempo-group rounded-pill" role="group" aria-label="Game speed">
        {Object.entries(SPEED_PRESETS).map(([key, preset]) => (
          <button
            key={key}
            type="button"
            className={`btn btn-tempo rounded-pill fw-semibold ${speedKey === key ? "active" : ""}`}
            onClick={(e) => {
              onChange(key);
              e.currentTarget.blur();
            }}
          >
            {preset.label}
          </button>
        ))}
      </div>
    </section>
  );
}
