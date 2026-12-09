import { createContext, useContext, useState, type ReactNode } from 'react'

interface UiCtx {
  settingsOpen: boolean
  openSettings: () => void
  closeSettings: () => void
}
const Ctx = createContext<UiCtx | null>(null)

export function UiProvider({ children }: { children: ReactNode }) {
  const [settingsOpen, setOpen] = useState(false)
  return <Ctx.Provider value={{ settingsOpen, openSettings: () => setOpen(true), closeSettings: () => setOpen(false) }}>{children}</Ctx.Provider>
}

export function useUi() {
  const c = useContext(Ctx)
  if (!c) throw new Error('UiProvider가 필요합니다.')
  return c
}
