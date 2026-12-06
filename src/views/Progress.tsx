import type { GameState } from "../App"
import type { Achievement, PlantSummary } from "../types/api"

interface Props {
  gameState: GameState
  plants: PlantSummary[]
  achievements: Achievement[]
}

const RANKS = [
  {
    name: "Seedling",
    icon: "🌱",
    desc: "Just beginning your botanical journey",
  },
  {
    name: "Herbalist",
    icon: "🌿",
    desc: "Learning the ways of medicinal plants",
  },
  { name: "Botanist", icon: "🍃", desc: "Growing expertise in plant science" },
  {
    name: "Naturalist",
    icon: "🌺",
    desc: "Deep harmony with the natural world",
  },
  {
    name: "Sage",
    icon: "🌳",
    desc: "Ancient wisdom flows through your knowledge",
  },
  {
    name: "Grand Botanist",
    icon: "🪷",
    desc: "Supreme mastery of AYUSH plant medicine",
  },
]

const ACHIEVEMENT_ICONS: Record<string, string> = {
  first_plant: "🌱",
  five_plants: "🌿",
  ten_plants: "🍃",
  twenty_five: "🌺",
  perfect_quiz: "⭐",
  ten_stars: "🏅",
  fifty_stars: "🏆",
  garden_explorer: "🌿",
  all_garden: "🗺",
  all_complete: "🪷",
}

function ProgressRing({
  pct,
  size = 80,
  stroke = 6,
  color = "var(--green)",
}: {
  pct: number
  size?: number
  stroke?: number
  color?: string
}) {
  const r = (size - stroke) / 2
  const circ = 2 * Math.PI * r
  const offset = circ * (1 - pct / 100)

  return (
    <svg width={size} height={size} style={{ transform: "rotate(-90deg)" }}>
      <circle
        cx={size / 2}
        cy={size / 2}
        r={r}
        fill="none"
        stroke="var(--bg3)"
        strokeWidth={stroke}
      />
      <circle
        cx={size / 2}
        cy={size / 2}
        r={r}
        fill="none"
        stroke={color}
        strokeWidth={stroke}
        strokeDasharray={circ}
        strokeDashoffset={offset}
        strokeLinecap="round"
        style={{
          transition: "stroke-dashoffset 1.5s cubic-bezier(0.4,0,0.2,1)",
        }}
      />
    </svg>
  )
}

