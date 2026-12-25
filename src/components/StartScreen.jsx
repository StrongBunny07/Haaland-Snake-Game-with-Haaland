import haalandHead from "../assets/haaland-head.png";
import mbappeFruit from "../assets/mbappe-fruit.png";

export default function StartScreen({ onStart }) {
  return (
    <section
      className="container-fluid start-screen d-flex flex-column align-items-center justify-content-center py-4"
      aria-label="Start screen"
    >
      <div className="d-flex align-items-center justify-content-center matchup-hero">
        <div className="face-token haaland-token rounded-circle overflow-hidden flex-shrink-0">
          <img src={haalandHead} alt="Erling Haaland" />
        </div>
        <span className="vs-badge font-display fw-bolder">VS</span>
        <div className="face-token mbappe-token rounded-circle overflow-hidden flex-shrink-0">
          <img src={mbappeFruit} alt="Kylian Mbappé" />
        </div>
      </div>

      <button
        type="button"
        className="btn btn-stadium btn-stadium-lg rounded-pill font-display fw-bold text-uppercase border-0"
        onClick={onStart}
      >
        Start
      </button>
    </section>
  );
}
