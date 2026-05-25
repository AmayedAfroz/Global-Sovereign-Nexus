"use client";

import dynamic from "next/dynamic";
import React, { FormEvent, ReactNode, useEffect, useState, useRef } from "react";
import { Button } from "@/components/ui/Button";
import { LockIcon, EyeIcon, EyeOffIcon } from "@/components/icons";
import { useSystemStore } from "@/store/useSystemStore";

const AuthBackdrop3D = dynamic(
  () =>
    import("@/components/three/AuthBackdrop3D").then((m) => m.AuthBackdrop3D),
  { ssr: false },
);

export function AuthGate({ children }: { children: ReactNode }) {
  const isAuthenticated = useSystemStore((s) => s.isAuthenticated);
  const authError = useSystemStore((s) => s.authError);
  const authenticate = useSystemStore((s) => s.authenticate);

  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    await authenticate(username, password);
    setSubmitting(false);
  }


  if (isAuthenticated) return <>{children}</>;

  return (
    <AuthScreen
      onSubmit={onSubmit}
      username={username}
      setUsername={setUsername}
      password={password}
      setPassword={setPassword}
      submitting={submitting}
      authError={authError}
    />
  );
}













function AuthScreen({
  onSubmit,
  username,
  setUsername,
  password,
  setPassword,
  submitting,
  authError,
}: {
  onSubmit: (e: FormEvent) => void;
  username: string;
  setUsername: (s: string) => void;
  password: string;
  setPassword: (s: string) => void;
  submitting: boolean;
  authError: string | null;
}) {
  const [bootLines, setBootLines] = useState<string[]>([]);
  const [showPassword, setShowPassword] = useState(false);
  useEffect(() => {
    const lines = [
      "› HANDSHAKE INITIATED",
      "› TLS-1.3 KEY EXCHANGE :: OK",
      "› QUANTUM SALT ROTATED :: 0xA7E2",
      "› AWAITING OPERATOR CREDENTIAL...",
    ];
    let i = 0;
    const id = window.setInterval(() => {
      i += 1;
      setBootLines(lines.slice(0, i));
      if (i >= lines.length) window.clearInterval(id);
    }, 220);
    return () => window.clearInterval(id);
  }, []);

  const containerRef = useRef<HTMLDivElement>(null);

  function handleMouseMove(e: React.MouseEvent<HTMLDivElement>) {
    if (containerRef.current) {
      const { clientX, clientY } = e;
      const { innerWidth, innerHeight } = window;
      containerRef.current.style.setProperty("--mouse-x", `${clientX}px`);
      containerRef.current.style.setProperty("--mouse-y", `${clientY}px`);
      const offsetX = (clientX / innerWidth) * 2 - 1;
      const offsetY = (clientY / innerHeight) * 2 - 1;
      containerRef.current.style.setProperty("--rotate-x", `${-offsetY * 3}deg`);
      containerRef.current.style.setProperty("--rotate-y", `${offsetX * 3}deg`);
    }
  }

  return (
    <div
      ref={containerRef}
      onMouseMove={handleMouseMove}
      className="relative flex min-h-screen items-center justify-center overflow-hidden bg-void"
    >
      {/* Kinetic Particle Trails */}
      <ParticleCanvas />

      {/* 3D backdrop fully liberated with framing mask */}
      <div className="absolute inset-0 z-0 [mask-image:radial-gradient(ellipse_at_center,black_30%,transparent_75%)]">
        <AuthBackdrop3D />
      </div>
      {/* Vignette + grid overlays */}
      <div className="pointer-events-none absolute inset-0 bg-grid-fine bg-grid-64 opacity-30" />
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-r from-void via-transparent to-void/70" />
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-void/80 via-transparent to-void/90" />

      <div className="relative grid w-full max-w-[1400px] grid-cols-[480px_1fr_440px] gap-12 px-12 xl:px-24">
        <div className="flex flex-col justify-center relative z-10">
          <div className="flex items-center gap-2 font-mono text-[10px] uppercase tracking-widestest text-pulse">
            <span className="h-1 w-1 bg-pulse animate-pulse-soft" />
            GLOBAL SOVEREIGN NEXUS · v1.0 · TACTICAL BUILD
          </div>
          <h1 className="font-hero mt-5 text-[110px] font-black uppercase leading-[0.85] tracking-tight text-ink-50">
            Global
            <br />
            <span className="text-pulse text-glow-pulse">Sovereign</span>
          </h1>
          <div className="mt-4 h-px w-32 bg-gradient-to-r from-pulse via-pulse/40 to-transparent" />

          <p className="mt-5 max-w-[520px] font-mono text-[12px] uppercase leading-relaxed tracking-wider text-ink-300">
            Triple-core neural radio intelligence. Acquire intercepts, deploy
            countermeasures, classify modulations across PyTorch and ONNX
            engines in millisecond budgets.
          </p>

          <div className="mt-8 grid grid-cols-3 gap-3">
            {[
              { k: "ENGINES", v: "03" },
              { k: "MOD CLASSES", v: "11" },
              { k: "LATENCY", v: "<15ms" },
            ].map((s) => (
              <div
                key={s.k}
                className="corner-ticks border border-void-edge bg-void-panel/60 px-4 py-3 backdrop-blur-md"
              >
                <div className="font-mono text-[9px] uppercase tracking-widestest text-ink-400">
                  {s.k}
                </div>
                <div className="font-hero mt-1 text-[28px] font-bold leading-none tabular-nums text-pulse">
                  {s.v}
                </div>
              </div>
            ))}
          </div>

          <div className="mt-10 max-w-[420px] border-l border-pulse/30 pl-4 font-mono text-[10px] uppercase leading-relaxed tracking-widest text-ink-300">
            {bootLines.map((line, i) => (
              <div key={i} className="animate-data-tick">
                {line}
              </div>
            ))}
            {bootLines.length < 4 && (
              <span className="animate-pulse-soft text-pulse">▌</span>
            )}
          </div>
        </div>

        {/* Spacer column for 3D Globe Breathing Room */}
        <div className="pointer-events-none hidden lg:block" />

        {/* Right: login portal */}
        <div className="relative self-center">
          <div
            className={`corner-ticks relative border border-pulse/30 bg-void-panel/80 backdrop-blur-xl shadow-lift ${authError ? "animate-shake" : ""}`}
            style={{
              transform: "perspective(1000px) rotateX(var(--rotate-x, 0deg)) rotateY(var(--rotate-y, 0deg))",
              transition: "transform 0.1s cubic-bezier(0.16, 1, 0.3, 1)"
            }}
          >
            <div className="border-b border-void-edge px-6 py-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <LockIcon className="h-3.5 w-3.5 text-pulse" />
                  <span className="font-mono text-[10px] uppercase tracking-widestest text-pulse">
                    Operator Authentication
                  </span>
                </div>
                <span className="font-mono text-[9px] uppercase tracking-widestest text-ink-400">
                  // SECURE CHANNEL
                </span>
              </div>
            </div>
            <form onSubmit={onSubmit} className="space-y-5 p-6">
              <div className="space-y-4">
                <div className="space-y-2">
                  <label
                    htmlFor="username"
                    className="font-mono text-[10px] uppercase tracking-widestest text-ink-400"
                  >
                    // Operator ID
                  </label>
                  <div className="relative group">
                    <input
                      id="username"
                      type="text"
                      autoFocus
                      value={username}
                      onChange={(e) => setUsername(e.target.value)}
                      placeholder="GHOST_AUTH_KEY_REQUIRED"
                      className="w-full border border-void-edge bg-void-deep px-4 py-3 font-mono text-[14px] tracking-widest text-pulse placeholder:text-ink-500 focus:bg-pulse/5 transition-all duration-200 outline-none"
                    />
                    <div className="absolute bottom-0 left-1/2 h-[2px] w-0 -translate-x-1/2 bg-pulse transition-all duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] group-focus-within:w-full shadow-pulse-glow" />
                  </div>
                </div>

                <div className="space-y-2">
                  <label
                    htmlFor="passphrase"
                    className="font-mono text-[10px] uppercase tracking-widestest text-ink-400"
                  >
                    // Passphrase
                  </label>
                  <div className="relative group">
                    <input
                      id="passphrase"
                      type={showPassword ? "text" : "password"}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="••••••"
                      className="w-full border border-void-edge bg-void-deep pl-4 pr-24 py-3 font-mono text-[14px] tracking-widest text-pulse placeholder:text-ink-500 focus:bg-pulse/5 transition-all duration-200 outline-none"
                    />
                    <div className="absolute right-3 top-1/2 -translate-y-1/2 flex items-center gap-2">
                      <span className="pointer-events-none font-mono text-[9px] uppercase tracking-widestest text-ink-500">
                        AES-256
                      </span>
                      <button
                        type="button"
                        onClick={() => setShowPassword(!showPassword)}
                        className="text-pulse hover:text-pulse/70 transition-colors focus:outline-none"
                      >
                        {showPassword ? <EyeOffIcon className="h-3.5 w-3.5 stroke-current" /> : <EyeIcon className="h-3.5 w-3.5 stroke-current" />}
                      </button>
                    </div>
                    <div className="absolute bottom-0 left-1/2 h-[2px] w-0 -translate-x-1/2 bg-pulse transition-all duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] group-focus-within:w-full shadow-pulse-glow" />
                  </div>
                </div>
              </div>

              {authError && (
                <div className="border border-alert/40 px-3 py-2 font-mono text-[10px] uppercase tracking-widest text-alert animate-fade-up">
                  ⚠ ACCESS DENIED: INVALID CLEARANCE CREDENTIALS
                </div>
              )}

              <Button type="submit" loading={submitting} className="w-full">
                Engage Handshake →
              </Button>

              <div className="flex items-center justify-between border-t border-void-edge pt-4 font-mono text-[9px] uppercase tracking-widest text-ink-500">
                <span>// CIPHER : QUANTUM-RESIST</span>
                <span className="text-online">CHANNEL CLEAR</span>
              </div>
            </form>
          </div>
          {/* Tactical caption beneath the card */}
          <div className="mt-3 flex items-center justify-between font-mono text-[9px] uppercase tracking-widestest text-ink-500">
            <span>RECON ID · 0x9E1A4F</span>
            <span className="flex items-center gap-1">
              <span className="h-1 w-1 bg-live animate-pulse-soft" /> ENCRYPTED
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}

function ParticleCanvas() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let particles: { x: number, y: number, r: number, alpha: number, vx: number, vy: number }[] = [];
    let raf: number;
    let width = window.innerWidth;
    let height = window.innerHeight;

    const resize = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = width;
      canvas.height = height;
    };
    window.addEventListener("resize", resize);
    resize();

    const mouse = { x: -1000, y: -1000 };
    const handleMouse = (e: globalThis.MouseEvent) => {
      mouse.x = e.clientX;
      mouse.y = e.clientY;
      // Spawn 2-3 particles on movement
      const count = Math.floor(Math.random() * 2) + 2;
      for (let i = 0; i < count; i++) {
        particles.push({
          x: mouse.x,
          y: mouse.y,
          r: Math.random() * 3 + 1.5,
          alpha: 1,
          vx: (Math.random() - 0.5) * 1.5,
          vy: (Math.random() - 0.5) * 1.5 - 0.5,
        });
      }
    };
    window.addEventListener("mousemove", handleMouse);

    const animate = () => {
      ctx.clearRect(0, 0, width, height);
      for (let i = particles.length - 1; i >= 0; i--) {
        const p = particles[i];
        p.x += p.vx;
        p.y += p.vy;
        p.alpha -= 0.012; // fade out speed
        p.r *= 0.98; // shrink speed

        if (p.alpha <= 0 || p.r <= 0.1) {
          particles.splice(i, 1);
          continue;
        }

        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(0, 242, 254, ${p.alpha})`;
        ctx.shadowBlur = 12;
        ctx.shadowColor = "#00f2fe";
        ctx.fill();
      }
      raf = requestAnimationFrame(animate);
    };
    animate();

    return () => {
      window.removeEventListener("resize", resize);
      window.removeEventListener("mousemove", handleMouse);
      cancelAnimationFrame(raf);
    };
  }, []);

  return <canvas ref={canvasRef} className="pointer-events-none absolute inset-0 z-50" />;
}
