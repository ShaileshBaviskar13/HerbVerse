import { useState, useEffect } from "react"
import { getPlant, startAttempt, submitAttempt } from "../api/endpoints"
import { getErrorMessage } from "../api/client"
import type { Plant, QuizAttempt, QuizResult } from "../types/api"

interface Props {
  levelId: number
  onComplete: () => void
  onBack: () => void
}

type Step = "discovery" | "anatomy" | "quiz" | "evaluation" | "stars"

function StarReveal({
  stars,
  score,
  maxScore,
  percentage,
  nextLevelUnlocked,
  onBack,
}: {
  stars: number
  score: number
  maxScore: number
  percentage: number
  nextLevelUnlocked: boolean
  onBack: () => void
}) {
  const [revealed, setRevealed] = useState(0)

  useEffect(() => {
    const timers: ReturnType<typeof setTimeout>[] = []
    for (let i = 1; i <= stars; i++) {
      timers.push(setTimeout(() => setRevealed(i), i * 600))
    }
    return () => timers.forEach(clearTimeout)
  }, [stars])

  return (
    <div
      style={{
        minHeight: "calc(100vh - 72px)",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        background:
          "radial-gradient(ellipse 60% 60% at 50% 50%, rgba(200,162,37,0.1) 0%, var(--bg) 70%)",
        flexDirection: "column",
        gap: "32px",
        padding: "40px",
      }}
    >
      <div style={{ textAlign: "center" }}>
        <div
          style={{
            fontFamily: "Manrope, sans-serif",
            fontWeight: 900,
            fontSize: "1.1rem",
            letterSpacing: "0.15em",
            color: "var(--text3)",
            marginBottom: "16px",
          }}
        >
          {stars === 0
            ? "KEEP PRACTICING"
            : stars === 1
              ? "GOOD START"
              : stars === 2
                ? "WELL DONE"
                : "MASTERY ACHIEVED"}
        </div>

        <div
          style={{
            display: "flex",
            gap: "16px",
            justifyContent: "center",
            margin: "24px 0",
          }}
        >
          {[1, 2, 3].map((s) => (
            <div
              key={s}
              style={{
                fontSize: "64px",
                opacity: s <= revealed ? 1 : 0.15,
                transform: s <= revealed ? "scale(1)" : "scale(0.6)",
                transition: "all 0.5s cubic-bezier(0.34, 1.56, 0.64, 1)",
                filter:
                  s <= revealed
                    ? "drop-shadow(0 0 20px rgba(200,162,37,0.7))"
                    : "none",
              }}
            >
              ⭐
            </div>
          ))}
        </div>

        <div
          style={{
            fontFamily: "Manrope, sans-serif",
            fontWeight: 800,
            fontSize: "4rem",
            color: "var(--gold2)",
            marginBottom: "8px",
          }}
        >
          {score} / {maxScore}
        </div>
        <div
          style={{
            color: "var(--text2)",
            fontSize: "1.1rem",
            marginBottom: "8px",
          }}
        >
          {percentage}% correct
        </div>

        {nextLevelUnlocked && (
          <div
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: "8px",
              padding: "8px 20px",
              background: "rgba(61,220,132,0.12)",
              border: "1px solid var(--border2)",
              borderRadius: "999px",
              color: "var(--green)",
              fontFamily: "Manrope, sans-serif",
              fontWeight: 700,
              fontSize: "0.9rem",
              marginTop: "8px",
            }}
          >
            ✓ Next level unlocked!
          </div>
        )}
      </div>

      <button
        onClick={onBack}
        className="btn-primary"
        style={{ padding: "14px 36px", borderRadius: "14px", fontSize: "1rem" }}
      >
        Back to Level Map
      </button>
    </div>
  )
}

