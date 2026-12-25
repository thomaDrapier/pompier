import type { ReactNode } from 'react'
import { Card } from '@/components/ui/card'

// Mise en page commune aux écrans d'authentification (D-067) : fond beige et
// ronds pastel décoratifs, icône et nom de l'application, puis le formulaire
// dans une carte blanche, seule carte ombrée de l'application.
export function EcranAuth({
  titre,
  description,
  children,
}: {
  titre: string
  description?: string
  children: ReactNode
}) {
  return (
    // « isolate » garde les ronds (z négatif) au-dessus du fond de l'écran ;
    // « overflow-hidden » évite tout défilement horizontal.
    <main className="relative isolate flex min-h-svh flex-col items-center justify-center gap-6 overflow-hidden bg-background px-4 py-10">
      <div aria-hidden="true" className="absolute inset-0 -z-10">
        <span className="absolute -top-28 -right-24 size-80 rounded-full bg-peche" />
        <span className="absolute -bottom-20 -left-28 size-72 rounded-full bg-lavande" />
        <span className="absolute right-[8%] bottom-[12%] size-24 rounded-full bg-menthe" />
      </div>

      <div className="flex flex-col items-center gap-3">
        {/* Même dessin que l'icône de l'application (public/logo.svg). */}
        <img src="/logo.svg" alt="" width={64} height={64} className="size-16 rounded-xl" />
        <p className="titre-ecran">SPV Activités</p>
      </div>

      <Card taille="grande" className="w-full max-w-sm gap-5 border-transparent shadow-carte">
        <div className="flex flex-col gap-1">
          <h1 className="text-xl font-bold">{titre}</h1>
          {description && <p className="text-sm text-secondary-foreground">{description}</p>}
        </div>
        {children}
      </Card>
    </main>
  )
}
