import * as React from "react"
import { cn } from "cn"

import { CLASSES_CHAMP } from "@/components/ui/champ"

function Input({ className, type, ...props }: React.ComponentProps<"input">) {
  return (
    <input
      type={type}
      data-slot="input"
      className={cn(
        CLASSES_CHAMP,
        // Champs date et heure de l'iPhone : sans « appearance-none », ils
        // débordent de leur colonne et centrent leur valeur.
        "h-12 appearance-none [&::-webkit-date-and-time-value]:text-left",
        className
      )}
      {...props}
    />
  )
}

export { Input }
