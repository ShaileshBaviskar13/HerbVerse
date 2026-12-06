import type { LevelState } from "../App"
import type { PlantSummary } from "../types/api"

interface Props {
  levels: LevelState[]
  plants: PlantSummary[]
  onEnterLevel: (id: number) => void
  completionPct: number
}

// Pre-compute S-curve positions for 50 nodes
function computeNodePositions(): NodePosition[] {
  const positions: NodePosition[] = []
  const ROWS = 7
  const PER_ROW = [8, 8, 8, 7, 7, 6, 6] // 50 total

  let idx = 0
  for (let row = 0; row < ROWS; row++) {
    const count = PER_ROW[row]
    const yBase = 88 - row * 13
    const leftToRight = row % 2 === 0

    for (let col = 0; col < count; col++) {
      const xFrac = count > 1 ? col / (count - 1) : 0.5
      const x = leftToRight ? 8 + xFrac * 84 : 92 - xFrac * 84
      // Add organic vertical variation
      const yVar = Math.sin((col / count) * Math.PI) * 3
      positions[idx] = { x, y: yBase - yVar }
      idx++
    }
  }
  return positions
}

const NODE_POSITIONS = computeNodePositions()

interface NodePosition {
  x: number
  y: number
}

const MILESTONES: Record<number, string> = {
  10: "HERB INITIATE",
  20: "PLANT SCHOLAR",
  30: "BOTANICAL SAGE",
  40: "NATURE MASTER",
  50: "GRAND BOTANIST",
}

function Stars({ count }: { count: number }) {
  return (
    <div style={{ display: "flex", gap: "1px", justifyContent: "center" }}>
      {[1, 2, 3].map((s) => (
        <span
          key={s}
          style={{
            fontSize: "8px",
            filter:
              s <= count ? "drop-shadow(0 0 4px rgba(200,162,37,0.8))" : "none",
            opacity: s <= count ? 1 : 0.2,
          }}
        >
          ⭐
        </span>
      ))}
    </div>
  )
}

