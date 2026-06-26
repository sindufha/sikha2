/**
 * DropdownMenu — Sikha SnowUI
 * Zero-dependency animated dropdown. No Radix, no framer-motion.
 *
 * Design adapted from 21st.dev / magic MCP:
 *   - Panel animation: clipPath inset(0 0 100% 0 → 0) + scale 0.95→1 + opacity
 *     (from "Radix Dropdown Menu" animated variant on 21st.dev)
 *   - Item structure: rounded-xl panel, icon+label rows, danger red item,
 *     separator group pattern (from "RuixenMenuOptions" on 21st.dev)
 *   - Slide-up open: opacity + translateY(6px→0) (from "ShiftingDropDown" on 21st.dev)
 *
 * Positioning: pure position:fixed using getBoundingClientRect() viewport coords —
 * no scrollY math, works correctly in sticky headers and scrollable tables.
 */

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type KeyboardEvent,
  type ReactNode,
  type CSSProperties,
} from 'react'
import { createPortal } from 'react-dom'
import { cn } from '@/lib/utils'

// ── Context ───────────────────────────────────────────────────────────────────

interface Ctx {
  open: boolean
  openMenu: () => void
  close: () => void
  triggerRef: React.RefObject<HTMLButtonElement | null>
  contentRef: React.RefObject<HTMLDivElement | null>
  hoveredId: string | null
  setHoveredId: (id: string | null) => void
}

const DropdownContext = createContext<Ctx | null>(null)

function useCtx(): Ctx {
  const c = useContext(DropdownContext)
  if (!c) throw new Error('Must be inside <DropdownMenu>')
  return c
}

// ── Root ──────────────────────────────────────────────────────────────────────

export function DropdownMenu({ children }: { children: ReactNode }) {
  const [open, setOpen] = useState(false)
  const [hoveredId, setHoveredId] = useState<string | null>(null)
  const triggerRef = useRef<HTMLButtonElement>(null)
  const contentRef = useRef<HTMLDivElement>(null)

  const openMenu = useCallback(() => setOpen(true), [])
  const close = useCallback(() => {
    setOpen(false)
    setHoveredId(null)
  }, [])

  // Close on outside click
  useEffect(() => {
    if (!open) return
    const handler = (e: MouseEvent) => {
      if (
        !triggerRef.current?.contains(e.target as Node) &&
        !contentRef.current?.contains(e.target as Node)
      )
        close()
    }
    document.addEventListener('mousedown', handler)
    return () => document.removeEventListener('mousedown', handler)
  }, [open, close])

  // Close on Escape
  useEffect(() => {
    if (!open) return
    const handler = (e: globalThis.KeyboardEvent) => {
      if (e.key === 'Escape') close()
    }
    document.addEventListener('keydown', handler)
    return () => document.removeEventListener('keydown', handler)
  }, [open, close])

  return (
    <DropdownContext.Provider
      value={{ open, openMenu, close, triggerRef, contentRef, hoveredId, setHoveredId }}
    >
      <div className="relative inline-flex">{children}</div>
    </DropdownContext.Provider>
  )
}

// ── Trigger ───────────────────────────────────────────────────────────────────

export function DropdownMenuTrigger({
  children,
  className,
}: {
  children: ReactNode
  className?: string
}) {
  const { open, openMenu, close, triggerRef } = useCtx()

  return (
    <button
      ref={triggerRef}
      type="button"
      aria-haspopup="menu"
      aria-expanded={open}
      onClick={() => (open ? close() : openMenu())}
      className={cn(
        'inline-flex items-center justify-center rounded-lg p-1.5',
        'text-text-muted transition-all duration-150',
        'hover:bg-slate-100 hover:text-text',
        'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/30',
        open && 'bg-slate-100 text-text',
        className,
      )}
    >
      {children}
    </button>
  )
}

// ── Content ───────────────────────────────────────────────────────────────────
// Uses position:fixed with viewport coords from getBoundingClientRect.
// Animation: opacity + scale + translateY (from 21st.dev ShiftingDropDown + Radix variant)

interface ContentProps {
  children: ReactNode
  align?: 'start' | 'end'
  className?: string
  sideOffset?: number
}

