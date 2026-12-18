import * as React from "react"
import { Input } from "@workspace/hairline/components/input"
import {
  RoutineFormRenderer,
  type RoutineFormValues,
} from "@workspace/render"

import { DailyTimePicker } from "@/features/routines/components/daily-time-picker"
import { detectBrowserTimezone } from "@/features/routines/lib/date-utils"
import { timeToDailyCron } from "@/features/routines/lib/schedule-utils"

import type { PublishedModuleRow } from "../types"

export interface CreateRoutinePanelProps {
  module: PublishedModuleRow
  isCreating: boolean
  onCreateRoutine: (payload: {
    module_id: number
    name: string
    input_values: RoutineFormValues
    schedule_cron: string
    timezone: string
  }) => Promise<void>
}

export function CreateRoutinePanel({
  module,
  isCreating,
  onCreateRoutine,
}: CreateRoutinePanelProps) {
  const [name, setName] = React.useState("")
  const [nameError, setNameError] = React.useState<string | null>(null)
  const [dailyTime, setDailyTime] = React.useState("07:00")

  const handleSubmit = async (inputValues: RoutineFormValues) => {
    const trimmedName = name.trim()
    if (!trimmedName) {
      setNameError("Give this routine a name.")
      return
    }
    setNameError(null)
    await onCreateRoutine({
      module_id: module.id,
      name: trimmedName,
      input_values: inputValues,
      schedule_cron: timeToDailyCron(dailyTime),
      timezone: detectBrowserTimezone(),
    })
  }

  return (
    <div className="flex flex-col gap-5 pb-4">
      <section className="flex flex-col gap-4 rounded-2xl border border-border/80 bg-card p-4">
        <Input
          label="Routine name"
          placeholder={`e.g. ${module.slug === "ai-generate" ? "Morning Horoscope or Daily Bible Verse" : `My ${module.name}`}`}
          required
          clearable
          value={name}
          error={nameError ?? undefined}
          onValueChange={(next) => {
            setName(next)
            if (nameError) setNameError(null)
          }}
        />

        <DailyTimePicker
          label="Run every day at"
          value={dailyTime}
          onChange={setDailyTime}
        />
      </section>

      <section className="flex flex-col gap-4 rounded-2xl border border-border/80 bg-card p-4">
        <RoutineFormRenderer
          key={module.id}
          inputSchema={module.input_schema}
          title="Customize"
          submitLabel="Create Routine"
          showReset={false}
          isSubmitting={isCreating}
          onSubmit={handleSubmit}
        />
      </section>
    </div>
  )
}
