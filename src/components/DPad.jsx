const CONTROLS = [
  { dir: "up", className: "dpad-up", label: "Move up", symbol: "▲" },
  { dir: "left", className: "dpad-left", label: "Move left", symbol: "◀" },
  { dir: "down", className: "dpad-down", label: "Move down", symbol: "▼" },
  { dir: "right", className: "dpad-right", label: "Move right", symbol: "▶" },
];

export default function DPad({ onDirection }) {
  return (
    <section className="dpad-grid mt-1" aria-label="Direction controls">
      {CONTROLS.map(({ dir, className, label, symbol }) => (
        <button
          key={dir}
          type="button"
          className={`btn btn-dpad rounded-3 shadow-sm d-grid align-items-center justify-content-center p-0 ${className}`}
          aria-label={label}
          onPointerDown={(e) => {
            e.preventDefault();
            onDirection(dir);
          }}
        >
          {symbol}
        </button>
      ))}
    </section>
  );
}
