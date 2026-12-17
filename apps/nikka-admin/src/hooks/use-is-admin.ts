import { useEffect, useState } from "react"

import { supabase } from "@/lib/supabase"

interface UserMetadataRow {
  id: number
  user_id: string | null
  metadata: unknown
  deleted_at: string | null
}

interface ResolvedRoleState {
  userId: string
  isAdmin: boolean
  error: string | null
}

function isAdminRow(row: Partial<UserMetadataRow> | null | undefined): boolean {
  if (!row || row.deleted_at != null) {
    return false
  }

  const metadata = row.metadata
  if (typeof metadata !== "object" || metadata === null) {
    return false
  }

  return (metadata as Record<string, unknown>).role === "admin"
}

export interface UseIsAdminResult {
  isAdmin: boolean
  loading: boolean
  error: string | null
}

export function useIsAdmin(userId: string | null): UseIsAdminResult {
  const [resolved, setResolved] = useState<ResolvedRoleState | null>(null)

  useEffect(() => {
    if (!userId) {
      return
    }

    let active = true

    supabase
      .from("user_metadatas")
      .select("id, user_id, metadata, deleted_at")
      .eq("user_id", userId)
      .is("deleted_at", null)
      .maybeSingle<UserMetadataRow>()
      .then(({ data, error }) => {
        if (!active) return
        if (error) {
          setResolved({ userId, isAdmin: false, error: error.message })
          return
        }
        setResolved({ userId, isAdmin: isAdminRow(data), error: null })
      })

    const channel = supabase
      .channel(`user-metadata:${userId}`)
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "user_metadatas",
          filter: `user_id=eq.${userId}`,
        },
        (payload) => {
          if (!active) return
          if (payload.eventType === "DELETE") {
            setResolved({ userId, isAdmin: false, error: null })
            return
          }
          setResolved({
            userId,
            isAdmin: isAdminRow(payload.new as Partial<UserMetadataRow>),
            error: null,
          })
        }
      )
      .subscribe()

    return () => {
      active = false
      void supabase.removeChannel(channel)
    }
  }, [userId])

  if (!userId) {
    return { isAdmin: false, loading: false, error: null }
  }

  if (!resolved || resolved.userId !== userId) {
    return { isAdmin: false, loading: true, error: null }
  }

  return {
    isAdmin: resolved.isAdmin,
    loading: false,
    error: resolved.error,
  }
}