export default function LevelQuest({
  levels,
  plants,
  onEnterLevel,
  completionPct,
}: Props) {
  const completedCount = levels.filter((l) => l.completed).length

  const currentLevel =
    levels.find((l) => l.unlocked && !l.completed)?.id ?? null

  if (plants.length === 0) {
    return (
      <div
        role="status"
        style={{
          minHeight: "70vh",
          display: "grid",
          placeItems: "center",
          color: "var(--text2)",
        }}
      >
        No published plant levels are available yet.
      </div>
    )
  }

  // Build SVG path between nodes
  function buildPath(): string {
    let d = ""
    for (let i = 0; i < NODE_POSITIONS.length - 1; i++) {
      const a = NODE_POSITIONS[i]
      const b = NODE_POSITIONS[i + 1]
      if (i === 0) {
        d += `M ${a.x} ${a.y} `
      }
      // Quadratic bezier for organic curves
      const cx = (a.x + b.x) / 2
      const cy = (a.y + b.y) / 2 - 2
      d += `Q ${cx} ${cy} ${b.x} ${b.y} `
    }
    return d
  }

  return (
    <div
      style={{
        minHeight: "calc(100vh - 72px)",
        background: "var(--bg)",
        padding: "0",
      }}
    >
      {/* Header */}
      <div
        style={{
          background: "var(--bg2)",
          borderBottom: "1px solid var(--border)",
          padding: "28px 40px",
          display: "flex",
          alignItems: "center",
          gap: "24px",
          flexWrap: "wrap",
        }}
      >
        <div>
          <h1
            style={{
              fontFamily: "Manrope, sans-serif",
              fontWeight: 800,
              fontSize: "1.75rem",
              margin: 0,
              letterSpacing: "-0.02em",
            }}
          >
            Level Quest
          </h1>
          <p
            style={{
              color: "var(--text2)",
              fontSize: "0.875rem",
              margin: "4px 0 0",
            }}
          >
            {completedCount} / 50 plants mastered · {completionPct}% complete
          </p>
        </div>

        <div style={{ flex: 1, maxWidth: "400px" }}>
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              marginBottom: "6px",
            }}
          >
            <span style={{ fontSize: "0.75rem", color: "var(--text3)" }}>
              Overall Progress
            </span>
            <span
              style={{
                fontSize: "0.75rem",
                color: "var(--green)",
                fontWeight: 600,
              }}
            >
              {completionPct}%
            </span>
          </div>
          <div className="progress-track" style={{ height: "6px" }}>
            <div
              className="progress-fill"
              style={{ width: `${completionPct}%`, height: "6px" }}
            />
          </div>
        </div>

        {/* Legend */}
        <div style={{ display: "flex", gap: "16px", marginLeft: "auto" }}>
          {[
            { color: "var(--bg3)", border: "var(--border)", label: "Locked" },
            {
              color: "rgba(45,122,71,0.3)",
              border: "var(--border2)",
              label: "Unlocked",
            },
            {
              color: "rgba(200,162,37,0.2)",
              border: "rgba(200,162,37,0.4)",
              label: "Completed",
            },
          ].map((l) => (
            <div
              key={l.label}
              style={{ display: "flex", alignItems: "center", gap: "6px" }}
            >
              <div
                style={{
                  width: "12px",
                  height: "12px",
                  borderRadius: "50%",
                  background: l.color,
                  border: `1px solid ${l.border}`,
                }}
              />
              <span style={{ fontSize: "0.75rem", color: "var(--text3)" }}>
                {l.label}
              </span>
            </div>
          ))}
        </div>
      </div>

      {/* Map */}
      <div
        style={{
          overflowY: "auto",
          maxHeight: "calc(100vh - 200px)",
          position: "relative",
        }}
      >
        <div
          style={{
            position: "relative",
            width: "100%",
            height: "750px",
            minHeight: "750px",
          }}
        >
          {/* SVG connecting paths */}
          <svg
            style={{
              position: "absolute",
              inset: 0,
              width: "100%",
              height: "100%",
              pointerEvents: "none",
            }}
            viewBox="0 0 100 100"
            preserveAspectRatio="none"
          >
            <defs>
              <linearGradient id="pathGrad" x1="0%" y1="100%" x2="0%" y2="0%">
                <stop offset="0%" stopColor="rgba(61,220,132,0.1)" />
                <stop offset="100%" stopColor="rgba(61,220,132,0.3)" />
              </linearGradient>
            </defs>
            <path
              d={buildPath()}
              fill="none"
              stroke="url(#pathGrad)"
              strokeWidth="0.4"
              strokeDasharray="1 0.8"
            />
            {/* Completed path overlay */}
            {completedCount > 0 && (
              <path
                d={(() => {
                  let d = ""
                  for (
                    let i = 0;
                    i < Math.min(completedCount, NODE_POSITIONS.length - 1);
                    i++
                  ) {
                    const a = NODE_POSITIONS[i]
                    const b = NODE_POSITIONS[i + 1]
                    if (i === 0) d += `M ${a.x} ${a.y} `
                    const cx = (a.x + b.x) / 2
                    const cy = (a.y + b.y) / 2 - 2
                    d += `Q ${cx} ${cy} ${b.x} ${b.y} `
                  }
                  return d
                })()}
                fill="none"
                stroke="rgba(61,220,132,0.5)"
                strokeWidth="0.5"
              />
            )}
          </svg>

          {/* Decorative botanical elements */}
          {[
            { emoji: "🌿", x: "3%", y: "15%", size: 28, opacity: 0.25 },
            { emoji: "🍃", x: "88%", y: "25%", size: 22, opacity: 0.2 },
            { emoji: "🌺", x: "5%", y: "55%", size: 20, opacity: 0.2 },
            { emoji: "🌱", x: "90%", y: "65%", size: 24, opacity: 0.25 },
            { emoji: "🍀", x: "45%", y: "6%", size: 18, opacity: 0.18 },
          ].map((d, i) => (
            <div
              key={i}
              style={{
                position: "absolute",
                left: d.x,
                top: d.y,
                fontSize: `${d.size}px`,
                opacity: d.opacity,
                animation: `float ${6 + i}s ease-in-out infinite`,
                animationDelay: `${i * 0.8}s`,
                pointerEvents: "none",
              }}
            >
              {d.emoji}
            </div>
          ))}

          {/* Level nodes */}
          {levels.map((level, i) => {
            const pos = NODE_POSITIONS[i]
            if (!pos) return null
            const plant = plants.find((item) => item.id === level.id)
            const isCurrent = level.id === currentLevel && level.unlocked
            const isMilestone = level.id in MILESTONES

            return (
              <div
                key={level.id}
                style={{
                  position: "absolute",
                  left: `${pos.x}%`,
                  top: `${pos.y}%`,
                  transform: "translate(-50%, -50%)",
                  zIndex: isCurrent ? 10 : 1,
                }}
              >
                {/* Milestone label */}
                {isMilestone && (
                  <div
                    style={{
                      position: "absolute",
                      top: "-28px",
                      left: "50%",
                      transform: "translateX(-50%)",
                      whiteSpace: "nowrap",
                      padding: "2px 8px",
                      background: "rgba(200,162,37,0.15)",
                      border: "1px solid rgba(200,162,37,0.3)",
                      borderRadius: "999px",
                      fontSize: "0.55rem",
                      color: "var(--gold2)",
                      fontFamily: "Manrope, sans-serif",
                      fontWeight: 700,
                      letterSpacing: "0.08em",
                    }}
                  >
                    {MILESTONES[level.id]}
                  </div>
                )}

                {/* Node */}
                <div
                  onClick={() =>
                    level.unlocked ? onEnterLevel(level.id) : null
                  }
                  title={
                    level.unlocked
                      ? `${plant?.name || `Level ${level.id}`}`
                      : `Locked — complete level ${level.id - 1} first`
                  }
                  style={{
                    width: isMilestone ? "52px" : "42px",
                    height: isMilestone ? "52px" : "42px",
                    borderRadius: "50%",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    flexDirection: "column",
                    cursor: level.unlocked ? "pointer" : "not-allowed",
                    transition: "all 0.3s ease",
                    position: "relative",
                    ...(level.completed
                      ? {
                          background:
                            "linear-gradient(135deg, rgba(200,162,37,0.3) 0%, rgba(200,162,37,0.1) 100%)",
                          border: `2px solid rgba(200,162,37,0.6)`,
                          boxShadow: isCurrent ? "var(--gold-glow)" : "none",
                        }
                      : level.unlocked
                        ? {
                            background:
                              "linear-gradient(135deg, rgba(45,122,71,0.5) 0%, rgba(18,50,30,0.8) 100%)",
                            border: `2px solid var(--border2)`,
                            boxShadow: isCurrent ? "var(--glow2)" : "none",
                            animation: isCurrent
                              ? "pulse-ring 2s ease-in-out infinite"
                              : undefined,
                          }
                        : {
                            background: "var(--bg3)",
                            border: "1px solid var(--border)",
                            opacity: 0.45,
                            filter: "grayscale(0.7)",
                          }),
                  }}
                  onMouseEnter={(e) => {
                    if (level.unlocked) {
                      ;(e.currentTarget as HTMLDivElement).style.transform =
                        "scale(1.2)"
                    }
                  }}
                  onMouseLeave={(e) => {
                    ;(e.currentTarget as HTMLDivElement).style.transform =
                      "scale(1)"
                  }}
                >
                  <span
                    style={{
                      fontSize: isMilestone ? "18px" : "14px",
                      lineHeight: 1,
                    }}
                  >
                    {plant?.icon || "🌿"}
                  </span>
                  <span
                    style={{
                      fontFamily: "Manrope, sans-serif",
                      fontWeight: 700,
                      fontSize: "8px",
                      color: level.completed
                        ? "var(--gold2)"
                        : level.unlocked
                          ? "var(--green)"
                          : "var(--text3)",
                      marginTop: "1px",
                    }}
                  >
                    {level.id}
                  </span>

                  {/* Lock icon */}
                  {!level.unlocked && (
                    <div
                      style={{
                        position: "absolute",
                        top: "-2px",
                        right: "-2px",
                        fontSize: "10px",
                      }}
                    >
                      🔒
                    </div>
                  )}

                  {/* Current player marker */}
                  {isCurrent && (
                    <div
                      style={{
                        position: "absolute",
                        top: "-14px",
                        fontSize: "12px",
                        animation: "avatar-bob 1.5s ease-in-out infinite",
                      }}
                    >
                      👤
                    </div>
                  )}
                </div>

                {/* Stars below */}
                {level.completed && (
                  <div style={{ marginTop: "4px" }}>
                    <Stars count={level.stars} />
                  </div>
                )}

                {/* Tooltip on hover */}
                <div
                  style={{
                    position: "absolute",
                    bottom: "calc(100% + 12px)",
                    left: "50%",
                    transform: "translateX(-50%)",
                    padding: "8px 12px",
                    background: "var(--card)",
                    backdropFilter: "blur(16px)",
                    border: "1px solid var(--border2)",
                    borderRadius: "10px",
                    whiteSpace: "nowrap",
                    opacity: 0,
                    pointerEvents: "none",
                    transition: "opacity 0.2s",
                    zIndex: 100,
                    fontSize: "0.75rem",
                    color: "var(--text)",
                    boxShadow: "var(--shadow)",
                  }}
                  className="node-tooltip"
                >
                  <div style={{ fontWeight: 700, marginBottom: "2px" }}>
                    {plant?.name || `Level ${level.id}`}
                  </div>
                  <div
                    style={{
                      color: "var(--text2)",
                      fontSize: "0.68rem",
                      fontStyle: "italic",
                    }}
                  >
                    {plant?.scientificName}
                  </div>
                  {level.completed && (
                    <div
                      style={{
                        color: "var(--gold2)",
                        marginTop: "3px",
                        fontSize: "0.7rem",
                      }}
                    >
                      Best: {level.bestScore}/30 pts
                    </div>
                  )}
                </div>
              </div>
            )
          })}
        </div>
      </div>

      {/* Tooltip show on hover via CSS */}
      <style>{`
        div:hover > .node-tooltip { opacity: 1 !important; }
      `}</style>
    </div>
  )
}