export default function LevelDetail({ levelId, onComplete, onBack }: Props) {
  const [plant, setPlant] = useState<Plant | null>(null)
  const [step, setStep] = useState<Step>("discovery")
  const [activeAnatomy, setActiveAnatomy] = useState(0)
  const [currentQ, setCurrentQ] = useState(0)
  const [selectedAnswers, setSelectedAnswers] =
    useState<Record<string, string | null>>({})
  const [attempt, setAttempt] = useState<QuizAttempt | null>(null)
  const [result, setResult] = useState<QuizResult | null>(null)
  const [plantLoading, setPlantLoading] = useState(true)
  const [plantError, setPlantError] = useState("")
  const [quizLoading, setQuizLoading] = useState(false)
  const [quizError, setQuizError] = useState("")

  useEffect(() => {
    let active = true
    setPlantLoading(true)
    setPlantError("")
    setPlant(null)
    setStep("discovery")
    setCurrentQ(0)
    setSelectedAnswers({})
    setAttempt(null)
    setResult(null)
    setActiveAnatomy(0)
    void getPlant(levelId)
      .then((value) => {
        if (active) setPlant(value)
      })
      .catch((error) => {
        if (active) setPlantError(getErrorMessage(error))
      })
      .finally(() => {
        if (active) setPlantLoading(false)
      })
    return () => {
      active = false
    }
  }, [levelId])

  const beginQuiz = async () => {
    setQuizLoading(true)
    setQuizError("")
    try {
      const nextAttempt = await startAttempt(levelId)
      setAttempt(nextAttempt)
      setSelectedAnswers({})
      setCurrentQ(0)
      setResult(null)
      setStep("quiz")
    } catch (error) {
      setQuizError(getErrorMessage(error))
    } finally {
      setQuizLoading(false)
    }
  }

  if (plantLoading) {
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
        Loading plant information…
      </div>
    )
  }

  if (plantError || !plant) {
    return (
      <div
        style={{
          minHeight: "70vh",
          display: "grid",
          placeItems: "center",
          color: "var(--text)",
        }}
      >
        <div style={{ textAlign: "center", padding: "24px" }}>
          <p role="alert" style={{ color: "var(--text2)" }}>
            {plantError || "Plant information is unavailable."}
          </p>
          <button
            onClick={() => {
              setPlantLoading(true)
              setPlantError("")
              void getPlant(levelId)
                .then(setPlant)
                .catch((error) => setPlantError(getErrorMessage(error)))
                .finally(() => setPlantLoading(false))
            }}
            className="btn-primary"
            style={{
              padding: "11px 20px",
              borderRadius: "10px",
              marginRight: "8px",
            }}
          >
            Retry
          </button>
          <button
            onClick={onBack}
            className="btn-ghost"
            style={{ padding: "11px 20px", borderRadius: "10px" }}
          >
            Back
          </button>
        </div>
      </div>
    )
  }
  const quiz = attempt?.questions ?? []

  const handleAnswerSelect = (optionId: string) => {
    const questionId = quiz[currentQ]?.id
    if (questionId)
      setSelectedAnswers((previous) => ({
        ...previous,
        [questionId]: optionId,
      }))
  }

  const handleSubmitQuiz = async () => {
    if (!attempt) return
    setQuizLoading(true)
    setQuizError("")
    try {
      const submittedResult = await submitAttempt(
        attempt.attemptId,
        attempt.questions.map((question) => ({
          questionId: question.id,
          optionId: selectedAnswers[question.id] ?? null,
        })),
      )
      setResult(submittedResult)
      setStep("evaluation")
      onComplete()
    } catch (error) {
      setQuizError(getErrorMessage(error))
    } finally {
      setQuizLoading(false)
    }
  }

  const handleEvaluationDone = () => setStep("stars")

  // ── Step: Discovery ──
  if (step === "discovery") {
    return (
      <div
        style={{
          minHeight: "calc(100vh - 72px)",
          background: "var(--bg)",
          display: "flex",
          flexDirection: "column",
        }}
      >
        {/* Step indicator */}
        <StepBar current={0} onBack={onBack} plantName={plant.name} />

        <div
          style={{
            flex: 1,
            maxWidth: "1300px",
            margin: "0 auto",
            width: "100%",
            padding: "48px 40px",
            display: "grid",
            gridTemplateColumns: "1fr 1fr",
            gap: "60px",
            alignItems: "center",
          }}
        >
          {/* Left: Plant image */}
          <div style={{ position: "relative" }}>
            <div
              style={{
                position: "absolute",
                inset: "-20px",
                background: `radial-gradient(circle, ${plant.accentColor}18 0%, transparent 70%)`,
                borderRadius: "50%",
              }}
            />
            <div
              style={{
                width: "100%",
                aspectRatio: "1",
                background: plant.cardGradient,
                borderRadius: "28px",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                fontSize: "120px",
                border: "1px solid var(--border2)",
                boxShadow: `0 0 80px ${plant.accentColor}30`,
                position: "relative",
                overflow: "hidden",
              }}
            >
              <div
                style={{
                  position: "absolute",
                  inset: 0,
                  background: `radial-gradient(ellipse 60% 60% at 50% 30%, ${plant.accentColor}15 0%, transparent 100%)`,
                }}
              />
              <div
                style={{
                  fontSize: "140px",
                  animation: "float-slow 6s ease-in-out infinite",
                  position: "relative",
                  zIndex: 1,
                  filter: `drop-shadow(0 0 30px ${plant.accentColor}60)`,
                }}
              >
                {plant.icon}
              </div>
            </div>

            {/* Category badge */}
            <div
              style={{
                position: "absolute",
                bottom: "16px",
                left: "50%",
                transform: "translateX(-50%)",
                padding: "8px 20px",
                background: "var(--card)",
                backdropFilter: "blur(16px)",
                border: "1px solid var(--border2)",
                borderRadius: "999px",
                fontSize: "0.8rem",
                color: "var(--text)",
                fontFamily: "Manrope, sans-serif",
                fontWeight: 600,
                whiteSpace: "nowrap",
                boxShadow: "var(--shadow)",
              }}
            >
              {plant.category}
            </div>
          </div>

          {/* Right: Info */}
          <div>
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
                marginBottom: "16px",
              }}
            >
              LEVEL {levelId} · PLANT DISCOVERY
            </div>

            <h1
              style={{
                fontFamily: "Manrope, sans-serif",
                fontWeight: 900,
                fontSize: "3.5rem",
                letterSpacing: "-0.03em",
                margin: "0 0 8px",
                background: `linear-gradient(135deg, ${plant.accentColor} 0%, var(--text) 70%)`,
                WebkitBackgroundClip: "text",
                WebkitTextFillColor: "transparent",
                backgroundClip: "text",
              }}
            >
              {plant.name}
            </h1>

            <p
              style={{
                fontStyle: "italic",
                color: "var(--text3)",
                fontSize: "1.1rem",
                marginBottom: "24px",
              }}
            >
              {plant.scientificName}
            </p>

            <div
              style={{
                display: "grid",
                gridTemplateColumns: "1fr 1fr",
                gap: "12px",
                marginBottom: "28px",
              }}
            >
              {[
                { label: "Family", value: plant.family },
                { label: "Category", value: plant.category },
                { label: "Habitat", value: plant.habitat },
              ].map((f) => (
                <div
                  key={f.label}
                  style={{
                    padding: "14px 16px",
                    background: "var(--glass)",
                    border: "1px solid var(--border)",
                    borderRadius: "12px",
                  }}
                >
                  <div
                    style={{
                      fontSize: "0.68rem",
                      color: "var(--text3)",
                      letterSpacing: "0.1em",
                      marginBottom: "4px",
                    }}
                  >
                    {f.label.toUpperCase()}
                  </div>
                  <div
                    style={{
                      fontSize: "0.88rem",
                      color: "var(--text)",
                      fontWeight: 500,
                    }}
                  >
                    {f.value}
                  </div>
                </div>
              ))}
            </div>

            <p
              style={{
                color: "var(--text2)",
                lineHeight: 1.8,
                fontSize: "1rem",
                marginBottom: "36px",
                borderLeft: `3px solid ${plant.accentColor}`,
                paddingLeft: "16px",
              }}
            >
              {plant.description}
            </p>

            <button
              onClick={() => setStep("anatomy")}
              className="btn-primary"
              style={{
                padding: "16px 36px",
                borderRadius: "14px",
                fontSize: "1rem",
              }}
            >
              Continue to Uses & Anatomy →
            </button>
          </div>
        </div>
      </div>
    )
  }

  // ── Step: Anatomy ──
  if (step === "anatomy") {
    return (
      <div style={{ minHeight: "calc(100vh - 72px)", background: "var(--bg)" }}>
        <StepBar
          current={1}
          onBack={() => setStep("discovery")}
          plantName={plant.name}
        />

        <div
          style={{
            maxWidth: "1300px",
            margin: "0 auto",
            padding: "48px 40px",
          }}
        >
          <div style={{ marginBottom: "8px" }}>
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
              }}
            >
              STEP 2 · USES & ANATOMY
            </div>
          </div>
          <h2
            style={{
              fontFamily: "Manrope, sans-serif",
              fontWeight: 800,
              fontSize: "2rem",
              margin: "12px 0 40px",
              letterSpacing: "-0.02em",
            }}
          >
            {plant.name} — Medicinal Uses & Plant Anatomy
          </h2>

          <div
            style={{
              display: "grid",
              gridTemplateColumns: "1fr 1fr",
              gap: "40px",
            }}
          >
            {/* Left: Uses */}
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
                TRADITIONAL USES
              </div>
              <div
                style={{
                  display: "flex",
                  flexDirection: "column",
                  gap: "10px",
                  marginBottom: "40px",
                }}
              >
                {plant.uses.map((use, i) => (
                  <div
                    key={i}
                    style={{
                      display: "flex",
                      alignItems: "flex-start",
                      gap: "12px",
                      padding: "14px 18px",
                      background: "var(--glass)",
                      border: "1px solid var(--border)",
                      borderRadius: "12px",
                      transition: "all 0.2s ease",
                    }}
                    onMouseEnter={(e) =>
                      ((e.currentTarget as HTMLDivElement).style.borderColor =
                        "var(--border2)")
                    }
                    onMouseLeave={(e) =>
                      ((e.currentTarget as HTMLDivElement).style.borderColor =
                        "var(--border)")
                    }
                  >
                    <div
                      style={{
                        width: "24px",
                        height: "24px",
                        borderRadius: "50%",
                        background: `${plant.accentColor}20`,
                        border: `1px solid ${plant.accentColor}40`,
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        fontSize: "11px",
                        fontWeight: 800,
                        color: plant.accentColor,
                        fontFamily: "Manrope, sans-serif",
                        flexShrink: 0,
                        marginTop: "1px",
                      }}
                    >
                      {i + 1}
                    </div>
                    <span
                      style={{
                        color: "var(--text)",
                        fontSize: "0.9rem",
                        lineHeight: 1.5,
                      }}
                    >
                      {use}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            {/* Right: Anatomy */}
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
                PLANT ANATOMY
              </div>

              {/* Anatomy tabs */}
              <div
                style={{
                  display: "flex",
                  gap: "8px",
                  flexWrap: "wrap",
                  marginBottom: "20px",
                }}
              >
                {plant.anatomy.map((a, i) => (
                  <button
                    key={i}
                    onClick={() => setActiveAnatomy(i)}
                    style={{
                      padding: "8px 16px",
                      borderRadius: "999px",
                      border: `1px solid ${
                        activeAnatomy === i ? a.color : "var(--border)"
                      }`,
                      background:
                        activeAnatomy === i ? `${a.color}20` : "var(--glass)",
                      color: activeAnatomy === i ? a.color : "var(--text2)",
                      cursor: "pointer",
                      fontFamily: "Manrope, sans-serif",
                      fontWeight: 600,
                      fontSize: "0.8rem",
                      transition: "all 0.2s ease",
                      display: "flex",
                      alignItems: "center",
                      gap: "6px",
                    }}
                  >
                    <span>{a.emoji}</span> {a.part}
                  </button>
                ))}
              </div>

              {/* Active anatomy panel */}
              {plant.anatomy[activeAnatomy] && (
                <div
                  style={{
                    padding: "28px",
                    background: `linear-gradient(135deg, ${plant.anatomy[activeAnatomy].color}12 0%, var(--card) 100%)`,
                    border: `1px solid ${plant.anatomy[activeAnatomy].color}30`,
                    borderRadius: "20px",
                    transition: "all 0.3s ease",
                    animation: "fade-in 0.3s ease",
                  }}
                >
                  <div
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: "12px",
                      marginBottom: "16px",
                    }}
                  >
                    <div
                      style={{
                        width: "48px",
                        height: "48px",
                        borderRadius: "14px",
                        background: `${plant.anatomy[activeAnatomy].color}25`,
                        border: `1px solid ${plant.anatomy[activeAnatomy].color}40`,
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        fontSize: "24px",
                      }}
                    >
                      {plant.anatomy[activeAnatomy].emoji}
                    </div>
                    <div>
                      <div
                        style={{
                          fontFamily: "Manrope, sans-serif",
                          fontWeight: 800,
                          fontSize: "1.2rem",
                          color: plant.anatomy[activeAnatomy].color,
                        }}
                      >
                        {plant.anatomy[activeAnatomy].part}
                      </div>
                      <div
                        style={{ fontSize: "0.75rem", color: "var(--text3)" }}
                      >
                        Medicinal Part
                      </div>
                    </div>
                  </div>
                  <p
                    style={{
                      color: "var(--text)",
                      lineHeight: 1.7,
                      fontSize: "0.95rem",
                      margin: 0,
                    }}
                  >
                    {plant.anatomy[activeAnatomy].description}
                  </p>
                </div>
              )}
            </div>
          </div>

          <div
            style={{
              display: "flex",
              justifyContent: "flex-end",
              marginTop: "48px",
            }}
          >
            <button
              onClick={() => void beginQuiz()}
              disabled={quizLoading}
              className="btn-primary"
              style={{
                padding: "16px 36px",
                borderRadius: "14px",
                fontSize: "1rem",
              }}
            >
              {quizLoading ? "Preparing quiz…" : "Start Knowledge Challenge →"}
            </button>
            {quizError && (
              <p role="alert" style={{ color: "#dc6060", textAlign: "right" }}>
                {quizError}
              </p>
            )}
          </div>
        </div>
      </div>
    )
  }

  // ── Step: Quiz ──
  if (step === "quiz") {
    if (!attempt || quiz.length === 0) {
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
          <div style={{ textAlign: "center" }}>
            <p>The quiz has no available questions.</p>
            <button
              onClick={() => void beginQuiz()}
              disabled={quizLoading}
              className="btn-primary"
              style={{ padding: "11px 20px", borderRadius: "10px" }}
            >
              Retry
            </button>
            {quizError && (
              <p role="alert" style={{ color: "#dc6060" }}>
                {quizError}
              </p>
            )}
          </div>
        </div>
      )
    }
    const q = quiz[currentQ]
    const selected = q ? selectedAnswers[q.id] : null
    const answered = Object.values(selectedAnswers).filter(
      (answer) => answer !== null,
    ).length

    return (
      <div style={{ minHeight: "calc(100vh - 72px)", background: "var(--bg)" }}>
        <StepBar
          current={2}
          onBack={() => setStep("anatomy")}
          plantName={plant.name}
        />

        <div
          style={{
            maxWidth: "800px",
            margin: "0 auto",
            padding: "48px 40px",
          }}
        >
          {/* Quiz header */}
          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              marginBottom: "32px",
            }}
          >
            <div>
              <div
                style={{
                  fontSize: "0.72rem",
                  color: "var(--text3)",
                  letterSpacing: "0.1em",
                  fontFamily: "Manrope, sans-serif",
                  fontWeight: 600,
                  marginBottom: "4px",
                }}
              >
                KNOWLEDGE CHALLENGE
              </div>
              <div
                style={{
                  fontFamily: "Manrope, sans-serif",
                  fontWeight: 800,
                  fontSize: "1.5rem",
                }}
              >
                {plant.name}
              </div>
            </div>
            <div
              style={{
                padding: "8px 20px",
                background: "var(--glass)",
                border: "1px solid var(--border)",
                borderRadius: "999px",
                fontFamily: "Manrope, sans-serif",
                fontWeight: 700,
                color: "var(--text)",
              }}
            >
              {currentQ + 1} / {quiz.length}
            </div>
          </div>

          {/* Progress bar */}
          <div style={{ marginBottom: "40px" }}>
            <div className="progress-track" style={{ height: "6px" }}>
              <div
                className="progress-fill"
                style={{
                  width: `${(answered / quiz.length) * 100}%`,
                  height: "6px",
                }}
              />
            </div>
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                marginTop: "6px",
              }}
            >
              <span style={{ fontSize: "0.7rem", color: "var(--text3)" }}>
                {answered} answered
              </span>
              <span style={{ fontSize: "0.7rem", color: "var(--text3)" }}>
                {quiz.length} questions
              </span>
            </div>
          </div>

          {/* Question dots */}
          <div
            style={{
              display: "flex",
              gap: "4px",
              marginBottom: "28px",
              flexWrap: "wrap",
            }}
          >
            {quiz.map((question, i) => (
              <div
                key={question.id}
                onClick={() => setCurrentQ(i)}
                style={{
                  width: "28px",
                  height: "28px",
                  borderRadius: "50%",
                  background:
                    i === currentQ
                      ? "var(--green)"
                      : selectedAnswers[question.id] != null
                        ? "rgba(61,220,132,0.3)"
                        : "var(--bg3)",
                  border: `1px solid ${
                    i === currentQ ? "var(--green)" : "var(--border)"
                  }`,
                  cursor: "pointer",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  fontSize: "10px",
                  fontWeight: 700,
                  color: i === currentQ ? "#0a0e08" : "var(--text3)",
                  fontFamily: "Manrope, sans-serif",
                  transition: "all 0.2s ease",
                }}
              >
                {i + 1}
              </div>
            ))}
          </div>

          {/* Question card */}
          <div
            style={{
              padding: "36px",
              background: "var(--card)",
              border: "1px solid var(--border2)",
              borderRadius: "24px",
              marginBottom: "24px",
              boxShadow: "var(--shadow)",
            }}
          >
            <p
              style={{
                fontFamily: "Manrope, sans-serif",
                fontWeight: 700,
                fontSize: "1.2rem",
                color: "var(--text)",
                lineHeight: 1.6,
                margin: "0 0 28px",
              }}
            >
              {q?.prompt}
            </p>

            <div
              style={{ display: "flex", flexDirection: "column", gap: "10px" }}
            >
              {q?.options.map((opt, i) => (
                <button
                  key={opt.id}
                  onClick={() => handleAnswerSelect(opt.id)}
                  style={{
                    padding: "14px 20px",
                    borderRadius: "14px",
                    border: `1.5px solid ${
                      selected === opt.id ? "var(--green)" : "var(--border2)"
                    }`,
                    background:
                      selected === opt.id
                        ? "rgba(61,220,132,0.12)"
                        : "var(--glass)",
                    color: "var(--text)",
                    cursor: "pointer",
                    textAlign: "left",
                    fontSize: "0.95rem",
                    lineHeight: 1.4,
                    display: "flex",
                    alignItems: "center",
                    gap: "14px",
                    transition: "all 0.2s ease",
                    boxShadow:
                      selected === opt.id
                        ? "0 0 20px rgba(61,220,132,0.15)"
                        : "none",
                    transform: selected === opt.id ? "translateX(4px)" : "none",
                  }}
                  onMouseEnter={(e) => {
                    if (selected !== opt.id) {
                      ;(e.currentTarget as HTMLButtonElement).style.borderColor =
                        "var(--border3)"
                      ;(e.currentTarget as HTMLButtonElement).style.background =
                        "var(--card)"
                    }
                  }}
                  onMouseLeave={(e) => {
                    if (selected !== opt.id) {
                      ;(e.currentTarget as HTMLButtonElement).style.borderColor =
                        "var(--border2)"
                      ;(e.currentTarget as HTMLButtonElement).style.background =
                        "var(--glass)"
                    }
                  }}
                >
                  <div
                    style={{
                      width: "28px",
                      height: "28px",
                      borderRadius: "50%",
                      flexShrink: 0,
                      background:
                        selected === opt.id
                          ? "rgba(61,220,132,0.3)"
                          : "var(--bg3)",
                      border: `1px solid ${
                        selected === opt.id ? "var(--green)" : "var(--border2)"
                      }`,
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      fontFamily: "Manrope, sans-serif",
                      fontWeight: 800,
                      fontSize: "12px",
                      color:
                        selected === opt.id ? "var(--green)" : "var(--text3)",
                    }}
                  >
                    {String.fromCharCode(65 + i)}
                  </div>
                  {opt.text}
                </button>
              ))}
            </div>
          </div>

          {quizError && (
            <p role="alert" style={{ color: "#dc6060", marginBottom: "18px" }}>
              {quizError}
            </p>
          )}

          {/* Navigation + submit */}
          <div
            style={{
              display: "flex",
              gap: "12px",
              alignItems: "center",
              justifyContent: "space-between",
            }}
          >
            <button
              onClick={() => setCurrentQ(Math.max(0, currentQ - 1))}
              className="btn-ghost"
              disabled={currentQ === 0}
              style={{
                padding: "12px 24px",
                borderRadius: "12px",
                opacity: currentQ === 0 ? 0.4 : 1,
              }}
            >
              ← Previous
            </button>

            {currentQ < quiz.length - 1 ? (
              <button
                onClick={() => setCurrentQ(Math.min(14, currentQ + 1))}
                className="btn-primary"
                style={{ padding: "12px 28px", borderRadius: "12px" }}
              >
                Next →
              </button>
            ) : (
              <button
                onClick={handleSubmitQuiz}
                disabled={quizLoading}
                className="btn-gold"
                style={{
                  padding: "12px 32px",
                  borderRadius: "12px",
                  fontSize: "0.95rem",
                }}
              >
                {quizLoading ? "Submitting…" : "Submit Quiz ✓"}
              </button>
            )}
          </div>
        </div>
      </div>
    )
  }

  // ── Step: Evaluation ──
  if (step === "evaluation" && result) {
    const { result: scoreResult, review } = result
    const passed = scoreResult.passed

    return (
      <div
        style={{
          minHeight: "calc(100vh - 72px)",
          background: "var(--bg)",
          padding: "48px 40px",
        }}
      >
        <div style={{ maxWidth: "900px", margin: "0 auto" }}>
          <div style={{ textAlign: "center", marginBottom: "48px" }}>
            <div
              style={{
                fontFamily: "Manrope, sans-serif",
                fontWeight: 900,
                fontSize: "1rem",
                letterSpacing: "0.15em",
                color: "var(--text3)",
                marginBottom: "16px",
              }}
            >
              EVALUATION COMPLETE
            </div>
            <div
              style={{
                fontFamily: "Manrope, sans-serif",
                fontWeight: 900,
                fontSize: "5rem",
                lineHeight: 1,
                color: passed ? "var(--green)" : "var(--text3)",
                marginBottom: "8px",
              }}
            >
              {scoreResult.score}
              <span style={{ fontSize: "2rem", color: "var(--text3)" }}>
                /{scoreResult.maxScore}
              </span>
            </div>
            <div
              style={{
                color: "var(--text2)",
                fontSize: "1.2rem",
                marginBottom: "16px",
              }}
            >
              {scoreResult.percentage}% Score
            </div>
            <div
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: "8px",
                padding: "10px 24px",
                background: passed
                  ? "rgba(61,220,132,0.12)"
                  : "rgba(200,80,80,0.1)",
                border: `1px solid ${
                  passed ? "var(--border2)" : "rgba(200,80,80,0.3)"
                }`,
                borderRadius: "999px",
                color: passed ? "var(--green)" : "#dc6060",
                fontFamily: "Manrope, sans-serif",
                fontWeight: 700,
                fontSize: "1rem",
              }}
            >
              {passed ? "✓ PASSED" : "✗ NOT PASSED — TRY AGAIN"}
            </div>
          </div>

          {/* Score breakdown */}
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(4, 1fr)",
              gap: "16px",
              marginBottom: "40px",
            }}
          >
            {[
              {
                label: "Total Score",
                value: `${scoreResult.score}/${scoreResult.maxScore}`,
                color: "var(--green)",
              },
              {
                label: "Correct",
                value: scoreResult.correctCount,
                color: "var(--green)",
              },
              {
                label: "Incorrect",
                value: scoreResult.incorrectCount,
                color: "#dc6060",
              },
              {
                label: "Percentage",
                value: `${scoreResult.percentage}%`,
                color: "var(--gold2)",
              },
            ].map((s) => (
              <div
                key={s.label}
                style={{
                  padding: "20px",
                  background: "var(--card)",
                  border: "1px solid var(--border)",
                  borderRadius: "16px",
                  textAlign: "center",
                }}
              >
                <div
                  style={{
                    fontFamily: "Manrope, sans-serif",
                    fontWeight: 900,
                    fontSize: "2rem",
                    color: s.color,
                  }}
                >
                  {s.value}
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

          {/* Star preview */}
          <div
            style={{
              padding: "28px",
              background: "var(--card)",
              border: "1px solid var(--border)",
              borderRadius: "20px",
              textAlign: "center",
              marginBottom: "32px",
            }}
          >
            <div
              style={{
                fontSize: "0.75rem",
                color: "var(--text3)",
                letterSpacing: "0.1em",
                marginBottom: "12px",
              }}
            >
              STAR RATING
            </div>
            <div
              style={{
                display: "flex",
                gap: "8px",
                justifyContent: "center",
                marginBottom: "12px",
              }}
            >
              {[1, 2, 3].map((s) => (
                <span
                  key={s}
                  style={{
                    fontSize: "36px",
                    opacity: s <= scoreResult.stars ? 1 : 0.15,
                    filter:
                      s <= scoreResult.stars
                        ? "drop-shadow(0 0 12px rgba(200,162,37,0.7))"
                        : "none",
                  }}
                >
                  ⭐
                </span>
              ))}
            </div>
            <div style={{ color: "var(--text2)", fontSize: "0.85rem" }}>
              {scoreResult.stars} {scoreResult.stars === 1 ? "star" : "stars"}{" "}
              awarded by HerbVerse
            </div>
          </div>

          {/* Q&A Review */}
          <div style={{ marginBottom: "40px" }}>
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
              ANSWER REVIEW
            </div>
            <div
              style={{
                display: "flex",
                flexDirection: "column",
                gap: "8px",
                maxHeight: "300px",
                overflowY: "auto",
              }}
            >
              {review.map((answer, i) => {
                const isCorrect = answer.isCorrect
                return (
                  <div
                    key={answer.questionId}
                    style={{
                      padding: "12px 16px",
                      background: isCorrect
                        ? "rgba(61,220,132,0.08)"
                        : "rgba(200,80,80,0.08)",
                      border: `1px solid ${
                        isCorrect
                          ? "rgba(61,220,132,0.2)"
                          : "rgba(200,80,80,0.2)"
                      }`,
                      borderRadius: "10px",
                      display: "flex",
                      alignItems: "center",
                      gap: "12px",
                    }}
                  >
                    <div
                      style={{
                        width: "22px",
                        height: "22px",
                        borderRadius: "50%",
                        flexShrink: 0,
                        background: isCorrect
                          ? "rgba(61,220,132,0.2)"
                          : "rgba(200,80,80,0.2)",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        fontSize: "11px",
                      }}
                    >
                      {isCorrect ? "✓" : "✗"}
                    </div>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div
                        style={{
                          fontSize: "0.8rem",
                          color: "var(--text2)",
                          marginBottom: "2px",
                          fontWeight: 500,
                        }}
                      >
                        Q{i + 1}: {answer.prompt.substring(0, 60)}...
                      </div>
                      <div
                        style={{
                          fontSize: "0.78rem",
                          color: isCorrect ? "var(--green)" : "#dc6060",
                        }}
                      >
                        {isCorrect
                          ? `✓ ${answer.correctText}`
                          : `✗ Your: ${answer.selectedText ?? "No answer"} · Correct: ${answer.correctText}`}
                      </div>
                    </div>
                    <div
                      style={{
                        fontFamily: "Manrope, sans-serif",
                        fontWeight: 700,
                        fontSize: "0.85rem",
                        color: isCorrect ? "var(--green)" : "var(--text3)",
                      }}
                    >
                      {answer.points > 0 ? `+${answer.points}` : "0"}
                    </div>
                  </div>
                )
              })}
            </div>
          </div>

          <div
            style={{ display: "flex", gap: "12px", justifyContent: "center" }}
          >
            {!passed && (
              <button
                onClick={() => void beginQuiz()}
                disabled={quizLoading}
                className="btn-ghost"
                style={{ padding: "14px 28px", borderRadius: "14px" }}
              >
                {quizLoading ? "Preparing…" : "↺ Retry Quiz"}
                {quizError && (
                  <span
                    role="alert"
                    style={{ color: "#dc6060", marginLeft: "8px" }}
                  >
                    {quizError}
                  </span>
                )}
              </button>
            )}
            <button
              onClick={handleEvaluationDone}
              className="btn-gold"
              style={{
                padding: "14px 36px",
                borderRadius: "14px",
                fontSize: "1rem",
              }}
            >
              {passed ? "Continue →" : "Back to Map →"}
            </button>
          </div>
        </div>
      </div>
    )
  }

  // ── Step: Stars ──
  if (step === "stars") {
    if (!result) return null
    return (
      <StarReveal
        stars={result.result.stars}
        score={result.result.score}
        maxScore={result.result.maxScore}
        percentage={result.result.percentage}
        nextLevelUnlocked={result.result.nextLevelUnlocked}
        onBack={onBack}
      />
    )
  }

  return null
}

