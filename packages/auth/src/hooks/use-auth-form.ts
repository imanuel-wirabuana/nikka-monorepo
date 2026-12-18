import { useState, type FormEvent } from "react"
import { useMutation } from "@tanstack/react-query"

import { useAuth } from "../auth-provider"

export type AuthFormMode = "signin" | "signup"

interface AuthSubmitPayload {
  mode: AuthFormMode
  email: string
  password: string
}

export function useAuthForm() {
  const { signIn, signUp } = useAuth()
  const [mode, setMode] = useState<AuthFormMode>("signin")
  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [errorMessage, setErrorMessage] = useState<string | null>(null)
  const [infoMessage, setInfoMessage] = useState<string | null>(null)

  const authMutation = useMutation({
    mutationFn: async (payload: AuthSubmitPayload) => {
      const trimmedEmail = payload.email.trim()
      if (payload.mode === "signin") {
        return signIn(trimmedEmail, payload.password)
      }
      return signUp(trimmedEmail, payload.password)
    },
    onMutate: () => {
      setErrorMessage(null)
      setInfoMessage(null)
    },
    onSuccess: (result, variables) => {
      if (result.error) {
        setErrorMessage(result.error.message)
        return
      }
      if (variables.mode === "signup" && result.needsEmailConfirmation) {
        setInfoMessage(
          "Check your email for a confirmation link to finish signing up."
        )
      }
    },
    onError: (error) => {
      setErrorMessage(
        error instanceof Error ? error.message : "Authentication failed."
      )
    },
  })

  const handleModeChange = (next: string) => {
    if (next === "signin" || next === "signup") {
      setMode(next)
      setErrorMessage(null)
      setInfoMessage(null)
    }
  }

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    authMutation.mutate({ mode, email, password })
  }

  return {
    mode,
    email,
    password,
    submitting: authMutation.isPending,
    errorMessage,
    infoMessage,
    setEmail,
    setPassword,
    handleModeChange,
    handleSubmit,
  }
}
