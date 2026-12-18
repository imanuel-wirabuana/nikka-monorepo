import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react"
import type {
  AuthError,
  Session,
  SupabaseClient,
  User,
} from "@supabase/supabase-js"

import {
  getAuthSession,
  signInWithEmail,
  signOutSession,
  signUpWithEmail,
  subscribeAuthSession,
  type AuthServiceResult,
} from "./services/auth.service"

export type AuthResult = AuthServiceResult

export interface AuthContextValue {
  session: Session | null
  user: User | null
  loading: boolean
  signIn: (email: string, password: string) => Promise<AuthResult>
  signUp: (email: string, password: string) => Promise<AuthResult>
  signOut: () => Promise<{ error: AuthError | null }>
}

const AuthContext = createContext<AuthContextValue | null>(null)

export interface AuthProviderProps {
  client: SupabaseClient
  children: ReactNode
}

export function AuthProvider({ client, children }: AuthProviderProps) {
  const [session, setSession] = useState<Session | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let mounted = true

    void getAuthSession(client).then((initialSession) => {
      if (!mounted) return
      setSession(initialSession)
      setLoading(false)
    })

    const unsubscribe = subscribeAuthSession(client, (nextSession) => {
      if (!mounted) return
      setSession(nextSession)
      setLoading(false)
    })

    return () => {
      mounted = false
      unsubscribe()
    }
  }, [client])

  const signIn = useCallback(
    (email: string, password: string) => signInWithEmail(client, email, password),
    [client]
  )

  const signUp = useCallback(
    (email: string, password: string) => signUpWithEmail(client, email, password),
    [client]
  )

  const signOut = useCallback(() => signOutSession(client), [client])

  const value = useMemo<AuthContextValue>(
    () => ({
      session,
      user: session?.user ?? null,
      loading,
      signIn,
      signUp,
      signOut,
    }),
    [session, loading, signIn, signUp, signOut]
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext)
  if (!ctx) {
    throw new Error("useAuth must be used within an AuthProvider")
  }
  return ctx
}
