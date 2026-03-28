import { useCallback, useEffect, useRef, useState } from "react";

// ─── Timing constants ────────────────────────────────────────────────────────
// Letters begin appearing at 1500ms via CSS animation-delay offset in AnimatedLetter
const LETTER_LETTER_DELAY = 80;
const SHIMMER_START = 4500;
const QUESTION_REVEAL = 7200;

const BIRTHDAY_TEXT = "🎉 Happy Birthday Junaira Asfaq 🎉";
const TOTAL_LETTERS = BIRTHDAY_TEXT.length;

const CONFETTI = ["🎉", "🎊", "✨", "🌟", "💫", "🎈"] as const;
const LETTER_ITEMS = BIRTHDAY_TEXT.split("").map((ch, idx) => ({
  ch,
  idx,
  key: `letter-${idx}`,
}));

// ─── Types ───────────────────────────────────────────────────────────────────
interface Star {
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  color: string;
  alpha: number;
  targetAlpha: number;
  twinkleSpeed: number;
  twinkleDir: number;
  glow: boolean;
}

type Phase = "intro" | "question" | "popup";

interface NoPos {
  top: number;
  left: number;
}

// ─── Particle Canvas ─────────────────────────────────────────────────────────
const STAR_COLORS = ["#FF4FD8", "#35D7FF", "#b06fff", "#ffffff", "#ff8ae8"];

function StarCanvas({ fadeInDuration }: { fadeInDuration: number }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const startTime = useRef(Date.now());

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d") as CanvasRenderingContext2D;

    let animId: number;
    const stars: Star[] = [];
    let W = window.innerWidth;
    let H = window.innerHeight;
    canvas.width = W;
    canvas.height = H;

    function makestar(): Star {
      const isGlow = Math.random() < 0.2;
      return {
        x: Math.random() * W,
        y: Math.random() * H,
        vx: (Math.random() - 0.5) * 0.25,
        vy: (Math.random() - 0.5) * 0.25,
        radius: isGlow ? Math.random() * 2.5 + 1.5 : Math.random() * 1.5 + 0.5,
        color: STAR_COLORS[Math.floor(Math.random() * STAR_COLORS.length)],
        alpha: 0,
        targetAlpha: Math.random() * 0.55 + 0.2,
        twinkleSpeed: Math.random() * 0.008 + 0.003,
        twinkleDir: 1,
        glow: isGlow,
      };
    }

    for (let i = 0; i < 140; i++) stars.push(makestar());

    function draw() {
      ctx.clearRect(0, 0, W, H);
      const elapsed = Date.now() - startTime.current;
      const fadePct = Math.min(1, elapsed / fadeInDuration);

      for (const s of stars) {
        const targetA = s.targetAlpha * fadePct;

        s.alpha += s.twinkleSpeed * s.twinkleDir;
        if (s.alpha >= targetA) {
          s.alpha = targetA;
          s.twinkleDir = -1;
        } else if (s.alpha <= targetA * 0.3) {
          s.twinkleDir = 1;
        }

        ctx.save();
        ctx.globalAlpha = Math.max(0, s.alpha);
        if (s.glow) {
          ctx.shadowColor = s.color;
          ctx.shadowBlur = 12;
        }
        ctx.fillStyle = s.color;
        ctx.beginPath();
        ctx.arc(s.x, s.y, s.radius, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();

        s.x += s.vx;
        s.y += s.vy;
        if (s.x < -5) s.x = W + 5;
        if (s.x > W + 5) s.x = -5;
        if (s.y < -5) s.y = H + 5;
        if (s.y > H + 5) s.y = -5;
      }

      animId = requestAnimationFrame(draw);
    }

    draw();

    function onResize() {
      const c = canvasRef.current;
      if (!c) return;
      W = window.innerWidth;
      H = window.innerHeight;
      c.width = W;
      c.height = H;
    }
    window.addEventListener("resize", onResize);
    return () => {
      cancelAnimationFrame(animId);
      window.removeEventListener("resize", onResize);
    };
  }, [fadeInDuration]);

  return (
    <canvas
      ref={canvasRef}
      style={{
        position: "fixed",
        inset: 0,
        width: "100vw",
        height: "100vh",
        pointerEvents: "none",
        zIndex: 0,
      }}
    />
  );
}

// ─── Letter component ─────────────────────────────────────────────────────────
function AnimatedLetter({
  char,
  index,
  shimmerActive,
}: {
  char: string;
  index: number;
  shimmerActive: boolean;
}) {
  const delay = `${1500 + index * LETTER_LETTER_DELAY}ms`;

  if (char === " ")
    return (
      <span
        style={{ display: "inline-block", width: "0.35em" }}
        aria-hidden="true"
      />
    );

  return (
    <span
      className={shimmerActive ? "letter shimmer-active" : "letter"}
      style={
        {
          display: "inline-block",
          animationDelay: delay,
          "--shimmer-delay": delay,
        } as React.CSSProperties
      }
    >
      {char}
    </span>
  );
}

