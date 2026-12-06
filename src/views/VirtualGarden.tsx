import { useState, useEffect, useRef, useCallback } from "react"
import type { View } from "../App"
import type { GardenPlant } from "../types/api"
import { getErrorMessage } from "../api/client"

interface Props {
  dark: boolean
  onNavigate: (v: View) => void
  onToggleTheme: () => void
  onEnterLevel: (id: number) => void
  onDiscovery: (plantId: number) => Promise<void>
  gardenPlants: GardenPlant[]
  gardenDiscoveries: number[]
}

const SPEED = 0.12
const PROXIMITY_THRESHOLD = 8

interface AvatarPos {
  x: number
  y: number
}

function PlantNode({
  plant,
  avatarPos,
  onSelect,
  discovered,
}: {
  plant: GardenPlant
  avatarPos: AvatarPos
  onSelect: () => void
  discovered: boolean
}) {
  const dx = plant.x - avatarPos.x
  const dy = plant.y - 8 - avatarPos.y
  const dist = Math.sqrt(dx * dx + dy * dy)
  const isNear = dist < PROXIMITY_THRESHOLD

  return (
    <div
      style={{
        position: "absolute",
        left: `${plant.x}%`,
        top: `${plant.y}%`,
        transform: "translate(-50%, -100%)",
        zIndex: isNear ? 20 : 5,
        cursor: isNear ? "pointer" : "default",
        transition: "filter 0.3s ease",
      }}
      onClick={isNear ? onSelect : undefined}
    >
      {/* Plant icon/silhouette */}
      <div
        style={{
          fontSize: isNear ? "52px" : "40px",
          transition: "all 0.3s ease",
          filter: isNear
            ? `drop-shadow(0 0 16px ${plant.accentColor}) brightness(1.2)`
            : discovered
              ? "drop-shadow(0 0 6px rgba(61,220,132,0.3))"
              : "brightness(0.7)",
          animation: `sway ${3 + (plant.id % 3)}s ease-in-out infinite`,
          animationDelay: `${plant.id * 0.3}s`,
          display: "block",
        }}
      >
        {plant.icon}
      </div>

      {/* Ground shadow */}
      <div
        style={{
          width: "30px",
          height: "6px",
          borderRadius: "50%",
          background: "rgba(0,0,0,0.3)",
          margin: "2px auto 0",
          filter: "blur(3px)",
        }}
      />

      {/* Proximity prompt */}
      {isNear && (
        <div
          style={{
            position: "absolute",
            bottom: "calc(100% + 8px)",
            left: "50%",
            transform: "translateX(-50%)",
            padding: "4px 10px",
            background: "rgba(0,0,0,0.7)",
            border: `1px solid ${plant.accentColor}`,
            borderRadius: "999px",
            fontSize: "0.65rem",
            color: plant.accentColor,
            whiteSpace: "nowrap",
            animation: "float 1.5s ease-in-out infinite",
            fontFamily: "Manrope, sans-serif",
            fontWeight: 600,
            letterSpacing: "0.05em",
          }}
        >
          Click to interact
        </div>
      )}

      {/* Discovered badge */}
      {discovered && (
        <div
          style={{
            position: "absolute",
            top: "-8px",
            right: "-8px",
            fontSize: "12px",
            filter: "drop-shadow(0 0 4px rgba(200,162,37,0.6))",
          }}
        >
          ⭐
        </div>
      )}
    </div>
  )
}

