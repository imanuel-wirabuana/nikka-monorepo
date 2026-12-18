import { supabase } from "@/lib/supabase"

export interface UserMetadataRow {
  id: number
  user_id: string | null
  metadata: unknown
  deleted_at: string | null
}

export const userMetadataKeys = {
  all: ["user-metadata"] as const,
  isAdmin: (userId: string | null) =>
    [...userMetadataKeys.all, "is-admin", userId] as const,
}

export function isAdminRow(
  row: Partial<UserMetadataRow> | null | undefined
): boolean {
  if (!row || row.deleted_at != null) {
    return false
  }

  const metadata = row.metadata
  if (typeof metadata !== "object" || metadata === null) {
    return false
  }

  return (metadata as Record<string, unknown>).role === "admin"
}

export async function fetchIsAdmin(userId: string): Promise<boolean> {
  const { data, error } = await supabase
    .from("user_metadatas")
    .select("id, user_id, metadata, deleted_at")
    .eq("user_id", userId)
    .is("deleted_at", null)
    .maybeSingle<UserMetadataRow>()

  if (error) {
    throw new Error(error.message)
  }

  return isAdminRow(data)
}

export function subscribeAdminRole(
  userId: string,
  onRoleChange: (isAdmin: boolean) => void
): () => void {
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
        if (payload.eventType === "DELETE") {
          onRoleChange(false)
          return
        }
        onRoleChange(isAdminRow(payload.new as Partial<UserMetadataRow>))
      }
    )
    .subscribe()

  return () => {
    void supabase.removeChannel(channel)
  }
}
