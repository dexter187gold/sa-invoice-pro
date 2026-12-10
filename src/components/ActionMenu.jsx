import React, { useEffect, useId, useRef, useState } from 'react'
import { Link } from 'react-router-dom'

/**
 * Modern action menu (⋯) — keyboard-safe, click-outside, mobile-friendly.
 * items: { id, label, onClick, to, danger, disabled, icon, hint }
 */
export default function ActionMenu({
  label = 'Actions',
  items = [],
  align = 'end',
  size = 'md',
  variant = 'ghost',
  className = '',
}) {
  const [open, setOpen] = useState(false)
  const rootRef = useRef(null)
  const menuId = useId()

  useEffect(() => {
    if (!open) return undefined
    const onDoc = (e) => {
      if (!rootRef.current?.contains(e.target)) setOpen(false)
    }
    const onKey = (e) => {
      if (e.key === 'Escape') setOpen(false)
    }
    document.addEventListener('mousedown', onDoc)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('mousedown', onDoc)
      document.removeEventListener('keydown', onKey)
    }
  }, [open])

  const visible = (items || []).filter(Boolean)
  if (!visible.length) return null

  return (
    <div className={`sa-action-menu ${className}`} ref={rootRef} data-align={align}>
      <button
        type="button"
        className={`btn btn-${variant} btn-${size} sa-action-menu__trigger`}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={menuId}
        onClick={() => setOpen((v) => !v)}
      >
        <span className="sa-action-menu__label">{label}</span>
        <span className="sa-action-menu__chev" aria-hidden>▾</span>
      </button>
      {open && (
        <div className="sa-action-menu__panel" role="menu" id={menuId}>
          {visible.map((item) => {
            const key = item.id || item.label
            const content = (
              <>
                {item.icon ? <span className="sa-action-menu__icon">{item.icon}</span> : null}
                <span className="sa-action-menu__text">
                  <span className="sa-action-menu__title">{item.label}</span>
                  {item.hint ? <span className="sa-action-menu__hint">{item.hint}</span> : null}
                </span>
              </>
            )
            if (item.to) {
              return (
                <Link
                  key={key}
                  to={item.to}
                  role="menuitem"
                  className={`sa-action-menu__item ${item.danger ? 'is-danger' : ''}`}
                  onClick={() => setOpen(false)}
                >
                  {content}
                </Link>
              )
            }
            return (
              <button
                key={key}
                type="button"
                role="menuitem"
                disabled={item.disabled}
                className={`sa-action-menu__item ${item.danger ? 'is-danger' : ''}`}
                onClick={() => {
                  setOpen(false)
                  item.onClick?.()
                }}
              >
                {content}
              </button>
            )
          })}
        </div>
      )}
    </div>
  )
}
