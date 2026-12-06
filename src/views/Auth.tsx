import { useState, type FormEvent } from "react"

import { ApiError, getErrorMessage } from "../api/client"
import type { AuthInput } from "../types/api"

interface Props {
  onSubmit: (mode: "login" | "register", input: AuthInput) => Promise<void>

  onThemeToggle: () => void

  dark: boolean
}

export default function Auth({ onSubmit, onThemeToggle, dark }: Props) {
  const [mode, setMode] = useState<"login" | "register">("login")

  const [email, setEmail] = useState("")

  const [password, setPassword] = useState("")

  const [displayName, setDisplayName] = useState("")

  const [loading, setLoading] = useState(false)

  const [error, setError] = useState("")

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()

    setLoading(true)

    setError("")

    try {
      await onSubmit(mode, { email, password, displayName })
    } catch (reason) {
      if (reason instanceof ApiError && reason.code === "EMAIL_TAKEN")
        setMode("login")

      setError(getErrorMessage(reason))
    } finally {
      setLoading(false)
    }
  }

  const inputStyle = {
    width: "100%",

    boxSizing: "border-box" as const,

    padding: "13px 15px",

    color: "var(--text)",

    background: "var(--bg3)",

    border: "1px solid var(--border2)",

    borderRadius: "12px",

    font: "inherit",
  }

  return (
    <div
      style={{
        minHeight: "calc(100vh - 72px)",
        display: "grid",
        placeItems: "center",
        padding: "40px 20px",
        background: "var(--bg)",
      }}
    >
      <form
        onSubmit={handleSubmit}
        style={{
          width: "100%",
          maxWidth: "440px",
          padding: "36px",
          background: "var(--card)",
          border: "1px solid var(--border)",
          borderRadius: "22px",
          boxShadow: "var(--shadow)",
        }}
      >
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
          }}
        >
          <div>
            <div
              style={{
                color: "var(--green)",
                fontSize: "0.75rem",
                fontWeight: 700,
                letterSpacing: "0.12em",
              }}
            >
              HERBVERSE ACCOUNT
            </div>
            <h1
              style={{
                fontFamily: "Manrope, sans-serif",
                margin: "10px 0 6px",
                fontSize: "2rem",
              }}
            >
              {mode === "login" ? "Welcome back" : "Join HerbVerse"}
            </h1>
          </div>
          <button
            type="button"
            className="btn-ghost"
            onClick={onThemeToggle}
            aria-label={dark ? "Switch to light theme" : "Switch to dark theme"}
            style={{ borderRadius: "10px", padding: "8px 10px" }}
          >
            {dark ? "☀️" : "🌙"}
          </button>
        </div>
        <p
          style={{ color: "var(--text2)", lineHeight: 1.6, margin: "0 0 24px" }}
        >
          Sign in to save your progress and continue your botanical journey.
        </p>

        {mode === "register" && (
          <label
            style={{
              display: "block",
              marginBottom: "16px",
              color: "var(--text2)",
              fontSize: "0.85rem",
            }}
          >
            Display name
            <input
              autoComplete="name"
              required
              minLength={2}
              maxLength={40}
              value={displayName}
              onChange={(event) => setDisplayName(event.target.value)}
              style={{ ...inputStyle, marginTop: "7px" }}
            />
          </label>
        )}
        <label
          style={{
            display: "block",
            marginBottom: "16px",
            color: "var(--text2)",
            fontSize: "0.85rem",
          }}
        >
          Email
          <input
            type="email"
            autoComplete="email"
            required
            maxLength={254}
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            style={{ ...inputStyle, marginTop: "7px" }}
          />
        </label>
        <label
          style={{
            display: "block",
            marginBottom: "20px",
            color: "var(--text2)",
            fontSize: "0.85rem",
          }}
        >
          Password
          <input
            type="password"
            autoComplete={
              mode === "login" ? "current-password" : "new-password"
            }
            required
            minLength={mode === "register" ? 10 : 1}
            maxLength={128}
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            style={{ ...inputStyle, marginTop: "7px" }}
          />
          {mode === "register" && (
            <span
              style={{
                display: "block",
                marginTop: "6px",
                color: "var(--text3)",
                fontSize: "0.75rem",
              }}
            >
              Use at least 10 characters.
            </span>
          )}
        </label>
        {error && (
          <div
            role="alert"
            style={{
              color: "#dc6060",
              marginBottom: "16px",
              fontSize: "0.88rem",
            }}
          >
            {error}
          </div>
        )}
        <button
          type="submit"
          className="btn-primary"
          disabled={loading}
          style={{
            width: "100%",
            padding: "14px",
            borderRadius: "12px",
            fontSize: "0.95rem",
            opacity: loading ? 0.7 : 1,
          }}
        >
          {loading
            ? "Please wait…"
            : mode === "login"
              ? "Sign in"
              : "Create account"}
        </button>
        <div
          style={{
            marginTop: "22px",
            textAlign: "center",
            color: "var(--text3)",
            fontSize: "0.85rem",
          }}
        >
          {mode === "login" ? "New to HerbVerse?" : "Already have an account?"}{" "}
          <button
            type="button"
            onClick={() => {
              setError("")
              setMode(mode === "login" ? "register" : "login")
            }}
            style={{
              color: "var(--green)",
              border: 0,
              background: "none",
              cursor: "pointer",
              font: "inherit",
              fontWeight: 700,
            }}
          >
            {mode === "login" ? "Create account" : "Sign in"}
          </button>
        </div>
      </form>
    </div>
  )
}