function StepBar({
  current,
  onBack,
  plantName,
}: {
  current: number
  onBack: () => void
  plantName: string
}) {
  const steps = ["Plant Discovery", "Uses & Anatomy", "Knowledge Challenge"]
  return (
    <div
      style={{
        background: "var(--bg2)",
        borderBottom: "1px solid var(--border)",
        padding: "16px 40px",
        display: "flex",
        alignItems: "center",
        gap: "20px",
      }}
    >
      <button
        onClick={onBack}
        className="btn-ghost"
        style={{
          padding: "8px 16px",
          borderRadius: "10px",
          fontSize: "0.875rem",
        }}
      >
        ← Level Map
      </button>
      <div
        style={{
          fontFamily: "Manrope, sans-serif",
          fontWeight: 700,
          fontSize: "0.9rem",
          color: "var(--text2)",
        }}
      >
        {plantName}
      </div>
      <div
        style={{ display: "flex", gap: "0", flex: 1, justifyContent: "center" }}
      >
        {steps.map((s, i) => (
          <div key={s} style={{ display: "flex", alignItems: "center" }}>
            <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
              <div
                style={{
                  width: "24px",
                  height: "24px",
                  borderRadius: "50%",
                  background:
                    i < current
                      ? "var(--green)"
                      : i === current
                        ? "var(--green-dim)"
                        : "var(--bg3)",
                  border: `1px solid ${
                    i <= current ? "var(--green)" : "var(--border)"
                  }`,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  fontSize: "11px",
                  fontWeight: 800,
                  color:
                    i < current
                      ? "#0a0e08"
                      : i === current
                        ? "var(--green)"
                        : "var(--text3)",
                  fontFamily: "Manrope, sans-serif",
                }}
              >
                {i < current ? "✓" : i + 1}
              </div>
              <span
                style={{
                  fontSize: "0.8rem",
                  color: i === current ? "var(--text)" : "var(--text3)",
                  fontWeight: i === current ? 600 : 400,
                }}
              >
                {s}
              </span>
            </div>
            {i < steps.length - 1 && (
              <div
                style={{
                  width: "32px",
                  height: "1px",
                  background: i < current ? "var(--green)" : "var(--border)",
                  margin: "0 8px",
                }}
              />
            )}
          </div>
        ))}
      </div>
    </div>
  )
}
