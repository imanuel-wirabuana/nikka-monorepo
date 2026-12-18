import { useState, type FormEvent } from "react"
import { Alert } from "@workspace/hairline/components/alert"
import { Button } from "@workspace/hairline/components/button"
import { Input } from "@workspace/hairline/components/input"
import { PasswordInput } from "@workspace/hairline/components/password-input"
import { SegmentedControl } from "@workspace/hairline/components/segmented-control"

import { useAuth } from "./auth-provider"

export interface AuthCardProps {
  appName: string
}

export function AuthCard({ appName }: AuthCardProps) {
  const { signIn, signUp } = useAuth()
  const [mode, setMode] = useState<"signin" | "signup">("signin")
  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [submitting, setSubmitting] = useState(false)
  const [errorMessage, setErrorMessage] = useState<string | null>(null)
  const [infoMessage, setInfoMessage] = useState<string | null>(null)

  const handleModeChange = (next: string) => {
    if (next === "signin" || next === "signup") {
      setMode(next)
      setErrorMessage(null)
      setInfoMessage(null)
    }
  }

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setErrorMessage(null)
    setInfoMessage(null)
    setSubmitting(true)

    try {
      const trimmedEmail = email.trim()
      if (mode === "signin") {
        const { error } = await signIn(trimmedEmail, password)
        if (error) {
          setErrorMessage(error.message)
        }
      } else {
        const { error, needsEmailConfirmation } = await signUp(
          trimmedEmail,
          password
        )
        if (error) {
          setErrorMessage(error.message)
        } else if (needsEmailConfirmation) {
          setInfoMessage(
            "Check your email for a confirmation link to finish signing up."
          )
        }
      }
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="w-full max-w-sm rounded-2xl border border-border bg-card p-6 shadow-xs">
      <div className="mb-5 space-y-1">
        <h1 className="text-base font-medium tracking-tight text-foreground">
          {appName}
        </h1>
        <p className="text-sm text-muted-foreground">
          Sign in or create an account to continue.
        </p>
      </div>

      <SegmentedControl
        label="Authentication mode"
        value={mode}
        onValueChange={handleModeChange}
        block
        className="mb-5"
        options={[
          { value: "signin", label: "Sign In" },
          { value: "signup", label: "Sign Up" },
        ]}
      />

      <form onSubmit={handleSubmit} className="flex flex-col gap-3.5">
        <Input
          id="auth-email"
          label="Email"
          type="email"
          autoComplete="email"
          placeholder="you@example.com"
          value={email}
          onValueChange={setEmail}
          disabled={submitting}
          clearable
          required
        />

        <PasswordInput
          id="auth-password"
          label="Password"
          autoComplete={
            mode === "signin" ? "current-password" : "new-password"
          }
          placeholder="••••••••"
          minLength={6}
          value={password}
          onValueChange={setPassword}
          strength={mode === "signup"}
          disabled={submitting}
          required
        />

        {errorMessage && (
          <Alert tone="danger" title={errorMessage} />
        )}

        {infoMessage && (
          <Alert tone="info" title={infoMessage} />
        )}

        <Button
          type="submit"
          variant="primary"
          loading={submitting}
          className="mt-1 w-full"
        >
          {mode === "signin" ? "Sign In" : "Create Account"}
        </Button>
      </form>
    </div>
  )
}
