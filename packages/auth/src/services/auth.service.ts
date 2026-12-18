import type {
  AuthError,
  Session,
  SupabaseClient,
} from "@supabase/supabase-js"

export interface AuthServiceResult {
  error: AuthError | null
  needsEmailConfirmation?: boolean
}

export async function getAuthSession(
  client: SupabaseClient
): Promise<Session | null> {
  const { data } = await client.auth.getSession()
  return data.session
}

export function subscribeAuthSession(
  client: SupabaseClient,
  onSessionChange: (session: Session | null) => void
): () => void {
  const {
    data: { subscription },
  } = client.auth.onAuthStateChange((_event, nextSession) => {
    onSessionChange(nextSession)
  })

  return () => {
    subscription.unsubscribe()
  }
}

export async function signInWithEmail(
  client: SupabaseClient,
  email: string,
  password: string
): Promise<AuthServiceResult> {
  const { error } = await client.auth.signInWithPassword({
    email,
    password,
  })
  return { error }
}

export async function signUpWithEmail(
  client: SupabaseClient,
  email: string,
  password: string
): Promise<AuthServiceResult> {
  const { data, error } = await client.auth.signUp({
    email,
    password,
  })
  return {
    error,
    needsEmailConfirmation: !error && !data.session,
  }
}

export async function signOutSession(
  client: SupabaseClient
): Promise<{ error: AuthError | null }> {
  const { error } = await client.auth.signOut()
  return { error }
}
