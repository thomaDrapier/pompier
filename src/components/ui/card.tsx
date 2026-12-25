import * as React from "react"
import { cva, type VariantProps } from "class-variance-authority"
import { cn } from "cn"
import { Slot } from "radix-ui"

// Carte : fond blanc bordé, ou couleur d'une catégorie avec son texte associé.
// `asChild` applique la carte à l'élément fourni (section, li, lien…), sans
// ajouter de balise.
const cardVariants = cva("flex min-w-0 flex-col border", {
  variants: {
    ton: {
      blanc: "border-border bg-card text-card-foreground",
      peche: "border-transparent bg-peche text-peche-texte",
      lavande: "border-transparent bg-lavande text-lavande-texte",
      violet: "border-transparent bg-violet-plein text-violet-plein-texte",
      menthe: "border-transparent bg-menthe text-menthe-texte",
    },
    taille: {
      compacte: "gap-1 rounded-2xl p-3",
      normale: "gap-3 rounded-2xl p-4",
      grande: "gap-3 rounded-3xl p-5",
    },
  },
  defaultVariants: {
    ton: "blanc",
    taille: "normale",
  },
})

function Card({
  className,
  ton,
  taille,
  asChild = false,
  ...props
}: React.ComponentProps<"div"> &
  VariantProps<typeof cardVariants> & { asChild?: boolean }) {
  const Comp = asChild ? Slot.Root : "div"

  return (
    <Comp
      data-slot="card"
      className={cn(cardVariants({ ton, taille }), className)}
      {...props}
    />
  )
}

export { Card }
