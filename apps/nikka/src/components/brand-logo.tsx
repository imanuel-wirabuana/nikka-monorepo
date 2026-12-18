import { useState } from "react"
import { Badge } from "@workspace/hairline/components/badge"
import { TextMorph } from "@workspace/hairline/components/text-morph"
import { LiveGenerateIcon } from "@workspace/hairline/icons/live-generate"

export interface BrandLogoProps {
  name?: string
  hoverName?: string
  tag?: string
  onClick?: () => void
}

export function BrandLogo({
  name = "Nikka",
  hoverName = "Nikka · 日課",
  tag,
  onClick,
}: BrandLogoProps) {
  const [active, setActive] = useState(false)

  const content = (
    <>
      <span className="flex size-7 shrink-0 items-center justify-center rounded-lg border border-border bg-card text-foreground shadow-2xs transition-colors group-hover:border-foreground/20">
        <LiveGenerateIcon active={active} size={16} />
      </span>
      <TextMorph className="text-sm font-semibold tracking-tight text-foreground">
        {active ? hoverName : name}
      </TextMorph>
      {tag ? (
        <Badge tone="neutral" outline size="sm">
          {tag}
        </Badge>
      ) : null}
    </>
  )

  const sharedClassName =
    "group inline-flex min-w-0 items-center gap-2 rounded-lg py-0.5 pr-1 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/40 focus-visible:ring-offset-2 focus-visible:ring-offset-background"

  if (onClick) {
    return (
      <button
        type="button"
        onClick={onClick}
        onMouseEnter={() => setActive(true)}
        onMouseLeave={() => setActive(false)}
        onFocus={() => setActive(true)}
        onBlur={() => setActive(false)}
        className={sharedClassName}
      >
        {content}
      </button>
    )
  }

  return (
    <div
      onMouseEnter={() => setActive(true)}
      onMouseLeave={() => setActive(false)}
      className={sharedClassName}
    >
      {content}
    </div>
  )
}
