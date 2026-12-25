import * as React from "react"
import { cn } from "cn"

import { CLASSES_CHAMP } from "@/components/ui/champ"

function Textarea({ className, ...props }: React.ComponentProps<"textarea">) {
  return (
    <textarea
      data-slot="textarea"
      className={cn(CLASSES_CHAMP, "flex field-sizing-content min-h-24 py-3", className)}
      {...props}
    />
  )
}

export { Textarea }