export default function Progress({ gameState, plants, achievements }: Props) {
  const completedLevels = gameState.levels.filter((l) => l.completed)
  const currentRank = RANKS.find((rank) => rank.name === gameState.rank) ?? {
    name: gameState.rank,
    icon: "🌿",
    desc: "Your botanical journey continues",
  }
  const completionPct = gameState.completionPct

  return (
    <div
      style={{
        minHeight: "calc(100vh - 72px)",
        background: "var(--bg)",
        padding: "48px 40px",
      }}
    >
      <div style={{ maxWidth: "1300px", margin: "0 auto" }}>
        {/* Header */}
        <div style={{ marginBottom: "48px" }}>
          <div
            style={{
              display: "inline-block",
              padding: "4px 12px",
              background: "var(--glass)",
              border: "1px solid var(--border)",
              borderRadius: "6px",
              fontSize: "0.72rem",
              color: "var(--text3)",
              letterSpacing: "0.12em",
              fontFamily: "Manrope, sans-serif",
              fontWeight: 600,
              marginBottom: "12px",
            }}
          >
            PLAYER PROGRESS
          </div>
          <h1
            style={{
              fontFamily: "Manrope, sans-serif",
              fontWeight: 900,
              fontSize: "2.5rem",
              margin: 0,
              letterSpacing: "-0.03em",
            }}
          >
            Your Botanical Journey
          </h1>
        </div>

        {/* Top stats grid */}
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(5, 1fr)",
            gap: "16px",
            marginBottom: "40px",
          }}
        >
          {[
            {
              label: "Levels Complete",
              value: completedLevels.length,
              suffix: "/50",
              color: "var(--green)",
              icon: "⬡",
            },
            {
              label: "Total Stars",
              value: gameState.totalStars,
              suffix: "/150",
              color: "var(--gold2)",
              icon: "⭐",
            },
            {
              label: "Plants Discovered",
              value: gameState.plantsDiscovered,
              suffix: "",
              color: "var(--green)",
              icon: "🌿",
            },
            {
              label: "Garden Discoveries",
              value: gameState.gardenDiscoveries,
              suffix: "/15",
              color: "#80d0d0",
              icon: "🌺",
            },
            {
              label: "Completion",
              value: completionPct,
              suffix: "%",
              color: "var(--green)",
              icon: "◈",
            },
          ].map((s) => (
            <div
              key={s.label}
              style={{
                padding: "24px",
                background: "var(--card)",
                border: "1px solid var(--border)",
                borderRadius: "18px",
                textAlign: "center",
              }}
            >
              <div style={{ fontSize: "24px", marginBottom: "10px" }}>
                {s.icon}
              </div>
              <div
                style={{
                  fontFamily: "Manrope, sans-serif",
                  fontWeight: 900,
                  fontSize: "2.2rem",
                  color: s.color,
                }}
              >
                {s.value}
                <span
                  style={{
                    fontSize: "1rem",
                    color: "var(--text3)",
                    fontWeight: 400,
                  }}
                >
                  {s.suffix}
                </span>
              </div>
              <div
                style={{
                  fontSize: "0.75rem",
                  color: "var(--text3)",
                  marginTop: "4px",
                }}
              >
                {s.label}
              </div>
            </div>
          ))}
        </div>

        <div
          style={{
            display: "grid",
            gridTemplateColumns: "1fr 1.8fr",
            gap: "24px",
            marginBottom: "40px",
          }}
        >
          {/* Rank card */}
          <div
            style={{
              padding: "32px",
              background:
                "linear-gradient(135deg, rgba(200,162,37,0.1) 0%, var(--card) 100%)",
              border: "1px solid rgba(200,162,37,0.25)",
              borderRadius: "20px",
            }}
          >
            <div
              style={{
                fontSize: "0.72rem",
                color: "var(--text3)",
                letterSpacing: "0.1em",
                marginBottom: "20px",
              }}
            >
              CURRENT RANK
            </div>
            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: "16px",
                marginBottom: "24px",
              }}
            >
              <div style={{ fontSize: "48px" }}>{currentRank.icon}</div>
              <div>
                <div
                  style={{
                    fontFamily: "Manrope, sans-serif",
                    fontWeight: 900,
                    fontSize: "1.6rem",
                    color: "var(--gold2)",
                  }}
                >
                  {currentRank.name}
                </div>
                <div style={{ color: "var(--text3)", fontSize: "0.85rem" }}>
                  {currentRank.desc}
                </div>
              </div>
            </div>

            {/* Rank ladder */}
            <div
              style={{
                marginTop: "24px",
                display: "flex",
                flexDirection: "column",
                gap: "6px",
              }}
            >
              {RANKS.map((r) => {
                const isCurrent = r.name === currentRank.name
                return (
                  <div
                    key={r.name}
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: "8px",
                      padding: "6px 10px",
                      borderRadius: "8px",
                      background: isCurrent
                        ? "rgba(200,162,37,0.1)"
                        : "transparent",
                      border: `1px solid ${
                        isCurrent ? "rgba(200,162,37,0.3)" : "transparent"
                      }`,
                    }}
                  >
                    <span
                      style={{
                        fontSize: "14px",
                        opacity: isCurrent ? 1 : 0.45,
                      }}
                    >
                      {r.icon}
                    </span>
                    <span
                      style={{
                        fontFamily: "Manrope, sans-serif",
                        fontWeight: isCurrent ? 700 : 400,
                        fontSize: "0.8rem",
                        color: isCurrent ? "var(--gold2)" : "var(--text3)",
                      }}
                    >
                      {r.name}
                    </span>
                    {isCurrent && (
                      <span style={{ marginLeft: "auto", fontSize: "12px" }}>
                        ✓
                      </span>
                    )}
                  </div>
                )
              })}
            </div>
          </div>

          {/* Achievements */}
          <div>
            <div
              style={{
                fontFamily: "Manrope, sans-serif",
                fontWeight: 700,
                fontSize: "1rem",
                color: "var(--text2)",
                marginBottom: "16px",
                letterSpacing: "0.05em",
              }}
            >
              ACHIEVEMENTS
            </div>
            {achievements.length === 0 ? (
              <p
                style={{
                  color: "var(--text3)",
                  padding: "16px",
                  background: "var(--glass)",
                  borderRadius: "12px",
                }}
              >
                No achievements are available yet.
              </p>
            ) : (
              <div
                style={{
                  display: "grid",
                  gridTemplateColumns: "1fr 1fr",
                  gap: "12px",
                }}
              >
                {achievements.map((ach) => {
                  const unlocked = ach.unlocked
                  return (
                    <div
                      key={ach.id}
                      style={{
                        padding: "16px 18px",
                        background: unlocked
                          ? "linear-gradient(135deg, rgba(200,162,37,0.08) 0%, var(--card) 100%)"
                          : "var(--glass)",
                        border: `1px solid ${
                          unlocked ? "rgba(200,162,37,0.3)" : "var(--border)"
                        }`,
                        borderRadius: "14px",
                        display: "flex",
                        alignItems: "flex-start",
                        gap: "12px",
                        transition: "all 0.2s ease",
                        opacity: unlocked ? 1 : 0.55,
                      }}
                    >
                      <div
                        style={{
                          width: "36px",
                          height: "36px",
                          borderRadius: "10px",
                          flexShrink: 0,
                          background: unlocked
                            ? "rgba(200,162,37,0.15)"
                            : "var(--bg3)",
                          border: `1px solid ${
                            unlocked ? "rgba(200,162,37,0.3)" : "var(--border)"
                          }`,
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "center",
                          fontSize: "18px",
                          filter: unlocked ? "none" : "grayscale(1)",
                        }}
                      >
                        {ACHIEVEMENT_ICONS[ach.id] ?? "🏅"}
                      </div>
                      <div>
                        <div
                          style={{
                            fontFamily: "Manrope, sans-serif",
                            fontWeight: 700,
                            fontSize: "0.88rem",
                            color: unlocked ? "var(--text)" : "var(--text3)",
                            marginBottom: "3px",
                          }}
                        >
                          {ach.title}
                        </div>
                        <div
                          style={{
                            fontSize: "0.75rem",
                            color: "var(--text3)",
                            lineHeight: 1.4,
                          }}
                        >
                          {ach.description}
                        </div>
                      </div>
                      {unlocked && (
                        <div style={{ marginLeft: "auto", fontSize: "16px" }}>
                          ✓
                        </div>
                      )}
                    </div>
                  )
                })}
              </div>
            )}
          </div>
        </div>

        {/* Completed plants gallery */}
        {completedLevels.length > 0 ? (
          <div>
            <div
              style={{
                fontFamily: "Manrope, sans-serif",
                fontWeight: 700,
                fontSize: "1rem",
                color: "var(--text2)",
                marginBottom: "16px",
                letterSpacing: "0.05em",
              }}
            >
              MASTERED PLANTS
            </div>
            <div
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(auto-fill, minmax(160px, 1fr))",
                gap: "12px",
              }}
            >
              {completedLevels.map((level) => {
                const plant = plants.find((item) => item.id === level.id)
                if (!plant) return null
                return (
                  <div
                    key={level.id}
                    style={{
                      padding: "16px",
                      background: plant.cardGradient,
                      border: "1px solid var(--border2)",
                      borderRadius: "14px",
                      textAlign: "center",
                    }}
                  >
                    <div style={{ fontSize: "28px", marginBottom: "6px" }}>
                      {plant.icon}
                    </div>
                    <div
                      style={{
                        fontFamily: "Manrope, sans-serif",
                        fontWeight: 700,
                        fontSize: "0.82rem",
                        color: "var(--text)",
                        marginBottom: "4px",
                      }}
                    >
                      {plant.name}
                    </div>
                    <div
                      style={{
                        display: "flex",
                        gap: "2px",
                        justifyContent: "center",
                      }}
                    >
                      {[1, 2, 3].map((s) => (
                        <span
                          key={s}
                          style={{
                            fontSize: "10px",
                            opacity: s <= level.stars ? 1 : 0.2,
                            filter:
                              s <= level.stars
                                ? "drop-shadow(0 0 4px rgba(200,162,37,0.7))"
                                : "none",
                          }}
                        >
                          ⭐
                        </span>
                      ))}
                    </div>
                    <div
                      style={{
                        fontSize: "0.68rem",
                        color: "var(--text3)",
                        marginTop: "4px",
                      }}
                    >
                      Best: {level.bestScore}/30
                    </div>
                  </div>
                )
              })}
            </div>
          </div>
        ) : (
          <div
            style={{
              padding: "24px",
              textAlign: "center",
              color: "var(--text3)",
              background: "var(--glass)",
              border: "1px solid var(--border)",
              borderRadius: "16px",
            }}
          >
            Complete a level to grow your plant gallery.
          </div>
        )}

        {/* Overall progress ring */}
        <div
          style={{
            marginTop: "40px",
            padding: "32px",
            background: "var(--card)",
            border: "1px solid var(--border)",
            borderRadius: "20px",
            display: "flex",
            alignItems: "center",
            gap: "32px",
          }}
        >
          <div style={{ position: "relative", flexShrink: 0 }}>
            <ProgressRing pct={completionPct} size={100} stroke={8} />
            <div
              style={{
                position: "absolute",
                top: "50%",
                left: "50%",
                transform: "translate(-50%, -50%)",
                textAlign: "center",
              }}
            >
              <div
                style={{
                  fontFamily: "Manrope, sans-serif",
                  fontWeight: 800,
                  fontSize: "1.2rem",
                  color: "var(--green)",
                }}
              >
                {completionPct}%
              </div>
            </div>
          </div>
          <div>
            <div
              style={{
                fontFamily: "Manrope, sans-serif",
                fontWeight: 700,
                fontSize: "1.1rem",
                marginBottom: "6px",
              }}
            >
              Overall Journey Progress
            </div>
            <div
              style={{
                color: "var(--text2)",
                fontSize: "0.9rem",
                marginBottom: "12px",
              }}
            >
              {completedLevels.length} of 50 plants mastered ·{" "}
              {gameState.totalStars} of 150 stars earned
            </div>
            <div
              className="progress-track"
              style={{ height: "8px", maxWidth: "400px" }}
            >
              <div
                className="progress-fill"
                style={{ width: `${completionPct}%`, height: "8px" }}
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