// ─── Main App ─────────────────────────────────────────────────────────────────
export default function App() {
  const [phase, setPhase] = useState<Phase>("intro");
  const [shimmerActive, setShimmerActive] = useState(false);
  const [questionVisible, setQuestionVisible] = useState(false);
  const [noPos, setNoPos] = useState<NoPos>({ top: 0, left: 0 });
  const noRef = useRef<HTMLButtonElement>(null);
  const noInitialized = useRef(false);

  // Orchestrate phases
  useEffect(() => {
    const timers: ReturnType<typeof setTimeout>[] = [];

    // Shimmer sweep
    timers.push(setTimeout(() => setShimmerActive(true), SHIMMER_START));

    // Question reveal
    timers.push(setTimeout(() => setQuestionVisible(true), QUESTION_REVEAL));

    return () => timers.forEach(clearTimeout);
  }, []);

  // Initialize No button position
  useEffect(() => {
    if (questionVisible && !noInitialized.current) {
      noInitialized.current = true;
      const btnW = 160;
      const btnH = 52;
      const centerX = window.innerWidth / 2 + 100;
      const centerY = window.innerHeight / 2 + 80;
      setNoPos({
        top: Math.min(centerY, window.innerHeight - btnH - 20),
        left: Math.min(centerX, window.innerWidth - btnW - 20),
      });
    }
  }, [questionVisible]);

  const randomizeNoPos = useCallback(() => {
    const btnW = noRef.current?.offsetWidth ?? 160;
    const btnH = noRef.current?.offsetHeight ?? 52;
    const margin = 20;
    const maxLeft = window.innerWidth - btnW - margin;
    const maxTop = window.innerHeight - btnH - margin;
    setNoPos({
      top: Math.max(margin, Math.floor(Math.random() * maxTop)),
      left: Math.max(margin, Math.floor(Math.random() * maxLeft)),
    });
  }, []);

  const closePopup = useCallback(() => setPhase("question"), []);

  return (
    <div className="app-root">
      <StarCanvas fadeInDuration={2000} />
      <div className="ambient-glow" aria-hidden="true" />

      <main className="main-content">
        {/* Title block */}
        <div
          className={`title-block${shimmerActive ? " zoom-in" : ""}`}
          aria-label={BIRTHDAY_TEXT}
        >
          <h1 className="birthday-title">
            {LETTER_ITEMS.map(({ ch, key, idx }) => (
              <AnimatedLetter
                key={key}
                char={ch}
                index={idx}
                shimmerActive={shimmerActive}
              />
            ))}
          </h1>
          {shimmerActive && (
            <div
              className="shimmer-sweep"
              style={{
                animationDelay: `${TOTAL_LETTERS * LETTER_LETTER_DELAY + 200}ms`,
              }}
              aria-hidden="true"
            />
          )}
        </div>

        {/* Step 2 — Question */}
        {questionVisible && (
          <div className="question-section">
            <p className="question-text">Cake khaoyabe to? 🎂</p>
            <button
              type="button"
              data-ocid="birthday.primary_button"
              className="btn-yes"
              onClick={() => setPhase("popup")}
            >
              Yes 🎂
            </button>
          </div>
        )}
      </main>

      {/* Floating No button */}
      {questionVisible && (
        <button
          ref={noRef}
          type="button"
          data-ocid="birthday.secondary_button"
          className="btn-no"
          onMouseEnter={randomizeNoPos}
          onMouseMove={randomizeNoPos}
          onTouchStart={randomizeNoPos}
          style={{ position: "fixed", top: noPos.top, left: noPos.left }}
        >
          No 🙅
        </button>
      )}

      {/* Popup */}
      {phase === "popup" && (
        // biome-ignore lint/a11y/useKeyWithClickEvents: backdrop dismiss
        <div
          data-ocid="birthday.modal"
          className="popup-overlay"
          onClick={closePopup}
        >
          {/* biome-ignore lint/a11y/useKeyWithClickEvents: stops propagation */}
          <div className="popup-card" onClick={(e) => e.stopPropagation()}>
            <div className="popup-confetti" aria-hidden="true">
              {CONFETTI.map((emoji) => (
                <span
                  key={emoji}
                  className="confetti-emoji"
                  style={{
                    animationDelay: `${CONFETTI.indexOf(emoji) * 0.12}s`,
                  }}
                >
                  {emoji}
                </span>
              ))}
            </div>
            <p className="popup-text">Thik ache taka pathiye daw 😁</p>
            <p className="popup-hint">(Tap outside to dismiss)</p>
            <button
              type="button"
              data-ocid="birthday.close_button"
              className="btn-yes btn-popup-close"
              onClick={closePopup}
            >
              Haha 😄
            </button>
          </div>
        </div>
      )}

      {/* Footer */}
      <footer className="site-footer">
        © {new Date().getFullYear()}. Built with ❤️ using{" "}
        <a
          href={`https://caffeine.ai?utm_source=caffeine-footer&utm_medium=referral&utm_content=${encodeURIComponent(window.location.hostname)}`}
          target="_blank"
          rel="noopener noreferrer"
          className="footer-link"
        >
          caffeine.ai
        </a>
      </footer>
    </div>
  );
}
