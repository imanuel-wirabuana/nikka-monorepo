import { StrictMode } from "react"
import { createRoot } from "react-dom/client"
import { QueryClientProvider } from "@tanstack/react-query"
import { AuthProvider } from "@workspace/auth"
import { IslandStoreBridge } from "@workspace/island"
import { IslandProvider } from "@workspace/ui/lib/island"

import "@workspace/ui/globals.css"
import { App } from "./App.tsx"
import { ThemeProvider } from "@/components/theme-provider.tsx"
import { queryClient } from "@/lib/query-client"
import { supabase } from "@/lib/supabase"

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <QueryClientProvider client={queryClient}>
      <ThemeProvider>
        <AuthProvider client={supabase}>
          <IslandProvider>
            <IslandStoreBridge />
            <App />
          </IslandProvider>
        </AuthProvider>
      </ThemeProvider>
    </QueryClientProvider>
  </StrictMode>
)
