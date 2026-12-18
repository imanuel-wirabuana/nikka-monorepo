import { useEffect, type ReactNode } from "react"
import { useAuth } from "@workspace/auth"
import { Island, useIsland, useIslandActions } from "@workspace/ui/lib/island"

import { ConfirmationActivity } from "./activities/confirmation-activity"
import { DailyRoutineActivity } from "./activities/daily-routine-activity"
import { IdleActivity } from "./activities/idle-activity"
import { OperationActivity } from "./activities/operation-activity"
import { useConfirmationStore } from "./stores/use-confirmation-store"
import { useDailyRoutineStore } from "./stores/use-daily-routine-store"
import { useIslandStore } from "./stores/use-island-store"
import { useOperationStore } from "./stores/use-operation-store"

export interface IslandStoreBridgeProps {
  /** Only mount the Dynamic Island when a user is authenticated. Defaults to `true`. */
  requireAuth?: boolean
  children?: ReactNode
}

function resetAuthenticatedIslandStores() {
  useDailyRoutineStore.getState().end()
  useOperationStore.getState().clearAll()
  const confirmation = useConfirmationStore.getState()
  if (confirmation.active && !confirmation.allowUnauthenticated) {
    confirmation.dismiss()
  }
}

function IslandBridgeInner({
  includeAuthenticatedActivities = true,
  children,
}: {
  includeAuthenticatedActivities?: boolean
  children?: ReactNode
}) {
  const actions = useIslandActions()
  const island = useIsland()

  useEffect(() => {
    const { registerApi, unregisterApi } = useIslandStore.getState()
    registerApi(actions)
    return () => unregisterApi()
  }, [actions])

  useEffect(() => {
    useIslandStore.getState().syncSnapshot(
      island.presentation,
      island.activities.map((activity) => activity.id)
    )
  }, [island.presentation, island.activities])

  return (
    <>
      <Island placement="viewport" />
      {includeAuthenticatedActivities ? (
        <>
          <IdleActivity />
          <DailyRoutineActivity />
          <OperationActivity />
        </>
      ) : null}
      <ConfirmationActivity />
      {includeAuthenticatedActivities ? children : null}
    </>
  )
}

function AuthGuardedIslandBridge({ children }: { children?: ReactNode }) {
  const { user, loading } = useAuth()
  const hasPublicConfirmation = useConfirmationStore(
    (state) => state.active && state.allowUnauthenticated
  )
  const isAuthenticated = !loading && Boolean(user)

  useEffect(() => {
    if (!loading && !user) {
      resetAuthenticatedIslandStores()
    }
  }, [loading, user])

  if (!isAuthenticated) {
    if (!hasPublicConfirmation) {
      return null
    }
    return <IslandBridgeInner includeAuthenticatedActivities={false} />
  }

  return <IslandBridgeInner>{children}</IslandBridgeInner>
}

export function IslandStoreBridge({
  requireAuth = true,
  children,
}: IslandStoreBridgeProps) {
  if (requireAuth) {
    return <AuthGuardedIslandBridge>{children}</AuthGuardedIslandBridge>
  }

  return <IslandBridgeInner>{children}</IslandBridgeInner>
}
