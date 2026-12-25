import * as React from "react"
import { cva, type VariantProps } from "class-variance-authority"
import { cn } from "cn"
import { Slot } from "radix-ui"

// Étiquette en pilule. « anomalie » s'emploie toujours avec une icône
// (EtiquetteAnomalie, restitutions.tsx) : jamais la couleur seule.
const badgeVariants = cva(
  "inline-flex min-h-6 w-fit max-w-full items-center justify-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold [&>svg]:pointer-events-none [&>svg]:size-3.5 [&>svg]:shrink-0",
  {
    variants: {
      variant: {
        default: "bg-primary text-primary-foreground",
        secondary: "bg-secondary text-secondary-foreground",
        outline: "border border-input bg-card text-secondary-foreground",
        peche: "bg-peche text-peche-texte",
        lavande: "bg-lavande text-lavande-texte",
        menthe: "bg-menthe text-menthe-texte",
        anomalie: "bg-anomalie-fond text-anomalie",
      },
    },
    defaultVariants: {
      variant: "default",
    },
  }
)

function Badge({
  className,
  variant = "default",
  asChild = false,
  ...props
}: React.ComponentProps<"span"> &
  VariantProps<typeof badgeVariants> & { asChild?: boolean }) {
  const Comp = asChild ? Slot.Root : "span"

  return (
    <Comp
      data-slot="badge"
      data-variant={variant}
      className={cn(badgeVariants({ variant }), className)}
      {...props}
    />
  )
}

export { Badge, badgeVariants }
