import "@fontsource/dm-sans/400.css"
import "@fontsource/dm-sans/500.css"
import "@fontsource/dm-sans/600.css"
import "@fontsource/dm-sans/700.css"
import "@fontsource/alan-sans/400.css"
import "@fontsource/alan-sans/500.css"
import "@fontsource/alan-sans/600.css"
import "@fontsource/alan-sans/700.css"
import "@fontsource/fredoka/400.css"
import "@fontsource/fredoka/500.css"
import "@fontsource/fredoka/600.css"
import "@fontsource/fredoka/700.css"
import "@fontsource/rubik/400.css"
import "@fontsource/rubik/500.css"
import "@fontsource/rubik/600.css"
import "@fontsource/rubik/700.css"
import "@fontsource/cascadia-mono/400.css"
import "@fontsource/cascadia-mono/500.css"
import "@fontsource/cascadia-mono/600.css"
import "@fontsource/cascadia-mono/700.css"

import { StrictMode } from "react"
import { createRoot } from "react-dom/client"
import { TooltipProvider } from "@/components/ui/tooltip"
import App from "./App"
import "./index.css"

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <TooltipProvider>
      <App />
    </TooltipProvider>
  </StrictMode>
)
