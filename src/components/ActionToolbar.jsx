import React from 'react'
import { Link } from 'react-router-dom'
import ActionMenu from './ActionMenu'

/**
 * Page header action row — primary / secondary / overflow menu.
 * Uses react-router Link for in-app routes (no full reload).
 */
export default function ActionToolbar({
  title,
  subtitle,
  primary,
  secondary = [],
  menu = [],
  children,
}) {
  const renderBtn = (btn, variant) => {
    if (!btn) return null
    const cls = `btn btn-${variant || 'outline'} btn-sm sa-action-toolbar__btn`
    const inner = (
      <>
        {btn.icon ? <span aria-hidden>{btn.icon}</span> : null}
        {btn.label}
      </>
    )
    if (btn.to) {
      return (
        <Link key={btn.label} className={cls} to={btn.to}>
          {inner}
        </Link>
      )
    }
    return (
      <button key={btn.label} type="button" className={cls} onClick={btn.onClick} disabled={btn.disabled}>
        {inner}
      </button>
    )
  }

  return (
    <div className="sa-action-toolbar">
      <div className="sa-action-toolbar__titles">
        {title ? <h1 className="sa-action-toolbar__title">{title}</h1> : null}
        {subtitle ? <p className="sa-action-toolbar__sub">{subtitle}</p> : null}
      </div>
      <div className="sa-action-toolbar__actions">
        {children}
        {(secondary || []).map((b) => renderBtn(b, 'outline'))}
        {primary ? renderBtn(primary, 'primary') : null}
        {menu?.length ? <ActionMenu label="More" items={menu} variant="ghost" size="sm" /> : null}
      </div>
    </div>
  )
}