export function DropdownMenuContent({
  children,
  align = 'end',
  className,
  sideOffset = 6,
}: ContentProps) {
  const { open, contentRef, triggerRef } = useCtx()
  const [mounted, setMounted] = useState(false)
  const [visible, setVisible] = useState(false)
  const [pos, setPos] = useState<CSSProperties>({})

  const calcPos = useCallback(() => {
    const el = triggerRef.current
    if (!el) return
    // getBoundingClientRect gives viewport-relative coords — perfect for position:fixed
    const r = el.getBoundingClientRect()
    const top = r.bottom + sideOffset
    const minWidth = Math.max(r.width, 168)

    if (align === 'end') {
      // Align right edge of panel with right edge of trigger
      const right = window.innerWidth - r.right
      setPos({ top, right, minWidth })
    } else {
      // Align left edge of panel with left edge of trigger
      setPos({ top, left: r.left, minWidth })
    }
  }, [align, sideOffset, triggerRef])

  useEffect(() => {
    if (open) {
      setMounted(true)
      calcPos()
      // Double rAF so the panel is in DOM and measured before animating in
      requestAnimationFrame(() =>
        requestAnimationFrame(() => setVisible(true))
      )
    } else {
      setVisible(false)
      const t = setTimeout(() => setMounted(false), 200)
      return () => clearTimeout(t)
    }
  }, [open, calcPos])

  if (!mounted) return null

  return createPortal(
    <div
      ref={contentRef}
      role="menu"
      style={pos}
      className={cn(
        // position:fixed is set via style — only need the visual classes here
        'fixed z-[9999] w-48 rounded-xl border border-border/60 bg-white py-1.5',
        'shadow-[0_8px_30px_rgb(0,0,0,0.08),0_2px_8px_rgb(0,0,0,0.04)]',
        'transition-[opacity,transform] duration-200 ease-out origin-top-right',
        visible
          ? 'opacity-100 scale-100 translate-y-0'
          : 'opacity-0 scale-95 -translate-y-1.5 pointer-events-none',
        className,
      )}
    >
      {children}
    </div>,
    document.body,
  )
}

// ── Label ─────────────────────────────────────────────────────────────────────

export function DropdownMenuLabel({
  children,
  className,
}: {
  children: ReactNode
  className?: string
}) {
  return (
    <p
      className={cn(
        'px-3 pt-1 pb-0.5 text-[10px] font-semibold uppercase tracking-wider text-text-muted',
        className,
      )}
    >
      {children}
    </p>
  )
}

// ── Separator ─────────────────────────────────────────────────────────────────

export function DropdownMenuSeparator({ className }: { className?: string }) {
  return <hr className={cn('my-1 border-border/60 mx-0', className)} />
}

// ── Item ──────────────────────────────────────────────────────────────────────
// Design: icon+label rows from RuixenMenuOptions, danger variant from 21st.dev pattern

interface ItemProps {
  children: ReactNode
  onClick?: () => void
  variant?: 'default' | 'danger'
  icon?: ReactNode
  className?: string
  disabled?: boolean
}

export function DropdownMenuItem({
  children,
  onClick,
  variant = 'default',
  icon,
  className,
  disabled,
}: ItemProps) {
  const { close, hoveredId, setHoveredId } = useCtx()
  const id = useRef(`dmi-${Math.random().toString(36).slice(2)}`).current
  const isHovered = hoveredId === id

  const handleClick = () => {
    if (disabled) return
    close()
    onClick?.()
  }

  const handleKey = (e: KeyboardEvent<HTMLButtonElement>) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault()
      handleClick()
    }
  }

  return (
    <div className="px-1.5">
      <button
        role="menuitem"
        type="button"
        disabled={disabled}
        onClick={handleClick}
        onKeyDown={handleKey}
        onMouseEnter={() => setHoveredId(id)}
        onMouseLeave={() => setHoveredId(null)}
        className={cn(
          'w-full flex items-center gap-2.5 px-2.5 py-[7px] text-[13px] font-medium rounded-lg',
          'transition-colors duration-100 cursor-pointer select-none text-left',
          'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/20',
          // Default variant — slate hover (RuixenMenuOptions pattern)
          variant === 'default' && [
            'text-text',
            isHovered ? 'bg-slate-50' : 'hover:bg-slate-50',
          ],
          // Danger variant — red (21st.dev destructive item pattern)
          variant === 'danger' && [
            'text-error',
            isHovered ? 'bg-error-bg' : 'hover:bg-error-bg',
          ],
          disabled && 'opacity-40 cursor-not-allowed pointer-events-none',
          className,
        )}
      >
        {icon && (
          <span className="shrink-0 flex items-center justify-center w-3.5 h-3.5 [&>svg]:w-3.5 [&>svg]:h-3.5">
            {icon}
          </span>
        )}
        <span className="flex-1 leading-none">{children}</span>
      </button>
    </div>
  )
}
