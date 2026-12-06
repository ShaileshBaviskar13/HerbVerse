import { useCallback, useEffect, useState } from "react"

import Navigation from "./components/Navigation"

import Home from "./views/Home"

import LevelQuest from "./views/LevelQuest"

import LevelDetail from "./views/LevelDetail"

import VirtualGarden from "./views/VirtualGarden"

import Progress from "./views/Progress"

import Auth from "./views/Auth"

import {
  discoverGardenPlant,
  getAchievements,
  getGameState,
  getGardenDiscoveries,
  getGardenPlants,
  getMe,
  getPlants,
  importProgress,
  login,
  logout,
  refresh,
  register,
} from "./api/endpoints"

import {
  getErrorMessage,
  setAccessToken,
  setSessionExpiredHandler,
} from "./api/client"

import type {
  Achievement,
  AuthInput,
  GameState,
  GardenPlant,
  PlantSummary,
  ProgressImportLevel,
  User,
} from "./types/api"

export type View = "home" | "levelquest" | "leveldetail" | "garden" | "progress" | "auth"

export type { GameState, LevelState } from "./types/api"

function readLegacyLevels(raw: string): ProgressImportLevel[] {
  const parsed: unknown = JSON.parse(raw)

  if (
    !parsed ||
    typeof parsed !== "object" ||
    !("levels" in parsed) ||
    !Array.isArray(parsed.levels)
  ) {
    throw new Error("Legacy progress does not contain a valid levels list.")
  }

  return parsed.levels.flatMap((entry: unknown, index: number) => {
    if (
      !entry ||
      typeof entry !== "object" ||
      !("id" in entry) ||
      typeof entry.id !== "number" ||
      !("unlocked" in entry) ||
      typeof entry.unlocked !== "boolean" ||
      !("completed" in entry) ||
      typeof entry.completed !== "boolean" ||
      !("stars" in entry) ||
      typeof entry.stars !== "number" ||
      !("bestScore" in entry) ||
      typeof entry.bestScore !== "number"
    ) {
      throw new Error(`Legacy level ${index + 1} is not valid.`)
    }

    if (!entry.unlocked) return []

    return {
      id: entry.id,
      completed: entry.completed,
      stars: entry.stars,
      bestScore: entry.bestScore,
    }
  })
}

function StatusMessage({
  message,
  onRetry,
}: {
  message: string
  onRetry?: () => void
}) {
  return (
    <div
      role="status"
      style={{
        maxWidth: "620px",
        margin: "80px auto",
        padding: "28px",
        textAlign: "center",
        background: "var(--card)",
        border: "1px solid var(--border)",
        borderRadius: "18px",
      }}
    >
      <p style={{ color: "var(--text2)", lineHeight: 1.6 }}>{message}</p>
      {onRetry && (
        <button
          className="btn-primary"
          onClick={onRetry}
          style={{ padding: "11px 22px", borderRadius: "10px" }}
        >
          Try again
        </button>
      )}
    </div>
  )
}

