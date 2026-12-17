import { StrictMode } from "react"
import { createRoot } from "react-dom/client"
import { AuthProvider } from "@workspace/auth"

import "@workspace/ui/globals.css"
import { App } from "./App.tsx"
import { ThemeProvider } from "@/components/theme-provider.tsx"
import { supabase } from "@/lib/supabase"

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <ThemeProvider>
      <AuthProvider client={supabase}>
        <App />
      </AuthProvider>
    </ThemeProvider>
  </StrictMode>
)
