import { useMutation, useQueryClient } from "@tanstack/react-query"
import {
  confirmAction,
  notifyOperation,
  runOperation,
} from "@workspace/island"
import type { RoutineFormValues } from "@workspace/render"

import { useNavStore } from "@/stores/use-nav-store"

import {
  createManualRoutineRun,
  createUserRoutine,
  deleteUserRoutine,
  recordRoutineRunAction,
  updateUserRoutine,
} from "../services/routines.service"
import { useRoutineWorkspaceStore } from "../stores/use-routine-workspace-store"
import {
  routineQueryKeys,
  type CreateRoutinePayload,
  type RoutineRow,
  type RoutineRunRow,
  type UpdateRoutinePayload,
} from "../types"

export function useCreateRoutineMutation(userId: string) {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async (payload: Omit<CreateRoutinePayload, "user_id">) => {
      if (!payload.name.trim()) {
        throw new Error("Routine name is required.")
      }
      return runOperation<RoutineRow>({
        title: payload.name.trim(),
        loadingMessage: "Creating routine...",
        successMessage: "Routine created",
        errorMessage: (error) =>
          error instanceof Error ? error.message : "Could not create routine",
        run: () => createUserRoutine({ ...payload, user_id: userId }),
      })
    },
    onSuccess: (created) => {
      void queryClient.invalidateQueries({
        queryKey: routineQueryKeys.list(userId),
      })
      const workspace = useRoutineWorkspaceStore.getState()
      workspace.closeModuleSheet()
      workspace.openRoutineSheet(created.id, "today")
      useNavStore.getState().setActiveTab("my-routine")
    },
  })
}

export function useUpdateRoutineMutation(userId: string) {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async ({
      id,
      name,
      patch,
    }: {
      id: number
      name: string
      patch: UpdateRoutinePayload
    }) => {
      return runOperation<RoutineRow>({
        title: name,
        loadingMessage: "Saving routine...",
        successMessage: "Routine updated",
        errorMessage: (error) =>
          error instanceof Error ? error.message : "Could not update routine",
        run: () => updateUserRoutine(id, patch),
      })
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({
        queryKey: routineQueryKeys.list(userId),
      })
    },
  })
}

export function useDeleteRoutineMutation(userId: string) {
  const queryClient = useQueryClient()

  const mutation = useMutation({
    mutationFn: async (routine: Pick<RoutineRow, "id" | "name">) => {
      await runOperation({
        title: routine.name,
        loadingMessage: "Deleting routine...",
        successMessage: "Routine deleted",
        errorMessage: (error) =>
          error instanceof Error ? error.message : "Could not delete routine",
        run: () => deleteUserRoutine(routine.id),
      })
      return routine.id
    },
    onSuccess: (deletedId) => {
      const store = useRoutineWorkspaceStore.getState()
      if (store.selectedRoutineId === deletedId) {
        store.closeRoutineSheet()
      }
      void queryClient.invalidateQueries({
        queryKey: routineQueryKeys.list(userId),
      })
    },
  })

  const requestDelete = (routine: Pick<RoutineRow, "id" | "name">) => {
    void confirmAction({
      title: `Delete "${routine.name}"?`,
      description:
        "This removes the routine and all of its daily run history.",
      confirmLabel: "Delete Routine",
      cancelLabel: "Keep",
      variant: "destructive",
      confirmedMessage: "Routine deleted",
      onConfirm: async () => {
        await mutation.mutateAsync(routine)
      },
    })
  }

  return { ...mutation, requestDelete }
}

export function useQueueManualRunMutation(userId: string, runDate: string) {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async ({
      routine,
      inputSnapshot,
    }: {
      routine: RoutineRow
      inputSnapshot: RoutineFormValues
    }) => {
      return runOperation<RoutineRunRow>({
        title: routine.name,
        loadingMessage: "Getting today's entry ready...",
        successMessage: "Queued for today",
        errorMessage: (error) =>
          error instanceof Error ? error.message : "Could not start routine",
        run: () =>
          createManualRoutineRun({
            routineId: routine.id,
            userId,
            runDate,
            inputSnapshot,
          }),
      })
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({
        queryKey: routineQueryKeys.runsByDate(userId, runDate),
      })
    },
  })
}

export function useRecordRunActionMutation(userId: string, runDate: string) {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async ({
      run,
      actionName,
      payload,
    }: {
      run: RoutineRunRow
      actionName: string
      payload: Record<string, unknown>
    }) => {
      const updated = await recordRoutineRunAction({
        run,
        actionName,
        payload,
      })

      if (actionName === "mark_complete") {
        notifyOperation({
          title: "Marked as done",
          status: "success",
          autoDismissMs: 2200,
        })
      } else if (actionName === "bookmark") {
        notifyOperation({
          title: updated.is_bookmarked
            ? "Saved to bookmarks"
            : "Removed bookmark",
          status: "success",
          autoDismissMs: 2200,
        })
      } else if (actionName !== "copy_content") {
        notifyOperation({
          title: "Done",
          status: "info",
          autoDismissMs: 2000,
        })
      }

      return updated
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({
        queryKey: routineQueryKeys.runsByDate(userId, runDate),
      })
    },
  })
}