export default function App() {
  const [dark, setDark] = useState(
    () => localStorage.getItem("herbverse_theme") !== "light",
  )

  const [view, setView] = useState<View>("home")

  const [currentLevel, setCurrentLevel] = useState(1)

  const [user, setUser] = useState<User | null>(null)

  const [authStatus, setAuthStatus] =
    useState<"loading" | "signedOut" | "signedIn">("loading")

  const [gameState, setGameState] = useState<GameState | null>(null)

  const [plants, setPlants] = useState<PlantSummary[] | null>(null)

  const [gardenPlants, setGardenPlants] = useState<GardenPlant[] | null>(null)

  const [gardenDiscoveries, setGardenDiscoveries] = useState<number[]>([])

  const [achievements, setAchievements] = useState<Achievement[]>([])

  const [protectedLoading, setProtectedLoading] = useState(false)

  const [protectedError, setProtectedError] = useState("")

  const [contentLoading, setContentLoading] = useState(true)

  const [contentError, setContentError] = useState("")

  const [legacyProgress, setLegacyProgress] = useState<string | null>(() =>
    localStorage.getItem("herbverse_state"),
  )

  const [legacyMessage, setLegacyMessage] = useState("")

  const [importing, setImporting] = useState(false)

  const loadProtectedData = useCallback(async () => {
    setProtectedLoading(true)

    setProtectedError("")

    try {
      const [nextGameState, nextAchievements, nextDiscoveries] =
        await Promise.all([
          getGameState(),

          getAchievements(),

          getGardenDiscoveries(),
        ])

      setGameState(nextGameState)

      setAchievements(nextAchievements)

      setGardenDiscoveries(nextDiscoveries)
    } catch (error) {
      setProtectedError(getErrorMessage(error))
    } finally {
      setProtectedLoading(false)
    }
  }, [])

  const loadPublicContent = useCallback(async () => {
    setContentLoading(true)

    setContentError("")

    try {
      const [nextPlants, nextGardenPlants] = await Promise.all([
        getPlants(),
        getGardenPlants(),
      ])

      setPlants(nextPlants)

      setGardenPlants(nextGardenPlants)
    } catch (error) {
      setContentError(getErrorMessage(error))
    } finally {
      setContentLoading(false)
    }
  }, [])

  useEffect(() => {
    document.documentElement.classList.toggle("light", !dark)

    localStorage.setItem("herbverse_theme", dark ? "dark" : "light")
  }, [dark])

  useEffect(() => {
    let active = true

    setSessionExpiredHandler(() => {
      if (!active) return

      setUser(null)

      setGameState(null)

      setAuthStatus("signedOut")

      setView("auth")
    })

    void loadPublicContent()

    void (async () => {
      try {
        const { accessToken } = await refresh()

        if (!active) return

        setAccessToken(accessToken)

        const { user: restoredUser } = await getMe()

        if (!active) return

        setUser(restoredUser)

        setAuthStatus("signedIn")

        await loadProtectedData()
      } catch {
        if (!active) return

        setAccessToken(null)

        setUser(null)

        setAuthStatus("signedOut")
      }
    })()

    return () => {
      active = false

      setSessionExpiredHandler(() => undefined)
    }
  }, [loadPublicContent, loadProtectedData])

  const handleAuth = async (mode: "login" | "register", input: AuthInput) => {
    const result =
      mode === "login"
        ? await login({ email: input.email, password: input.password })
        : await register(input)

    setAccessToken(result.accessToken)

    setUser(result.user)

    setAuthStatus("signedIn")

    setView("home")

    await loadProtectedData()
  }

  const handleLogout = async () => {
    try {
      await logout()
    } catch (error) {
      setProtectedError(getErrorMessage(error))
    } finally {
      setAccessToken(null)

      setUser(null)

      setGameState(null)

      setGardenDiscoveries([])

      setAuthStatus("signedOut")

      setView("home")
    }
  }

  const importLegacyProgress = async () => {
    if (!legacyProgress) return

    setImporting(true)

    setLegacyMessage("")

    try {
      const nextState = await importProgress(readLegacyLevels(legacyProgress))

      setGameState(nextState)

      localStorage.removeItem("herbverse_state")

      setLegacyProgress(null)

      setLegacyMessage("Legacy progress imported successfully.")
      await loadProtectedData()
    } catch (error) {
      setLegacyMessage(getErrorMessage(error))
    } finally {
      setImporting(false)
    }
  }

  const dismissLegacyProgress = () => {
    localStorage.removeItem("herbverse_state")

    setLegacyProgress(null)

    setLegacyMessage("")
  }

  const enterLevel = (id: number) => {
    setCurrentLevel(id)

    setView("leveldetail")
  }

  const navigate = (nextView: View) => {
    if (
      ["levelquest", "leveldetail", "garden", "progress"].includes(nextView) &&
      !user
    ) {
      setView("auth")

      return
    }

    setView(nextView)
  }

  const completionPct = gameState?.completionPct ?? 0

  const totalStars = gameState?.totalStars ?? 0

  const rank = gameState?.rank ?? "Seedling"

  const currentLevelState = gameState?.levels.find(
    (level) => level.id === currentLevel,
  )

  let screen = null

  if (authStatus === "loading") {
    screen = <StatusMessage message="Restoring your HerbVerse session…" />
  } else if (view === "auth") {
    screen = (
      <Auth
        onSubmit={handleAuth}
        onThemeToggle={() => setDark((value) => !value)}
        dark={dark}
      />
    )
  } else if (
    ["levelquest", "leveldetail", "garden", "progress"].includes(view) &&
    !user
  ) {
    screen = (
      <StatusMessage
        message="Sign in to access your saved game and continue."
        onRetry={() => setView("auth")}
      />
    )
  } else if (user && protectedLoading && !gameState) {
    screen = <StatusMessage message="Loading your saved progress…" />
  } else if (user && protectedError && !gameState) {
    screen = (
      <StatusMessage
        message={protectedError}
        onRetry={() => void loadProtectedData()}
      />
    )
  } else if (view === "home") {
    screen = (
      <Home
        onEnterQuest={() => navigate("levelquest")}
        onEnterGarden={() => navigate("garden")}
        completedCount={gameState?.plantsDiscovered ?? 0}
        totalStars={totalStars}
        completionPct={completionPct}
        rank={rank}
      />
    )
  } else if (view === "levelquest") {
    if (contentLoading && !plants)
      screen = <StatusMessage message="Loading plant collection…" />
    else if (contentError && !plants)
      screen = (
        <StatusMessage
          message={contentError}
          onRetry={() => void loadPublicContent()}
        />
      )
    else if (gameState && plants)
      screen = (
        <LevelQuest
          levels={gameState.levels}
          plants={plants}
          onEnterLevel={enterLevel}
          completionPct={completionPct}
        />
      )
  } else if (view === "leveldetail" && gameState && currentLevelState) {
    screen = (
      <LevelDetail
        levelId={currentLevel}
        onComplete={() => void loadProtectedData()}
        onBack={() => navigate("levelquest")}
      />
    )
  } else if (view === "garden") {
    if (contentLoading && !gardenPlants)
      screen = <StatusMessage message="Growing the virtual garden…" />
    else if (contentError && !gardenPlants)
      screen = (
        <StatusMessage
          message={contentError}
          onRetry={() => void loadPublicContent()}
        />
      )
    else if (gameState && gardenPlants)
      screen = (
        <VirtualGarden
          dark={dark}
          onNavigate={navigate}
          onToggleTheme={() => setDark((value) => !value)}
          onEnterLevel={enterLevel}
          onDiscovery={async (plantId) => {
            await discoverGardenPlant(plantId)

            const [nextState, nextAchievements, nextDiscoveries] =
              await Promise.all([
                getGameState(),
                getAchievements(),
                getGardenDiscoveries(),
              ])

            setGameState(nextState)

            setAchievements(nextAchievements)

            setGardenDiscoveries(nextDiscoveries)
          }}
          gardenPlants={gardenPlants}
          gardenDiscoveries={gardenDiscoveries}
        />
      )
  } else if (view === "progress" && gameState) {
    if (contentLoading && !plants)
      screen = <StatusMessage message="Loading your progress gallery…" />
    else if (contentError && !plants)
      screen = (
        <StatusMessage
          message={contentError}
          onRetry={() => void loadPublicContent()}
        />
      )
    else if (plants)
      screen = (
        <Progress
          gameState={gameState}
          plants={plants}
          achievements={achievements}
        />
      )
  }

  return (
    <div
      style={{
        minHeight: "100vh",
        background: "var(--bg)",
        color: "var(--text)",
        fontFamily: "Inter, sans-serif",
        position: "relative",
      }}
    >
      {view !== "garden" && (
        <Navigation
          currentView={view}
          onNavigate={navigate}
          dark={dark}
          onToggleTheme={() => setDark((value) => !value)}
          totalStars={totalStars}
          rank={rank}
          user={user}
          onAuth={() => navigate("auth")}
          onLogout={() => void handleLogout()}
        />
      )}
      {user && legacyProgress && view !== "auth" && view !== "garden" && (
        <aside
          style={{
            margin: "88px 24px 0",
            padding: "14px 18px",
            background: "var(--card)",
            border: "1px solid var(--border2)",
            borderRadius: "14px",
            display: "flex",
            alignItems: "center",
            gap: "12px",
            flexWrap: "wrap",
          }}
        >
          <span style={{ flex: 1, minWidth: "220px", color: "var(--text2)" }}>
            {legacyMessage ||
              "Saved local progress is available to import into your account."}
          </span>
          <button
            className="btn-primary"
            disabled={importing}
            onClick={() => void importLegacyProgress()}
            style={{ padding: "9px 14px", borderRadius: "9px" }}
          >
            {importing ? "Importing…" : "Import progress"}
          </button>
          <button
            className="btn-ghost"
            onClick={dismissLegacyProgress}
            style={{ padding: "9px 14px", borderRadius: "9px" }}
          >
            Clear legacy save
          </button>
        </aside>
      )}
      <main
        style={{
          paddingTop:
            view !== "garden" && !(user && legacyProgress) ? "72px" : 0,
        }}
      >
        {user && protectedError && gameState && view !== "auth" && (
          <div
            role="alert"
            style={{
              margin: "16px 24px",
              padding: "12px 16px",
              background: "var(--card)",
              border: "1px solid var(--border2)",
              borderRadius: "12px",
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              gap: "12px",
              color: "var(--text2)",
            }}
          >
            <span>{protectedError}</span>
            <button
              className="btn-primary"
              onClick={() => void loadProtectedData()}
              style={{ padding: "8px 12px", borderRadius: "8px" }}
            >
              Retry
            </button>
          </div>
        )}
        {contentError &&
          view !== "auth" &&
          ["levelquest", "progress", "garden"].includes(view) && (
            <div
              role="alert"
              style={{
                margin: "16px 24px",
                padding: "12px 16px",
                background: "var(--card)",
                border: "1px solid var(--border2)",
                borderRadius: "12px",
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                gap: "12px",
                color: "var(--text2)",
              }}
            >
              <span>{contentError}</span>
              <button
                className="btn-primary"
                onClick={() => void loadPublicContent()}
                style={{ padding: "8px 12px", borderRadius: "8px" }}
              >
                Retry
              </button>
            </div>
          )}
        {screen}
      </main>
    </div>
  )
}
