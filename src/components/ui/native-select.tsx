import * as React from "react"
import { cn } from "cn"
import { ChevronDown } from "lucide-react"

import { CLASSES_CHAMP } from "@/components/ui/champ"

// Liste déroulante native : le téléphone ouvre son propre sélecteur, le plus
// facile à utiliser au pouce. Seul le champ fermé est mis en forme.
function NativeSelect({ className, ...props }: React.ComponentProps<"select">) {
  return (
    <div data-slot="native-select" className="relative w-full min-w-0">
      <select
        className={cn(CLASSES_CHAMP, "h-12 appearance-none truncate pr-11", className)}
        {...props}
      />
      <ChevronDown
        aria-hidden="true"
        className="pointer-events-none absolute top-1/2 right-3.5 size-5 -translate-y-1/2 text-muted-foreground"
      />
    </div>
  )
}

export { NativeSelect }
