import { Button } from "@workspace/ui/components/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@workspace/ui/components/card"

const NIKKA_WEB_URL =
  import.meta.env.VITE_NIKKA_WEB_URL || "http://localhost:5173"

export function DesktopRedirectPage() {
  const handleRedirect = () => {
    window.location.assign(NIKKA_WEB_URL)
  }

  return (
    <div className="flex min-h-svh flex-col items-center justify-center gap-4 p-6">
      <Card className="w-full max-w-sm">
        <CardHeader>
          <CardTitle>Open on phone or redirect to Nikka Web</CardTitle>
          <CardDescription>
            Nikka PWA is built for mobile phones. Open this page on your phone,
            or continue on Nikka Web instead.
          </CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-2">
          <Button onClick={handleRedirect}>Go to Nikka Web</Button>
        </CardContent>
      </Card>
      <div className="text-muted-foreground font-mono text-xs">
        (Press <kbd>d</kbd> to toggle dark mode)
      </div>
    </div>
  )
}