function PlantInfoPanel({
  plant,
  onClose,
  onEnter,
}: {
  plant: GardenPlant
  onClose: () => void
  onEnter: () => void
}) {
  return (
    <div
      style={{
        position: "fixed",
        top: "50%",
        left: "50%",
        transform: "translate(-50%, -50%)",
        zIndex: 100,
        width: "440px",
        background: "rgba(10,20,15,0.92)",
        backdropFilter: "blur(24px)",
        WebkitBackdropFilter: "blur(24px)",
        border: `1px solid ${plant.accentColor}40`,
        borderRadius: "24px",
        padding: "36px",
        boxShadow: `0 0 60px ${plant.accentColor}20, 0 20px 60px rgba(0,0,0,0.7)`,
        animation: "slide-up 0.3s ease-out",
      }}
    >
      {/* Close */}
      <button
        onClick={onClose}
        style={{
          position: "absolute",
          top: "16px",
          right: "16px",
          width: "30px",
          height: "30px",
          borderRadius: "50%",
          background: "rgba(255,255,255,0.1)",
          border: "1px solid rgba(255,255,255,0.15)",
          cursor: "pointer",
          color: "#fff",
          fontSize: "16px",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        ×
      </button>

      {/* Header */}
      <div
        style={{
          display: "flex",
          alignItems: "center",
          gap: "16px",
          marginBottom: "24px",
        }}
      >
        <div
          style={{
            width: "64px",
            height: "64px",
            borderRadius: "18px",
            background: `linear-gradient(135deg, ${plant.accentColor}20 0%, rgba(0,0,0,0.3) 100%)`,
            border: `1px solid ${plant.accentColor}40`,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            fontSize: "32px",
            flexShrink: 0,
          }}
        >
          {plant.icon}
        </div>
        <div>
          <h3
            style={{
              fontFamily: "Manrope, sans-serif",
              fontWeight: 800,
              fontSize: "1.6rem",
              margin: 0,
              letterSpacing: "-0.02em",
              color: "#fff",
            }}
          >
            {plant.name}
          </h3>
          <p
            style={{
              fontStyle: "italic",
              color: "rgba(255,255,255,0.5)",
              margin: "4px 0 0",
              fontSize: "0.9rem",
            }}
          >
            {plant.scientificName}
          </p>
        </div>
      </div>

      <div
        style={{
          width: "100%",
          height: "1px",
          background: `linear-gradient(to right, ${plant.accentColor}40, transparent)`,
          marginBottom: "20px",
        }}
      />

      <p
        style={{
          color: "rgba(255,255,255,0.7)",
          lineHeight: 1.7,
          fontSize: "0.9rem",
          marginBottom: "28px",
        }}
      >
        {plant.description.substring(0, 160)}...
      </p>

      <div style={{ display: "flex", gap: "10px" }}>
        <button
          onClick={onEnter}
          style={{
            flex: 1,
            padding: "12px 20px",
            background: `linear-gradient(135deg, ${plant.accentColor}40 0%, ${plant.accentColor}20 100%)`,
            border: `1px solid ${plant.accentColor}60`,
            borderRadius: "12px",
            color: plant.accentColor,
            fontFamily: "Manrope, sans-serif",
            fontWeight: 700,
            fontSize: "0.9rem",
            cursor: "pointer",
            transition: "all 0.2s ease",
          }}
          onMouseEnter={(e) =>
            ((e.currentTarget as HTMLButtonElement).style.background = `${plant.accentColor}30`)
          }
          onMouseLeave={(e) =>
            ((e.currentTarget as HTMLButtonElement).style.background = `linear-gradient(135deg, ${plant.accentColor}40 0%, ${plant.accentColor}20 100%)`)
          }
        >
          Explore Level Quest →
        </button>
        <button
          onClick={onClose}
          style={{
            padding: "12px 16px",
            background: "rgba(255,255,255,0.08)",
            border: "1px solid rgba(255,255,255,0.15)",
            borderRadius: "12px",
            color: "rgba(255,255,255,0.7)",
            cursor: "pointer",
            fontSize: "0.85rem",
          }}
        >
          Close
        </button>
      </div>
    </div>
  )
}

export default function VirtualGarden({
  dark,
  onNavigate,
  onToggleTheme,
  onEnterLevel,
  onDiscovery,
  gardenPlants,
  gardenDiscoveries,
}: Props) {
  const [avatarPos, setAvatarPos] = useState<AvatarPos>({ x: 50, y: 60 })
  const [facing, setFacing] = useState<"left" | "right">("right")
  const keysRef = useRef<Set<string>>(new Set())
  const rafRef = useRef<number>(0)
  const [selectedPlant, setSelectedPlant] = useState<number | null>(null)
  const discoveredRef = useRef<Set<number>>(new Set(gardenDiscoveries))
  const discoveryAttemptsRef = useRef<Set<number>>(new Set(gardenDiscoveries))
  const [discoveryError, setDiscoveryError] = useState("")
  const [failedDiscoveryId, setFailedDiscoveryId] = useState<number | null>(
    null,
  )
  const [showControls, setShowControls] = useState(true)
  const [avatarStep, setAvatarStep] = useState(false)
  const stepTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)

  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      keysRef.current.add(e.key)
      if (
        [
          "ArrowLeft",
          "ArrowRight",
          "ArrowUp",
          "ArrowDown",
          "a",
          "d",
          "w",
          "s",
        ].includes(e.key)
      ) {
        e.preventDefault()
      }
    }
    const up = (e: KeyboardEvent) => keysRef.current.delete(e.key)
    window.addEventListener("keydown", down)
    window.addEventListener("keyup", up)
    return () => {
      window.removeEventListener("keydown", down)
      window.removeEventListener("keyup", up)
    }
  }, [])

  const recordGardenDiscovery = useCallback(
    async (plantId: number) => {
      if (
        discoveredRef.current.has(plantId) ||
        discoveryAttemptsRef.current.has(plantId)
      )
        return
      discoveredRef.current.add(plantId)
      discoveryAttemptsRef.current.add(plantId)
      setDiscoveryError("")
      setFailedDiscoveryId(null)
      try {
        await onDiscovery(plantId)
      } catch (error) {
        discoveredRef.current.delete(plantId)
        discoveryAttemptsRef.current.delete(plantId)
        setDiscoveryError(getErrorMessage(error))
        setFailedDiscoveryId(plantId)
      }
    },
    [onDiscovery],
  )

  const handleSelectPlant = useCallback((plantId: number) => {
    setSelectedPlant(plantId)
  }, [])

  useEffect(() => {
    gardenPlants.forEach((plant) => {
      const dx = plant.x - avatarPos.x
      const dy = plant.y - 8 - avatarPos.y
      if (Math.sqrt(dx * dx + dy * dy) < PROXIMITY_THRESHOLD) {
        void recordGardenDiscovery(plant.id)
      }
    })
  }, [avatarPos, gardenPlants, recordGardenDiscovery])

  useEffect(() => {
    const loop = () => {
      const keys = keysRef.current
      let moved = false

      setAvatarPos((prev) => {
        let { x, y } = prev
        if (keys.has("ArrowLeft") || keys.has("a")) {
          x = Math.max(3, x - SPEED)
          moved = true
          setFacing("left")
        }
        if (keys.has("ArrowRight") || keys.has("d")) {
          x = Math.min(97, x + SPEED)
          moved = true
          setFacing("right")
        }
        if (keys.has("ArrowUp") || keys.has("w")) {
          y = Math.max(5, y - SPEED)
          moved = true
        }
        if (keys.has("ArrowDown") || keys.has("s")) {
          y = Math.min(90, y + SPEED)
          moved = true
        }
        return moved ? { x, y } : prev
      })

      if (moved) {
        clearTimeout(stepTimer.current)
        setAvatarStep((s) => !s)
        stepTimer.current = setTimeout(() => setAvatarStep(false), 100)
      }

      rafRef.current = requestAnimationFrame(loop)
    }
    rafRef.current = requestAnimationFrame(loop)
    return () => {
      cancelAnimationFrame(rafRef.current)
      clearTimeout(stepTimer.current)
    }
  }, [])

  // Ambient leaf particles
  const particles = Array.from({ length: 12 }, (_, i) => ({
    id: i,
    left: `${10 + i * 8}%`,
    delay: `${i * 1.2}s`,
    duration: `${12 + (i % 5) * 3}s`,
    emoji: i % 3 === 0 ? "🍃" : i % 3 === 1 ? "🌿" : "✨",
  }))

  const discoveredPlantIds = gardenDiscoveries

  if (gardenPlants.length === 0) {
    return (
      <div
        style={{
          position: "fixed",
          inset: 0,
          display: "grid",
          placeItems: "center",
          background: "var(--bg)",
          color: "var(--text)",
        }}
      >
        <div style={{ textAlign: "center", padding: "24px" }}>
          <h1 style={{ fontFamily: "Manrope, sans-serif" }}>
            The garden is resting
          </h1>
          <p style={{ color: "var(--text2)" }}>
            There are no garden plants available right now.
          </p>
          <button
            className="btn-primary"
            onClick={() => onNavigate("home")}
            style={{ padding: "11px 20px", borderRadius: "10px" }}
          >
            Back home
          </button>
        </div>
      </div>
    )
  }

  return (
    <div
      style={{
        position: "fixed",
        inset: 0,
        overflow: "hidden",
        fontFamily: "Inter, sans-serif",
      }}
    >
      {/* Garden background */}
      <div
        style={{
          position: "absolute",
          inset: 0,
          backgroundImage: `url(https://images.unsplash.com/photo-1490750967868-88df5691cc13?w=1920&h=1080&fit=crop&auto=format)`,
          backgroundSize: "cover",
          backgroundPosition: "center",
          filter: dark
            ? "brightness(0.55) saturate(1.2)"
            : "brightness(0.85) saturate(1.15)",
        }}
      />

      {/* Atmospheric overlays */}
      <div
        style={{
          position: "absolute",
          inset: 0,
          background: dark
            ? "linear-gradient(to bottom, rgba(5,13,8,0.5) 0%, rgba(5,13,8,0.1) 40%, rgba(5,13,8,0.6) 100%)"
            : "linear-gradient(to bottom, rgba(20,60,30,0.3) 0%, transparent 40%, rgba(20,60,30,0.4) 100%)",
        }}
      />

      {/* Light rays */}
      <div
        style={{
          position: "absolute",
          top: "0",
          left: "25%",
          width: "3px",
          height: "60%",
          background:
            "linear-gradient(to bottom, rgba(200,220,180,0.15) 0%, transparent 100%)",
          transform: "skewX(-20deg)",
          pointerEvents: "none",
        }}
      />
      <div
        style={{
          position: "absolute",
          top: "0",
          left: "65%",
          width: "5px",
          height: "70%",
          background:
            "linear-gradient(to bottom, rgba(200,220,180,0.1) 0%, transparent 100%)",
          transform: "skewX(15deg)",
          pointerEvents: "none",
        }}
      />

      {/* Ground layer (grass) */}
      <div
        style={{
          position: "absolute",
          bottom: 0,
          left: 0,
          right: 0,
          height: "25%",
          background:
            "linear-gradient(to top, rgba(10,30,15,0.8) 0%, transparent 100%)",
          pointerEvents: "none",
        }}
      />

      {/* Floating particles */}
      <div style={{ position: "absolute", inset: 0, pointerEvents: "none" }}>
        {particles.map((p) => (
          <div
            key={p.id}
            style={{
              position: "absolute",
              left: p.left,
              bottom: "-20px",
              fontSize: "14px",
              opacity: 0,
              animation: `leaf-fall ${p.duration} ${p.delay} ease-in-out infinite`,
            }}
          >
            {p.emoji}
          </div>
        ))}
      </div>

      {/* Plants */}
      {gardenPlants.map((plant) => (
        <PlantNode
          key={plant.id}
          plant={plant}
          avatarPos={avatarPos}
          onSelect={() => handleSelectPlant(plant.id)}
          discovered={
            discoveredPlantIds.includes(plant.id) ||
            discoveredRef.current.has(plant.id)
          }
        />
      ))}

      {/* Avatar */}
      <div
        style={{
          position: "absolute",
          left: `${avatarPos.x}%`,
          top: `${avatarPos.y}%`,
          transform: `translate(-50%, -100%) scaleX(${
            facing === "left" ? -1 : 1
          })`,
          zIndex: 30,
          transition: "none",
          pointerEvents: "none",
        }}
      >
        {/* Body */}
        <div
          style={{
            position: "relative",
            width: "36px",
            animation: "avatar-bob 0.8s ease-in-out infinite",
          }}
        >
          {/* Head */}
          <div
            style={{
              width: "22px",
              height: "22px",
              background: "linear-gradient(135deg, #f5c89a, #e8a870)",
              borderRadius: "50%",
              margin: "0 auto",
              border: "2px solid rgba(0,0,0,0.2)",
              position: "relative",
            }}
          >
            {/* Eyes */}
            <div
              style={{
                position: "absolute",
                top: "7px",
                left: "5px",
                width: "4px",
                height: "4px",
                borderRadius: "50%",
                background: "#2a1a0a",
              }}
            />
            <div
              style={{
                position: "absolute",
                top: "7px",
                right: "5px",
                width: "4px",
                height: "4px",
                borderRadius: "50%",
                background: "#2a1a0a",
              }}
            />
            {/* Hat */}
            <div
              style={{
                position: "absolute",
                top: "-10px",
                left: "50%",
                transform: "translateX(-50%)",
                width: "24px",
                height: "10px",
                background: "#2d5a30",
                borderRadius: "3px 3px 0 0",
              }}
            />
            <div
              style={{
                position: "absolute",
                top: "-2px",
                left: "50%",
                transform: "translateX(-50%)",
                width: "28px",
                height: "3px",
                background: "#2d5a30",
                borderRadius: "2px",
              }}
            />
          </div>
          {/* Body/coat */}
          <div
            style={{
              width: "28px",
              height: "22px",
              background: "linear-gradient(135deg, #3a6a30, #2a5a22)",
              borderRadius: "8px 8px 4px 4px",
              margin: "1px auto 0",
              border: "1px solid rgba(0,0,0,0.2)",
              position: "relative",
            }}
          >
            {/* Belt */}
            <div
              style={{
                position: "absolute",
                top: "12px",
                left: 0,
                right: 0,
                height: "3px",
                background: "#8a6020",
              }}
            />
          </div>
          {/* Legs */}
          <div
            style={{ display: "flex", justifyContent: "center", gap: "4px" }}
          >
            <div
              style={{
                width: "10px",
                height: "16px",
                background: "#2a4a20",
                borderRadius: "2px 2px 4px 4px",
                transform: avatarStep ? "rotate(10deg)" : "rotate(-10deg)",
                transformOrigin: "top center",
                transition: "transform 0.1s ease",
              }}
            />
            <div
              style={{
                width: "10px",
                height: "16px",
                background: "#2a4a20",
                borderRadius: "2px 2px 4px 4px",
                transform: avatarStep ? "rotate(-10deg)" : "rotate(10deg)",
                transformOrigin: "top center",
                transition: "transform 0.1s ease",
              }}
            />
          </div>
        </div>
        {/* Shadow */}
        <div
          style={{
            width: "24px",
            height: "5px",
            borderRadius: "50%",
            background: "rgba(0,0,0,0.4)",
            margin: "-2px auto 0",
            filter: "blur(2px)",
          }}
        />
      </div>

      {/* ── HUD ── */}

      {/* Top navigation bar */}
      <div
        style={{
          position: "absolute",
          top: "16px",
          left: "16px",
          right: "16px",
          display: "flex",
          alignItems: "center",
          gap: "12px",
          zIndex: 50,
        }}
      >
        {/* Logo / back button */}
        <button
          onClick={() => onNavigate("home")}
          style={{
            display: "flex",
            alignItems: "center",
            gap: "8px",
            padding: "10px 18px",
            background: "rgba(8,20,12,0.85)",
            backdropFilter: "blur(20px)",
            border: "1px solid rgba(61,220,132,0.25)",
            borderRadius: "14px",
            cursor: "pointer",
            color: "#e8f0eb",
            fontFamily: "Manrope, sans-serif",
            fontWeight: 800,
            fontSize: "1rem",
            letterSpacing: "0.05em",
          }}
        >
          <span style={{ fontSize: "14px" }}>🌿</span>
          HERBVERSE
        </button>

        <div style={{ flex: 1 }} />

        {/* Nav buttons */}
        {[
          { label: "Home", v: "home" as View, icon: "⌂" },
          { label: "Level Quest", v: "levelquest" as View, icon: "⬡" },
          { label: "Progress", v: "progress" as View, icon: "◈" },
        ].map((item) => (
          <button
            key={item.v}
            onClick={() => onNavigate(item.v)}
            style={{
              padding: "10px 18px",
              background: "rgba(8,20,12,0.75)",
              backdropFilter: "blur(16px)",
              border: "1px solid rgba(61,220,132,0.15)",
              borderRadius: "12px",
              cursor: "pointer",
              color: "rgba(225,235,228,0.8)",
              fontFamily: "Manrope, sans-serif",
              fontWeight: 500,
              fontSize: "0.85rem",
              display: "flex",
              alignItems: "center",
              gap: "6px",
            }}
          >
            <span style={{ fontSize: "11px" }}>{item.icon}</span>
            {item.label}
          </button>
        ))}

        {/* Theme toggle */}
        <button
          onClick={onToggleTheme}
          style={{
            width: "42px",
            height: "38px",
            background: "rgba(8,20,12,0.75)",
            backdropFilter: "blur(16px)",
            border: "1px solid rgba(61,220,132,0.15)",
            borderRadius: "12px",
            cursor: "pointer",
            fontSize: "16px",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          {dark ? "☀️" : "🌙"}
        </button>
      </div>

      {/* Discovery counter */}
      <div
        style={{
          position: "absolute",
          top: "84px",
          left: "16px",
          padding: "12px 18px",
          background: "rgba(8,20,12,0.85)",
          backdropFilter: "blur(20px)",
          border: "1px solid rgba(61,220,132,0.2)",
          borderRadius: "14px",
          zIndex: 50,
        }}
      >
        <div
          style={{
            fontSize: "0.65rem",
            color: "rgba(130,180,140,0.8)",
            letterSpacing: "0.1em",
            marginBottom: "4px",
          }}
        >
          DISCOVERIES
        </div>
        <div
          style={{
            fontFamily: "Manrope, sans-serif",
            fontWeight: 800,
            fontSize: "1.5rem",
            color: "#3ddc84",
          }}
        >
          {gardenDiscoveries.length}
          <span
            style={{
              fontSize: "0.8rem",
              color: "rgba(130,180,140,0.6)",
              fontWeight: 400,
            }}
          >
            /{gardenPlants.length}
          </span>
        </div>
        <div style={{ display: "flex", gap: "3px", marginTop: "6px" }}>
          {gardenPlants.map((p) => (
            <div
              key={p.id}
              style={{
                width: "6px",
                height: "6px",
                borderRadius: "50%",
                background:
                  discoveredRef.current.has(p.id) ||
                  discoveredPlantIds.includes(p.id)
                    ? "#3ddc84"
                    : "rgba(61,220,132,0.2)",
                transition: "background 0.3s ease",
              }}
            />
          ))}
        </div>
      </div>

      {/* Controls hint */}
      {discoveryError && failedDiscoveryId !== null && (
        <div
          role="alert"
          style={{
            position: "absolute",
            top: "84px",
            left: "50%",
            transform: "translateX(-50%)",
            zIndex: 80,
            padding: "12px 16px",
            background: "var(--card)",
            border: "1px solid var(--border2)",
            borderRadius: "12px",
            color: "var(--text)",
          }}
        >
          <span>{discoveryError}</span>{" "}
          <button
            className="btn-ghost"
            onClick={() => void recordGardenDiscovery(failedDiscoveryId)}
            style={{ padding: "6px 10px", borderRadius: "8px" }}
          >
            Retry
          </button>
        </div>
      )}

      {/* Controls hint */}
      {showControls && (
        <div
          style={{
            position: "absolute",
            bottom: "24px",
            left: "50%",
            transform: "translateX(-50%)",
            padding: "14px 24px",
            background: "rgba(8,20,12,0.85)",
            backdropFilter: "blur(20px)",
            border: "1px solid rgba(61,220,132,0.2)",
            borderRadius: "14px",
            display: "flex",
            alignItems: "center",
            gap: "20px",
            zIndex: 50,
            animation: "slide-up 0.4s ease",
          }}
        >
          <div style={{ display: "flex", gap: "12px", alignItems: "center" }}>
            {[
              { keys: ["W", "↑"], label: "Move" },
              { keys: ["A", "←"], label: "" },
              { keys: ["S", "↓"], label: "" },
              { keys: ["D", "→"], label: "" },
            ].map(
              (k, i) =>
                i === 0 && (
                  <div
                    key={i}
                    style={{
                      display: "flex",
                      gap: "6px",
                      alignItems: "center",
                    }}
                  >
                    {["W", "A", "S", "D"].map((key) => (
                      <div
                        key={key}
                        style={{
                          width: "24px",
                          height: "24px",
                          borderRadius: "5px",
                          background: "rgba(255,255,255,0.1)",
                          border: "1px solid rgba(255,255,255,0.2)",
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "center",
                          fontSize: "10px",
                          fontWeight: 700,
                          color: "rgba(255,255,255,0.7)",
                          fontFamily: "Manrope, sans-serif",
                        }}
                      >
                        {key}
                      </div>
                    ))}
                    <span
                      style={{
                        fontSize: "0.75rem",
                        color: "rgba(200,220,205,0.6)",
                        marginLeft: "4px",
                      }}
                    >
                      / Arrow Keys to move
                    </span>
                  </div>
                ),
            )}
          </div>
          <div
            style={{
              width: "1px",
              height: "24px",
              background: "rgba(255,255,255,0.1)",
            }}
          />
          <span style={{ fontSize: "0.75rem", color: "rgba(200,220,205,0.6)" }}>
            🌿 Approach plants and click to discover
          </span>
          <button
            onClick={() => setShowControls(false)}
            style={{
              width: "20px",
              height: "20px",
              borderRadius: "50%",
              background: "rgba(255,255,255,0.1)",
              border: "none",
              cursor: "pointer",
              color: "rgba(255,255,255,0.5)",
              fontSize: "12px",
            }}
          >
            ×
          </button>
        </div>
      )}

      {/* Compass / mini indicator */}
      <div
        style={{
          position: "absolute",
          bottom: "24px",
          right: "24px",
          padding: "12px",
          background: "rgba(8,20,12,0.85)",
          backdropFilter: "blur(20px)",
          border: "1px solid rgba(61,220,132,0.2)",
          borderRadius: "14px",
          zIndex: 50,
          width: "100px",
        }}
      >
        <div
          style={{
            fontSize: "0.6rem",
            color: "rgba(130,180,140,0.6)",
            letterSpacing: "0.1em",
            marginBottom: "6px",
            textAlign: "center",
          }}
        >
          MINI MAP
        </div>
        <div
          style={{
            position: "relative",
            width: "76px",
            height: "60px",
            background: "rgba(61,220,132,0.05)",
            border: "1px solid rgba(61,220,132,0.15)",
            borderRadius: "6px",
            overflow: "hidden",
          }}
        >
          {gardenPlants.map((p) => (
            <div
              key={p.id}
              style={{
                position: "absolute",
                left: `${p.x}%`,
                top: `${p.y}%`,
                width: "4px",
                height: "4px",
                borderRadius: "50%",
                background: discoveredRef.current.has(p.id)
                  ? "#3ddc84"
                  : "rgba(61,220,132,0.3)",
                transform: "translate(-50%, -50%)",
              }}
            />
          ))}
          {/* Avatar dot */}
          <div
            style={{
              position: "absolute",
              left: `${avatarPos.x}%`,
              top: `${avatarPos.y}%`,
              width: "6px",
              height: "6px",
              borderRadius: "50%",
              background: "#fff",
              boxShadow: "0 0 4px rgba(255,255,255,0.8)",
              transform: "translate(-50%, -50%)",
              zIndex: 2,
            }}
          />
        </div>
      </div>

      {/* Plant info panel overlay */}
      {selectedPlant !== null &&
        (() => {
          const plant = gardenPlants.find((p) => p.id === selectedPlant)
          if (!plant) return null
          return (
            <>
              <div
                style={{
                  position: "fixed",
                  inset: 0,
                  background: "rgba(0,0,0,0.5)",
                  zIndex: 90,
                  backdropFilter: "blur(4px)",
                }}
                onClick={() => setSelectedPlant(null)}
              />
              <PlantInfoPanel
                plant={plant}
                onClose={() => setSelectedPlant(null)}
                onEnter={() => {
                  setSelectedPlant(null)
                  onEnterLevel(plant.id)
                }}
              />
            </>
          )
        })()}
    </div>
  )
}
