import { useEffect, useRef } from "react"

interface Props {
  onEnterQuest: () => void
  onEnterGarden: () => void
  completedCount: number
  totalStars: number
  completionPct: number
  rank: string
}

function Particle({ style }: { style: React.CSSProperties }) {
  return (
    <div
      style={{
        position: "absolute",
        width: "4px",
        height: "4px",
        borderRadius: "50%",
        background: "var(--green)",
        opacity: 0,
        animation: "particle-rise linear infinite",
        ...style,
      }}
    />
  )
}

export default function Home({
  onEnterQuest,
  onEnterGarden,
  completedCount,
  totalStars,
  completionPct,
  rank,
}: Props) {
  const particles = Array.from({ length: 18 }, (_, i) => ({
    left: `${5 + i * 5.5}%`,
    animationDuration: `${8 + (i % 5) * 2}s`,
    animationDelay: `${(i * 0.7) % 6}s`,
    width: i % 3 === 0 ? "6px" : i % 2 === 0 ? "4px" : "3px",
    height: i % 3 === 0 ? "6px" : i % 2 === 0 ? "4px" : "3px",
    opacity: 0,
  }))

  const containerRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const el = containerRef.current
    if (!el) return
    el.style.opacity = "0"
    el.style.transform = "translateY(20px)"
    requestAnimationFrame(() => {
      el.style.transition = "opacity 0.8s ease, transform 0.8s ease"
      el.style.opacity = "1"
      el.style.transform = "translateY(0)"
    })
  }, [])

  return (
    <div style={{ minHeight: "calc(100vh - 72px)", overflowX: "hidden" }}>
      {/* ── Hero Section ── */}
      <section
        style={{
          position: "relative",
          minHeight: "100vh",
          display: "flex",
          alignItems: "center",
          overflow: "hidden",
          background: "var(--bg)",
        }}
      >
        {/* Background image */}
        <div
          style={{
            position: "absolute",
            inset: 0,
            backgroundImage: `url(https://images.unsplash.com/photo-1441974231531-c6227db76b6e?w=1920&h=1080&fit=crop&auto=format)`,
            backgroundSize: "cover",
            backgroundPosition: "center",
            opacity: 0.08,
          }}
        />

        {/* Gradient overlays */}
        <div
          style={{
            position: "absolute",
            inset: 0,
            background:
              "radial-gradient(ellipse 80% 60% at 50% 40%, rgba(45,122,71,0.12) 0%, transparent 70%)",
          }}
        />
        <div
          style={{
            position: "absolute",
            bottom: 0,
            left: 0,
            right: 0,
            height: "40%",
            background:
              "linear-gradient(to top, var(--bg) 0%, transparent 100%)",
          }}
        />

        {/* Particles */}
        <div
          style={{
            position: "absolute",
            inset: 0,
            pointerEvents: "none",
            overflow: "hidden",
          }}
        >
          {particles.map((p, i) => (
            <Particle key={i} style={p} />
          ))}
        </div>

        {/* Floating botanical orbs */}
        <div
          style={{
            position: "absolute",
            top: "20%",
            right: "8%",
            width: "280px",
            height: "280px",
            borderRadius: "50%",
            background:
              "radial-gradient(circle, rgba(61,220,132,0.06) 0%, transparent 70%)",
            border: "1px solid var(--border)",
            animation: "float-slow 8s ease-in-out infinite",
          }}
        />
        <div
          style={{
            position: "absolute",
            top: "30%",
            right: "12%",
            width: "160px",
            height: "160px",
            borderRadius: "50%",
            background:
              "radial-gradient(circle, rgba(61,220,132,0.1) 0%, transparent 70%)",
            border: "1px solid var(--border2)",
            animation: "float 6s ease-in-out infinite",
            animationDelay: "1s",
          }}
        />
        <div
          style={{
            position: "absolute",
            top: "15%",
            left: "5%",
            width: "120px",
            height: "120px",
            borderRadius: "50%",
            background:
              "radial-gradient(circle, rgba(200,162,37,0.07) 0%, transparent 70%)",
            border: "1px solid rgba(200,162,37,0.15)",
            animation: "float-slow 10s ease-in-out infinite",
            animationDelay: "3s",
          }}
        />

        {/* Hero content */}
        <div
          ref={containerRef}
          style={{
            position: "relative",
            zIndex: 2,
            maxWidth: "1400px",
            margin: "0 auto",
            padding: "80px 40px 40px",
            display: "grid",
            gridTemplateColumns: "1fr 420px",
            gap: "60px",
            alignItems: "center",
            width: "100%",
          }}
        >
          {/* Left: Text */}
          <div>
            {/* Badge */}
            <div
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: "8px",
                padding: "6px 16px",
                background: "var(--glass)",
                border: "1px solid var(--border2)",
                borderRadius: "999px",
                marginBottom: "32px",
                backdropFilter: "blur(12px)",
              }}
            >
              <div
                style={{
                  width: "6px",
                  height: "6px",
                  borderRadius: "50%",
                  background: "var(--green)",
                  boxShadow: "var(--glow)",
                }}
              />
              <span
                style={{
                  fontFamily: "Manrope, sans-serif",
                  fontWeight: 600,
                  fontSize: "0.75rem",
                  color: "var(--green)",
                  letterSpacing: "0.12em",
                }}
              >
                AYUSH MEDICINAL LEARNING PLATFORM
              </span>
            </div>

            {/* Main heading */}
            <h1
              style={{
                fontFamily: "Manrope, sans-serif",
                fontWeight: 900,
                fontSize: "clamp(4rem, 8vw, 7rem)",
                lineHeight: 0.92,
                letterSpacing: "-0.03em",
                margin: "0 0 24px",
                background:
                  "linear-gradient(135deg, var(--green) 0%, #9effd4 40%, var(--gold2) 80%, var(--text) 100%)",
                WebkitBackgroundClip: "text",
                WebkitTextFillColor: "transparent",
                backgroundClip: "text",
              }}
            >
              HERB
              <br />
              VERSE
            </h1>

            <p
              style={{
                fontFamily: "Manrope, sans-serif",
                fontWeight: 700,
                fontSize: "1.5rem",
                color: "var(--text)",
                marginBottom: "16px",
                letterSpacing: "0.01em",
              }}
            >
              Learn Plants. Unlock Nature.
            </p>
            <p
              style={{
                fontSize: "1.05rem",
                color: "var(--text2)",
                lineHeight: 1.7,
                maxWidth: "520px",
                marginBottom: "44px",
              }}
            >
              Explore 50 AYUSH medicinal plants through immersive level quests,
              knowledge challenges, and a living virtual botanical garden. Every
              plant is a world waiting to be discovered.
            </p>

            {/* CTA Buttons */}
            <div style={{ display: "flex", gap: "16px", flexWrap: "wrap" }}>
              <button
                onClick={onEnterQuest}
                className="btn-primary"
                style={{
                  padding: "16px 36px",
                  borderRadius: "14px",
                  fontSize: "1rem",
                  display: "flex",
                  alignItems: "center",
                  gap: "10px",
                }}
              >
                <span style={{ fontSize: "18px" }}>⬡</span>
                Enter Level Quest
              </button>
              <button
                onClick={onEnterGarden}
                className="btn-ghost"
                style={{
                  padding: "16px 32px",
                  borderRadius: "14px",
                  fontSize: "1rem",
                  display: "flex",
                  alignItems: "center",
                  gap: "10px",
                }}
              >
                <span style={{ fontSize: "18px" }}>🌿</span>
                Explore Virtual Garden
              </button>
            </div>

            {/* Stats strip */}
            <div
              style={{
                display: "flex",
                gap: "32px",
                marginTop: "52px",
                paddingTop: "32px",
                borderTop: "1px solid var(--border)",
              }}
            >
              {[
                { value: "50", label: "Medicinal Plants" },
                { value: "750", label: "Quiz Questions" },
                { value: "3", label: "Star Mastery Levels" },
                { value: "∞", label: "Discoveries" },
              ].map((s) => (
                <div key={s.label}>
                  <div
                    style={{
                      fontFamily: "Manrope, sans-serif",
                      fontWeight: 800,
                      fontSize: "2rem",
                      color: "var(--green)",
                    }}
                  >
                    {s.value}
                  </div>
                  <div
                    style={{
                      fontSize: "0.8rem",
                      color: "var(--text3)",
                      letterSpacing: "0.05em",
                    }}
                  >
                    {s.label}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Right: Floating UI panels */}
          <div style={{ position: "relative", height: "560px" }}>
            {/* Main portal orb */}
            <div
              style={{
                position: "absolute",
                top: "50%",
                left: "50%",
                transform: "translate(-50%, -50%)",
                width: "260px",
                height: "260px",
                borderRadius: "50%",
                background:
                  "radial-gradient(circle, rgba(61,220,132,0.15) 0%, rgba(45,122,71,0.08) 40%, transparent 70%)",
                border: "1px solid var(--border2)",
                boxShadow: "var(--glow2)",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                animation: "float-slow 7s ease-in-out infinite",
              }}
            >
              <div
                style={{
                  fontSize: "80px",
                  filter: "drop-shadow(0 0 20px rgba(61,220,132,0.5))",
                }}
              >
                🌿
              </div>
              {/* Orbiting rings */}
              {[1, 2].map((r) => (
                <div
                  key={r}
                  style={{
                    position: "absolute",
                    width: `${220 + r * 50}px`,
                    height: `${220 + r * 50}px`,
                    borderRadius: "50%",
                    border: `1px solid rgba(61,220,132,${0.12 - r * 0.04})`,
                  }}
                />
              ))}
            </div>

            {/* Progress card */}
            <div
              style={{
                position: "absolute",
                top: "8%",
                left: "-10%",
                padding: "18px 22px",
                background: "var(--card)",
                backdropFilter: "blur(20px)",
                border: "1px solid var(--border2)",
                borderRadius: "16px",
                minWidth: "180px",
                animation: "float 5s ease-in-out infinite",
                boxShadow: "var(--shadow)",
              }}
            >
              <div
                style={{
                  fontSize: "11px",
                  color: "var(--text3)",
                  letterSpacing: "0.1em",
                  marginBottom: "8px",
                }}
              >
                YOUR PROGRESS
              </div>
              <div
                style={{
                  fontFamily: "Manrope, sans-serif",
                  fontWeight: 800,
                  fontSize: "1.8rem",
                  color: "var(--green)",
                }}
              >
                {completionPct}%
              </div>
              <div
                style={{
                  fontSize: "12px",
                  color: "var(--text2)",
                  marginBottom: "10px",
                }}
              >
                {completedCount}/50 Plants
              </div>
              <div className="progress-track" style={{ height: "4px" }}>
                <div
                  className="progress-fill"
                  style={{ width: `${completionPct}%`, height: "4px" }}
                />
              </div>
            </div>

            {/* Stars card */}
            <div
              style={{
                position: "absolute",
                top: "12%",
                right: "-8%",
                padding: "18px 22px",
                background: "var(--card)",
                backdropFilter: "blur(20px)",
                border: "1px solid rgba(200,162,37,0.2)",
                borderRadius: "16px",
                animation: "float 6s ease-in-out infinite",
                animationDelay: "1.5s",
                boxShadow: "var(--shadow), var(--gold-glow)",
              }}
            >
              <div
                style={{
                  fontSize: "11px",
                  color: "var(--text3)",
                  letterSpacing: "0.1em",
                  marginBottom: "8px",
                }}
              >
                TOTAL STARS
              </div>
              <div style={{ display: "flex", gap: "4px", marginBottom: "6px" }}>
                {[1, 2, 3].map((s) => (
                  <span
                    key={s}
                    style={{
                      fontSize: "20px",
                      filter:
                        totalStars > 0
                          ? "drop-shadow(0 0 6px rgba(200,162,37,0.6))"
                          : "none",
                      opacity: totalStars > 0 ? 1 : 0.3,
                    }}
                  >
                    ⭐
                  </span>
                ))}
              </div>
              <div
                style={{
                  fontFamily: "Manrope, sans-serif",
                  fontWeight: 800,
                  fontSize: "1.5rem",
                  color: "var(--gold2)",
                }}
              >
                {totalStars} / 150
              </div>
            </div>

            {/* Rank card */}
            <div
              style={{
                position: "absolute",
                bottom: "8%",
                left: "0%",
                padding: "16px 20px",
                background: "var(--card)",
                backdropFilter: "blur(20px)",
                border: "1px solid var(--border2)",
                borderRadius: "14px",
                animation: "float 7s ease-in-out infinite",
                animationDelay: "2s",
                boxShadow: "var(--shadow)",
              }}
            >
              <div
                style={{
                  fontSize: "11px",
                  color: "var(--text3)",
                  letterSpacing: "0.1em",
                  marginBottom: "6px",
                }}
              >
                CURRENT RANK
              </div>
              <div
                style={{ display: "flex", alignItems: "center", gap: "8px" }}
              >
                <div
                  style={{
                    width: "32px",
                    height: "32px",
                    background:
                      "linear-gradient(135deg, var(--green-dim), var(--green))",
                    borderRadius: "8px",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    fontSize: "16px",
                  }}
                >
                  🏅
                </div>
                <div
                  style={{
                    fontFamily: "Manrope, sans-serif",
                    fontWeight: 700,
                    fontSize: "1rem",
                    color: "var(--text)",
                  }}
                >
                  {rank}
                </div>
              </div>
            </div>

            {/* Plant discovery card */}
            <div
              style={{
                position: "absolute",
                bottom: "5%",
                right: "-5%",
                padding: "16px 20px",
                background: "var(--card)",
                backdropFilter: "blur(20px)",
                border: "1px solid var(--border)",
                borderRadius: "14px",
                animation: "float 5s ease-in-out infinite",
                animationDelay: "0.5s",
                boxShadow: "var(--shadow)",
              }}
            >
              <div
                style={{
                  fontSize: "11px",
                  color: "var(--text3)",
                  letterSpacing: "0.1em",
                  marginBottom: "6px",
                }}
              >
                DISCOVERED
              </div>
              <div style={{ display: "flex", gap: "3px", marginBottom: "4px" }}>
                {["🌿", "🌺", "🍀", "🌱", "🌸"].map((e, i) => (
                  <span
                    key={i}
                    style={{
                      fontSize: "16px",
                      opacity: i < completedCount ? 1 : 0.25,
                    }}
                  >
                    {e}
                  </span>
                ))}
              </div>
              <div style={{ fontSize: "12px", color: "var(--text2)" }}>
                {completedCount} plants
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ── Mode Selection ── */}
      <section
        style={{
          maxWidth: "1400px",
          margin: "0 auto",
          padding: "80px 40px",
          display: "grid",
          gridTemplateColumns: "1fr 1fr",
          gap: "24px",
        }}
      >
        {/* Level Quest Mode */}
        <div
          onClick={onEnterQuest}
          style={{
            position: "relative",
            padding: "52px 44px",
            background:
              "linear-gradient(135deg, rgba(26,90,53,0.4) 0%, rgba(12,30,20,0.6) 100%)",
            border: "1px solid var(--border2)",
            borderRadius: "24px",
            cursor: "pointer",
            overflow: "hidden",
            transition: "all 0.3s ease",
          }}
          onMouseEnter={(e) => {
            ;(e.currentTarget as HTMLDivElement).style.borderColor =
              "var(--border3)"
            ;(e.currentTarget as HTMLDivElement).style.boxShadow =
              "var(--glow2)"
            ;(e.currentTarget as HTMLDivElement).style.transform =
              "translateY(-4px)"
          }}
          onMouseLeave={(e) => {
            ;(e.currentTarget as HTMLDivElement).style.borderColor =
              "var(--border2)"
            ;(e.currentTarget as HTMLDivElement).style.boxShadow = "none"
            ;(e.currentTarget as HTMLDivElement).style.transform =
              "translateY(0)"
          }}
        >
          <div
            style={{
              position: "absolute",
              top: 0,
              right: 0,
              width: "200px",
              height: "200px",
              background:
                "radial-gradient(circle, rgba(61,220,132,0.1) 0%, transparent 70%)",
              borderRadius: "50%",
              transform: "translate(30%, -30%)",
            }}
          />
          <div style={{ fontSize: "48px", marginBottom: "20px" }}>⬡</div>
          <div
            style={{
              fontFamily: "Manrope, sans-serif",
              fontWeight: 800,
              fontSize: "2rem",
              color: "var(--text)",
              letterSpacing: "-0.02em",
              marginBottom: "12px",
            }}
          >
            Level Quest
          </div>
          <div
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: "6px",
              padding: "4px 12px",
              background: "rgba(61,220,132,0.12)",
              border: "1px solid var(--border2)",
              borderRadius: "999px",
              marginBottom: "20px",
            }}
          >
            <span
              style={{
                width: "6px",
                height: "6px",
                borderRadius: "50%",
                background: "var(--green)",
                display: "inline-block",
              }}
            />
            <span
              style={{
                fontSize: "0.7rem",
                color: "var(--green)",
                fontWeight: 600,
                letterSpacing: "0.1em",
              }}
            >
              50 PROGRESSIVE LEVELS
            </span>
          </div>
          <p
            style={{
              color: "var(--text2)",
              fontSize: "1rem",
              lineHeight: 1.6,
              marginBottom: "28px",
            }}
          >
            Journey through 50 medicinal plants on an epic quest map. Each level
            is a 3-step learning adventure — discover, study, and prove your
            mastery.
          </p>
          <div style={{ display: "flex", gap: "20px", marginBottom: "28px" }}>
            {["Plant Discovery", "Uses & Anatomy", "Knowledge Quiz"].map(
              (s, i) => (
                <div
                  key={s}
                  style={{ display: "flex", alignItems: "center", gap: "6px" }}
                >
                  <div
                    style={{
                      width: "22px",
                      height: "22px",
                      borderRadius: "50%",
                      background: "var(--green-dim)",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      fontSize: "11px",
                      fontWeight: 800,
                      color: "var(--green)",
                      fontFamily: "Manrope, sans-serif",
                    }}
                  >
                    {i + 1}
                  </div>
                  <span style={{ fontSize: "0.78rem", color: "var(--text3)" }}>
                    {s}
                  </span>
                </div>
              ),
            )}
          </div>
          <button
            className="btn-primary"
            style={{
              padding: "12px 28px",
              borderRadius: "12px",
              fontSize: "0.9rem",
            }}
          >
            Start Journey →
          </button>
        </div>

        {/* Virtual Garden Mode */}
        <div
          onClick={onEnterGarden}
          style={{
            position: "relative",
            padding: "52px 44px",
            background:
              "linear-gradient(135deg, rgba(10,25,20,0.6) 0%, rgba(15,40,25,0.4) 100%)",
            border: "1px solid var(--border)",
            borderRadius: "24px",
            cursor: "pointer",
            overflow: "hidden",
            transition: "all 0.3s ease",
          }}
          onMouseEnter={(e) => {
            ;(e.currentTarget as HTMLDivElement).style.borderColor =
              "var(--border2)"
            ;(e.currentTarget as HTMLDivElement).style.boxShadow = "var(--glow)"
            ;(e.currentTarget as HTMLDivElement).style.transform =
              "translateY(-4px)"
          }}
          onMouseLeave={(e) => {
            ;(e.currentTarget as HTMLDivElement).style.borderColor =
              "var(--border)"
            ;(e.currentTarget as HTMLDivElement).style.boxShadow = "none"
            ;(e.currentTarget as HTMLDivElement).style.transform =
              "translateY(0)"
          }}
        >
          <div
            style={{
              position: "absolute",
              top: 0,
              right: 0,
              width: "200px",
              height: "200px",
              background:
                "radial-gradient(circle, rgba(61,220,132,0.06) 0%, transparent 70%)",
              borderRadius: "50%",
              transform: "translate(30%, -30%)",
            }}
          />
          <div style={{ fontSize: "48px", marginBottom: "20px" }}>🌿</div>
          <div
            style={{
              fontFamily: "Manrope, sans-serif",
              fontWeight: 800,
              fontSize: "2rem",
              color: "var(--text)",
              letterSpacing: "-0.02em",
              marginBottom: "12px",
            }}
          >
            Virtual Garden
          </div>
          <div
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: "6px",
              padding: "4px 12px",
              background: "rgba(61,220,132,0.08)",
              border: "1px solid var(--border)",
              borderRadius: "999px",
              marginBottom: "20px",
            }}
          >
            <span
              style={{
                width: "6px",
                height: "6px",
                borderRadius: "50%",
                background: "var(--green)",
                display: "inline-block",
              }}
            />
            <span
              style={{
                fontSize: "0.7rem",
                color: "var(--green)",
                fontWeight: 600,
                letterSpacing: "0.1em",
              }}
            >
              INTERACTIVE EXPLORATION
            </span>
          </div>
          <p
            style={{
              color: "var(--text2)",
              fontSize: "1rem",
              lineHeight: 1.6,
              marginBottom: "28px",
            }}
          >
            Walk through a living botanical garden using keyboard controls.
            Approach plants to reveal their secrets, and click to enter their
            Level Quest directly.
          </p>
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "1fr 1fr",
              gap: "10px",
              marginBottom: "28px",
            }}
          >
            {[
              { icon: "🎮", text: "WASD / Arrow Keys" },
              { icon: "🌿", text: "15 Plants to Discover" },
              { icon: "✨", text: "Ambient Particles" },
              { icon: "📖", text: "Click to Learn" },
            ].map((f) => (
              <div
                key={f.text}
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: "8px",
                  padding: "8px 12px",
                  background: "var(--glass)",
                  border: "1px solid var(--border)",
                  borderRadius: "10px",
                }}
              >
                <span style={{ fontSize: "14px" }}>{f.icon}</span>
                <span style={{ fontSize: "0.78rem", color: "var(--text2)" }}>
                  {f.text}
                </span>
              </div>
            ))}
          </div>
          <button
            className="btn-ghost"
            style={{
              padding: "12px 28px",
              borderRadius: "12px",
              fontSize: "0.9rem",
            }}
          >
            Enter Garden →
          </button>
        </div>
      </section>

      {/* ── Feature strip ── */}
      <section
        style={{
          background: "var(--bg2)",
          borderTop: "1px solid var(--border)",
          borderBottom: "1px solid var(--border)",
          padding: "48px 40px",
        }}
      >
        <div
          style={{
            maxWidth: "1400px",
            margin: "0 auto",
            display: "flex",
            gap: "0",
            justifyContent: "space-around",
          }}
        >
          {[
            {
              icon: "🏆",
              title: "3-Star Mastery",
              desc: "Earn 1, 2, or 3 stars based on quiz performance",
            },
            {
              icon: "🗺",
              title: "Level Map",
              desc: "Visual 50-level progression path with unlock system",
            },
            {
              icon: "🔬",
              title: "Plant Anatomy",
              desc: "Interactive anatomical sections for each plant",
            },
            {
              icon: "📊",
              title: "Progress Tracking",
              desc: "Detailed achievements and completion analytics",
            },
            {
              icon: "🎨",
              title: "Dark / Light Mode",
              desc: "Premium adaptive visual experience",
            },
          ].map((f) => (
            <div
              key={f.title}
              style={{ textAlign: "center", maxWidth: "200px" }}
            >
              <div style={{ fontSize: "32px", marginBottom: "12px" }}>
                {f.icon}
              </div>
              <div
                style={{
                  fontFamily: "Manrope, sans-serif",
                  fontWeight: 700,
                  fontSize: "0.95rem",
                  color: "var(--text)",
                  marginBottom: "6px",
                }}
              >
                {f.title}
              </div>
              <div
                style={{
                  fontSize: "0.8rem",
                  color: "var(--text3)",
                  lineHeight: 1.5,
                }}
              >
                {f.desc}
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  )
}
