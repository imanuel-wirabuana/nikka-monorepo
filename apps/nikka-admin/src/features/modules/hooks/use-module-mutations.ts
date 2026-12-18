import { useMutation, useQueryClient } from "@tanstack/react-query"
import {
  confirmAction,
  notifyOperation,
  runOperation,
} from "@workspace/island"

import { draftToWritePayload } from "../lib/module-presets"
import {
  createModule,
  deleteModule,
  updateModule,
} from "../services/modules.service"
import { useModuleStudioStore } from "../stores/use-module-studio-store"
import { moduleQueryKeys, type ModuleDraft, type ModuleRow } from "../types"

export function useSaveModuleMutation() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async (draft: ModuleDraft) => {
      const payload = draftToWritePayload(draft)
      if (!payload.name) {
        throw new Error("Module name is required.")
      }
      if (!payload.slug) {
        throw new Error("Module slug is required.")
      }

      const isUpdate = draft.id !== null
      return runOperation<ModuleRow>({
        title: payload.name,
        loadingMessage: isUpdate ? "Saving changes..." : "Creating module...",
        successMessage: isUpdate ? "Module updated" : "Module created",
        errorMessage: (error) =>
          error instanceof Error ? error.message : "Could not save module",
        run: async () => {
          if (isUpdate && draft.id !== null) {
            return updateModule(draft.id, payload)
          }
          return createModule(payload)
        },
      })
    },
    onSuccess: (savedRow) => {
      useModuleStudioStore.getState().markSaved(savedRow)
      void queryClient.invalidateQueries({ queryKey: moduleQueryKeys.list() })
    },
  })
}

export function useTogglePublishModuleMutation() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async ({
      id,
      name,
      nextPublished,
    }: {
      id: number
      name: string
      nextPublished: boolean
    }) => {
      return runOperation<ModuleRow>({
        title: name,
        loadingMessage: nextPublished ? "Publishing..." : "Moving to draft...",
        successMessage: nextPublished
          ? "Module published"
          : "Module moved to draft",
        errorMessage: (error) =>
          error instanceof Error
            ? error.message
            : "Could not update publish status",
        run: () => updateModule(id, { is_published: nextPublished }),
      })
    },
    onSuccess: (savedRow) => {
      const store = useModuleStudioStore.getState()
      if (store.selectedModuleId === savedRow.id) {
        store.markSaved(savedRow)
      }
      void queryClient.invalidateQueries({ queryKey: moduleQueryKeys.list() })
    },
  })
}

export function useDeleteModuleMutation() {
  const queryClient = useQueryClient()

  const mutation = useMutation({
    mutationFn: async (row: Pick<ModuleRow, "id" | "name">) => {
      await runOperation({
        title: row.name,
        loadingMessage: "Deleting module...",
        successMessage: "Module deleted",
        errorMessage: (error) =>
          error instanceof Error ? error.message : "Could not delete module",
        run: () => deleteModule(row.id),
      })
      return row.id
    },
    onSuccess: (deletedId) => {
      useModuleStudioStore.getState().clearSelectionAfterDelete(deletedId)
      void queryClient.invalidateQueries({ queryKey: moduleQueryKeys.list() })
    },
  })

  const requestDelete = (row: Pick<ModuleRow, "id" | "name">) => {
    void confirmAction({
      title: `Delete "${row.name}"?`,
      description:
        "This permanently removes the module. Deletion will fail if user routines still reference it.",
      confirmLabel: "Delete Module",
      cancelLabel: "Keep",
      variant: "destructive",
      confirmedMessage: "Module deleted",
      onConfirm: async () => {
        await mutation.mutateAsync(row)
      },
    })
  }

  return { ...mutation, requestDelete }
}

export function notifyPreviewSubmit(fieldCount: number) {
  notifyOperation({
    title: "Form preview valid",
    description: `Captured ${fieldCount} input value${fieldCount === 1 ? "" : "s"}.`,
    status: "success",
    autoDismissMs: 2400,
  })
}
