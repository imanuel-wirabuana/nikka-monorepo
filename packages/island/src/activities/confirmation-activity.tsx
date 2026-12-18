import { useEffect, useRef } from "react"
import {
  AlertTriangleIcon,
  CheckIcon,
  HelpCircleIcon,
  XCircleIcon,
} from "lucide-react"
import { Badge } from "@workspace/ui/components/badge"
import { Button } from "@workspace/ui/components/button"
import { Spinner } from "@workspace/ui/components/spinner"

import { ISLAND_PRIORITY } from "../constants"
import { useConfirmationStore } from "../stores/use-confirmation-store"
import { useIslandStore } from "../stores/use-island-store"

const CONFIRMATION_ID = "confirmation"

export function ConfirmationActivity() {
  const api = useIslandStore((state) => state.api)
  const active = useConfirmationStore((state) => state.active)
  const title = useConfirmationStore((state) => state.title)
  const description = useConfirmationStore((state) => state.description)
  const confirmLabel = useConfirmationStore((state) => state.confirmLabel)
  const cancelLabel = useConfirmationStore((state) => state.cancelLabel)
  const compactLabel = useConfirmationStore((state) => state.compactLabel)
  const variant = useConfirmationStore((state) => state.variant)
  const status = useConfirmationStore((state) => state.status)
  const confirmedMessage = useConfirmationStore(
    (state) => state.confirmedMessage
  )
  const errorMessage = useConfirmationStore((state) => state.errorMessage)

  const startedRef = useRef(false)

  useEffect(() => {
    if (!api) return

    if (!active) {
      if (startedRef.current) {
        api.end(CONFIRMATION_ID)
        startedRef.current = false
      }
      return
    }

    const isLoading = status === "loading"
    const isConfirmed = status === "confirmed"
    const isError = status === "error"
    const isDestructive = variant === "destructive"

    const onConfirm = () => void useConfirmationStore.getState().confirm()
    const onCancel = () => useConfirmationStore.getState().cancel()
    const onDismiss = () => useConfirmationStore.getState().dismiss()

    const StatusIcon = isConfirmed
      ? CheckIcon
      : isError
        ? XCircleIcon
        : isDestructive
          ? AlertTriangleIcon
          : HelpCircleIcon

    const iconBadgeClass = isError
      ? "bg-destructive/20 text-destructive"
      : isConfirmed
        ? "bg-primary/20 text-primary"
        : isDestructive
          ? "bg-destructive/20 text-destructive"
          : "bg-muted text-foreground"

    const compactText = isLoading
      ? "Working..."
      : isConfirmed
        ? "Done"
        : isError
          ? "Failed"
          : compactLabel

    const subtitle = isConfirmed
      ? confirmedMessage
      : isError
        ? (errorMessage ?? "Something went wrong")
        : description

    const payload = {
      label: `${title} (${compactText})`,
      priority: ISLAND_PRIORITY.CONFIRMATION,
      onPress: () => api.expand(CONFIRMATION_ID),
      compact: {
        leading: (
          <span
            className={`dark inline-flex items-center ${
              isError || (isDestructive && !isConfirmed)
                ? "text-destructive"
                : "text-foreground"
            }`}
          >
            {isLoading ? (
              <Spinner className="size-3.5" />
            ) : (
              <StatusIcon className="size-4" />
            )}
          </span>
        ),
        trailing: (
          <span className="dark inline-flex items-center text-xs font-medium text-foreground">
            {compactText}
          </span>
        ),
      },
      minimal: (
        <span
          className={`dark inline-flex items-center ${
            isError || (isDestructive && !isConfirmed)
              ? "text-destructive"
              : "text-foreground"
          }`}
        >
          {isLoading ? (
            <Spinner className="size-3.5" />
          ) : (
            <StatusIcon className="size-4" />
          )}
        </span>
      ),
      expanded: {
        leading: (
          <div
            className={`dark flex size-10 items-center justify-center rounded-full ${iconBadgeClass}`}
          >
            {isLoading ? (
              <Spinner className="size-4" />
            ) : (
              <StatusIcon className="size-5" />
            )}
          </div>
        ),
        center: (
          <div className="dark flex flex-col items-center gap-0.5 text-center">
            <span className="text-sm leading-tight font-medium text-foreground">
              {title}
            </span>
            {subtitle ? (
              <span className="text-xs text-muted-foreground">{subtitle}</span>
            ) : null}
          </div>
        ),
        trailing: (
          <div className="dark flex h-10 items-center">
            {isLoading ? (
              <Spinner className="size-4 text-muted-foreground" />
            ) : (
              <Badge
                variant={
                  isError || (isDestructive && !isConfirmed)
                    ? "destructive"
                    : "secondary"
                }
              >
                {compactText}
              </Badge>
            )}
          </div>
        ),
        bottom: (
          <div className="dark flex w-full flex-col pt-1">
            {isConfirmed || isError ? (
              <Button
                size="sm"
                variant="secondary"
                className="w-full"
                onClick={onDismiss}
              >
                Dismiss
              </Button>
            ) : cancelLabel === null ? (
              <Button
                size="sm"
                variant={isDestructive ? "destructive" : "default"}
                className="w-full"
                disabled={isLoading}
                onClick={onConfirm}
              >
                {isLoading ? (
                  <>
                    <Spinner className="size-3.5" />
                    Working...
                  </>
                ) : (
                  confirmLabel
                )}
              </Button>
            ) : (
              <div className="grid grid-cols-2 gap-2">
                <Button
                  size="sm"
                  variant="secondary"
                  className="w-full"
                  disabled={isLoading}
                  onClick={onCancel}
                >
                  {cancelLabel}
                </Button>
                <Button
                  size="sm"
                  variant={isDestructive ? "destructive" : "default"}
                  className="w-full"
                  disabled={isLoading}
                  onClick={onConfirm}
                >
                  {isLoading ? (
                    <>
                      <Spinner className="size-3.5" />
                      Working...
                    </>
                  ) : (
                    confirmLabel
                  )}
                </Button>
              </div>
            )}
          </div>
        ),
      },
    }

    if (!startedRef.current) {
      api.start({ id: CONFIRMATION_ID, ...payload })
      api.expand(CONFIRMATION_ID)
      startedRef.current = true
    } else {
      api.update(CONFIRMATION_ID, {
        ...payload,
        alert: isConfirmed || isError,
      })
    }
  }, [
    api,
    active,
    title,
    description,
    confirmLabel,
    cancelLabel,
    compactLabel,
    variant,
    status,
    confirmedMessage,
    errorMessage,
  ])

  useEffect(() => {
    return () => {
      if (startedRef.current) {
        useIslandStore.getState().end(CONFIRMATION_ID)
        startedRef.current = false
      }
    }
  }, [])

  return null
}
