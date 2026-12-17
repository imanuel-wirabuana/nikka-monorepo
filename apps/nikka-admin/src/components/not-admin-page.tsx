import { Button } from "@workspace/ui/components/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@workspace/ui/components/card"

const NIKKA_APP_URL =
  import.meta.env.VITE_NIKKA_APP_URL || "http://localhost:5173"

export interface NotAdminPageProps {
  email?: string
  onSignOut: () => void
}

export function NotAdminPage({ email, onSignOut }: NotAdminPageProps) {
  const handleRedirect = () => {
    window.location.assign(NIKKA_APP_URL)
  }

  return (
    <div className="flex min-h-svh flex-col items-center justify-center gap-4 p-6">
      <Card className="w-full max-w-sm">
        <CardHeader>
          <CardTitle>You are not admin</CardTitle>
          <CardDescription>
            {email
              ? `Signed in as ${email}. You do not have admin access to Nikka Admin.`
              : "You do not have admin access to Nikka Admin."}
          </CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-2">
          <Button onClick={handleRedirect}>Go to Nikka</Button>
          <Button variant="outline" onClick={onSignOut}>
            Sign Out
          </Button>
        </CardContent>
      </Card>
      <div className="text-muted-foreground font-mono text-xs">
        (Press <kbd>d</kbd> to toggle dark mode)
      </div>
    </div>
  )
}
