import { useCallback, useEffect, useRef, useState } from "react";
import StartScreen from "./components/StartScreen.jsx";
import ScoreHud from "./components/ScoreHud.jsx";
import TempoSelector from "./components/TempoSelector.jsx";
import GameBoard from "./components/GameBoard.jsx";
import DPad from "./components/DPad.jsx";
import {
  KEY_TO_DIR,
  SPEED_PRESETS,
  STORAGE_KEY_BEST,
  STORAGE_KEY_SPEED,
} from "./game/constants.js";
import { soundEngine } from "./game/audio.js";

function readBestScore() {
  const parsed = Number.parseInt(localStorage.getItem(STORAGE_KEY_BEST) || "0", 10);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : 0;
}

function readSpeedKey() {
  const saved = localStorage.getItem(STORAGE_KEY_SPEED);
  return saved && SPEED_PRESETS[saved] ? saved : "match";
}

export default function App() {
  const [gameState, setGameState] = useState("ready"); // ready | playing | paused | gameover | victory
  const [matchId, setMatchId] = useState(0);
  const [score, setScore] = useState(0);
  const [bestScore, setBestScore] = useState(readBestScore);
  const [speedKey, setSpeedKey] = useState(readSpeedKey);
  const [soundEnabled, setSoundEnabled] = useState(true);

  const dirQueueRef = useRef([]);

  const startMatch = useCallback(() => {
    soundEngine.unlock();
    setScore(0);
    dirQueueRef.current = [];
    setMatchId((id) => id + 1);
    setGameState("playing");
  }, []);

  const togglePause = useCallback(() => {
    setGameState((prev) => {
      if (prev === "playing") return "paused";
      if (prev === "paused") return "playing";
      return prev;
    });
  }, []);

  const toggleSound = useCallback(() => {
    setSoundEnabled((prev) => {
      const next = !prev;
      soundEngine.setEnabled(next);
      return next;
    });
  }, []);

  const handleSpeedChange = useCallback((nextSpeed) => {
    if (!SPEED_PRESETS[nextSpeed]) return;
    setSpeedKey(nextSpeed);
    localStorage.setItem(STORAGE_KEY_SPEED, nextSpeed);
  }, []);

  const queueDirection = useCallback(
    (nextDir) => {
      if (gameState !== "playing") return;
      const q = dirQueueRef.current;
      if (q.length < 2 && q[q.length - 1] !== nextDir) {
        q.push(nextDir);
        soundEngine.turn();
      }
    },
    [gameState]
  );

  const handleScore = useCallback((nextScore) => {
    setScore(nextScore);
    setBestScore((prevBest) => {
      if (nextScore > prevBest) {
        localStorage.setItem(STORAGE_KEY_BEST, String(nextScore));
        return nextScore;
      }
      return prevBest;
    });
  }, []);

  const handleGameOver = useCallback((victory, finalScore) => {
    setScore(finalScore);
    setBestScore((prevBest) => {
      if (finalScore > prevBest) {
        localStorage.setItem(STORAGE_KEY_BEST, String(finalScore));
        return finalScore;
      }
      return prevBest;
    });
    setGameState(victory ? "victory" : "gameover");
  }, []);

  useEffect(() => {
    function onKeyDown(e) {
      const dir = KEY_TO_DIR[e.key];
      if (dir) {
        e.preventDefault();
        queueDirection(dir);
        return;
      }

      if (e.key === "p" || e.key === "P") {
        if (gameState === "playing" || gameState === "paused") {
          e.preventDefault();
          togglePause();
        }
        return;
      }

      if (e.key === " " || e.key === "Enter") {
        if (gameState === "ready" || gameState === "gameover" || gameState === "victory") {
          e.preventDefault();
          startMatch();
        } else if (gameState === "paused") {
          e.preventDefault();
          togglePause();
        }
      }
    }

    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [gameState, queueDirection, startMatch, togglePause]);

  if (gameState === "ready") {
    return <StartScreen onStart={startMatch} />;
  }

  return (
    <main className="container game-shell d-flex flex-column align-items-center justify-content-center gap-2 py-3 px-3">
      <ScoreHud
        score={score}
        bestScore={bestScore}
        isPaused={gameState === "paused"}
        soundEnabled={soundEnabled}
        onTogglePause={togglePause}
        onToggleSound={toggleSound}
      />

      <TempoSelector speedKey={speedKey} onChange={handleSpeedChange} />

      <GameBoard
        matchId={matchId}
        gameState={gameState}
        speedKey={speedKey}
        score={score}
        bestScore={bestScore}
        dirQueueRef={dirQueueRef}
        onScore={handleScore}
        onGameOver={handleGameOver}
        onResume={togglePause}
        onRestart={startMatch}
        onDirection={queueDirection}
      />

      <DPad onDirection={queueDirection} />
    </main>
  );
}
