import type { View } from "../App"
import type { User } from "../types/api"

interface Props {
  currentView: View
  onNavigate: (v: View) => void
  dark: boolean
  onToggleTheme: () => void
  totalStars: number
  rank: string
  user: User | null
  onAuth: () => void
  onLogout: () => void
}

interface NavItem {
  label: string
  view: View
  icon: string
}

export default function Navigation({
  currentView,
  onNavigate,
  dark,
  onToggleTheme,
  totalStars,
  rank,
  user,
  onAuth,
  onLogout,
}: Props) {
  const navItems: NavItem[] = [
    { label: "Home", view: "home", icon: "⌂" },
    { label: "Level Quest", view: "levelquest", icon: "⬡" },
    { label: "Virtual Garden", view: "garden", icon: "🌿" },
    { label: "Progress", view: "progress", icon: "◈" },
  ]

  return (
    <nav
      style={{
        position: "fixed",
        top: 0,
        left: 0,
        right: 0,
        height: "72px",
        background: "var(--bg2)",
        backdropFilter: "blur(24px)",
        WebkitBackdropFilter: "blur(24px)",
        borderBottom: "1px solid var(--border)",
        zIndex: 1000,
        display: "flex",
        alignItems: "center",
        padding: "0 40px",
        gap: "0",
      }}
    >
      {/* Logo */}
      <button
        onClick={() => onNavigate("home")}
        style={{
          display: "flex",
          alignItems: "center",
          gap: "10px",
          background: "none",
          border: "none",
          cursor: "pointer",
          padding: 0,
          marginRight: "48px",
        }}
      >
        <div
          style={{
            width: "36px",
            height: "36px",
            background:
              "linear-gradient(135deg, var(--green-dim), var(--green))",
            borderRadius: "10px",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            fontSize: "18px",
            boxShadow: "var(--glow)",
          }}
        >
          🌿
        </div>
        <span
          style={{
            fontFamily: "Manrope, sans-serif",
            fontWeight: 800,
            fontSize: "1.25rem",
            letterSpacing: "0.08em",
            background:
              "linear-gradient(135deg, var(--green) 0%, #9effd4 60%, var(--gold2) 100%)",
            WebkitBackgroundClip: "text",
            WebkitTextFillColor: "transparent",
            backgroundClip: "text",
          }}
        >
          HERBVERSE
        </span>
      </button>

      {/* Nav links */}
      <div
        style={{ display: "flex", alignItems: "center", gap: "8px", flex: 1 }}
      >
        {navItems.map((item) => (
          <button
            key={item.view}
            onClick={() => onNavigate(item.view)}
            style={{
              display: "flex",
              alignItems: "center",
              gap: "6px",
              padding: "8px 16px",
              background: currentView === item.view ? "var(--glass)" : "none",
              border:
                currentView === item.view
                  ? "1px solid var(--border2)"
                  : "1px solid transparent",
              borderRadius: "10px",
              cursor: "pointer",
              color:
                currentView === item.view ? "var(--green)" : "var(--text2)",
              fontFamily: "Manrope, sans-serif",
              fontWeight: 500,
              fontSize: "0.875rem",
              letterSpacing: "0.02em",
              transition: "all 0.2s ease",
            }}
            onMouseEnter={(e) => {
              if (currentView !== item.view) {
                ;(e.currentTarget as HTMLButtonElement).style.color =
                  "var(--text)"
                ;(e.currentTarget as HTMLButtonElement).style.background =
                  "var(--glass)"
              }
            }}
            onMouseLeave={(e) => {
              if (currentView !== item.view) {
                ;(e.currentTarget as HTMLButtonElement).style.color =
                  "var(--text2)"
                ;(e.currentTarget as HTMLButtonElement).style.background =
                  "none"
              }
            }}
          >
            <span style={{ fontSize: "12px" }}>{item.icon}</span>
            {item.label}
          </button>
        ))}
      </div>

      {/* Right side: rank + stars + theme toggle */}
      <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
        {user ? (
          <>
            <span
              style={{
                color: "var(--text2)",
                fontSize: "0.8rem",
                maxWidth: "130px",
                overflow: "hidden",
                textOverflow: "ellipsis",
                whiteSpace: "nowrap",
              }}
            >
              {user.displayName}
            </span>
            <button
              onClick={onLogout}
              className="btn-ghost"
              style={{
                padding: "7px 10px",
                borderRadius: "9px",
                fontSize: "0.8rem",
              }}
            >
              Sign out
            </button>
          </>
        ) : (
          <button
            onClick={onAuth}
            className="btn-ghost"
            style={{
              padding: "7px 10px",
              borderRadius: "9px",
              fontSize: "0.8rem",
            }}
          >
            Sign in
          </button>
        )}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: "8px",
            padding: "6px 14px",
            background: "var(--glass)",
            border: "1px solid var(--border)",
            borderRadius: "999px",
          }}
        >
          <span style={{ color: "var(--gold2)", fontSize: "13px" }}>⭐</span>
          <span
            style={{
              fontFamily: "Manrope, sans-serif",
              fontWeight: 600,
              fontSize: "0.8rem",
              color: "var(--text2)",
            }}
          >
            {totalStars}
          </span>
          <div
            style={{
              width: "1px",
              height: "14px",
              background: "var(--border2)",
            }}
          />
          <span
            style={{
              color: "var(--green)",
              fontFamily: "Manrope, sans-serif",
              fontWeight: 600,
              fontSize: "0.78rem",
            }}
          >
            {rank}
          </span>
        </div>

        {/* Theme toggle */}
        <button
          onClick={onToggleTheme}
          aria-label={dark ? "Switch to light theme" : "Switch to dark theme"}
          title={dark ? "Switch to Light Mode" : "Switch to Dark Mode"}
          style={{
            width: "42px",
            height: "24px",
            background: dark ? "var(--green-dim)" : "var(--bg3)",
            border: "1px solid var(--border2)",
            borderRadius: "999px",
            cursor: "pointer",
            position: "relative",
            transition: "all 0.3s ease",
            flexShrink: 0,
          }}
        >
          <div
            style={{
              position: "absolute",
              top: "3px",
              left: dark ? "20px" : "3px",
              width: "16px",
              height: "16px",
              background: dark ? "var(--green)" : "var(--gold2)",
              borderRadius: "50%",
              transition: "all 0.3s ease",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              fontSize: "9px",
            }}
          >
            {dark ? "🌙" : "☀️"}
          </div>
        </button>
      </div>
    </nav>
  )
}
