'use client'

import { Moon, Sun } from 'lucide-react'
import { useState } from 'react'
import { useTheme } from 'next-themes'
import { Button } from '@/components/ui/button'
import { useMounted } from '@/hooks/use-mounted'
import { messages as m } from '@/lib/messages'

export function ThemeToggle({ onThemeChange, disabled = false }: { onThemeChange?: (theme: 'dark' | 'light') => Promise<void>; disabled?: boolean }) {
  const { resolvedTheme, setTheme } = useTheme()
  const mounted = useMounted()
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  // Before hydration the real theme is unknown (it lives in localStorage), so render an inert placeholder
  // of the same size. This avoids a server/client markup mismatch.
  if (!mounted) return <Button variant="ghost" size="icon" aria-hidden="true" tabIndex={-1} disabled />

  const isDark = resolvedTheme !== 'light'
  const label = isDark ? m.theme.toLight : m.theme.toDark

  async function changeTheme() {
    const theme = isDark ? 'light' : 'dark'
    if (!onThemeChange) {
      setTheme(theme)
      return
    }
    try {
      setBusy(true)
      await onThemeChange(theme)
      setError('')
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'บันทึกธีมไม่สำเร็จ')
    } finally {
      setBusy(false)
    }
  }

  return (
    <>
      <Button
        type="button"
        variant="ghost"
        size="icon"
        onClick={() => void changeTheme()}
        disabled={disabled || busy}
        aria-label={label}
        title={label}
      >
        {isDark ? <Sun aria-hidden="true" /> : <Moon aria-hidden="true" />}
      </Button>
      {error && <span role="alert" className="text-sm text-destructive">{error}</span>}
    </>
  )
}
