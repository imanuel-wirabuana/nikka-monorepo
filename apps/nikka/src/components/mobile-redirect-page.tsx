import { Button } from "@workspace/ui/components/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@workspace/ui/components/card"

const NIKKA_PWA_URL =
  import.meta.env.VITE_NIKKA_PWA_URL || "http://localhost:5175"

export function MobileRedirectPage() {
  const handleRedirect = () => {
    window.location.assign(NIKKA_PWA_URL)
  }

  return (
    <div className="flex min-h-svh flex-col items-center justify-center gap-4 p-6">
      <Card className="w-full max-w-sm">
        <CardHeader>
          <CardTitle>Use Nikka PWA instead</CardTitle>
          <CardDescription>
            You&apos;re opening Nikka Web on a phone. Switch to Nikka PWA for
            the mobile experience.
          </CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-2">
          <Button onClick={handleRedirect}>Go to Nikka PWA</Button>
        </CardContent>
      </Card>
      <div className="text-muted-foreground font-mono text-xs">
        (Press <kbd>d</kbd> to toggle dark mode)
      </div>
    </div>
  )
}
