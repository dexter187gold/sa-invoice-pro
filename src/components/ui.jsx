import React, { useEffect, useId, useMemo, useState, useRef } from 'react'

export function StatusBadge({ status, map }) {
  const s = String(status || '').toLowerCase()
  const preset = map || {}
  const label = preset[s]?.label || status || '—'
  const tone = preset[s]?.tone || s
  return <span className={`badge badge-${tone}`}>{label}</span>
}

export function SearchInput({ value, onChange, placeholder = 'Search…', id, autoFocus }) {
  const autoId = useId()
  return (
    <input
      id={id || autoId}
      className="input search-input"
      type="search"
      value={value}
      autoFocus={autoFocus}
      placeholder={placeholder}
      onChange={(e) => onChange?.(e.target.value)}
    />
  )
}

export function EmptyState({ title = 'Nothing here yet', hint, action, icon }) {
  return (
    <div className="empty-state card">
      {icon ? <div className="empty-state-icon">{icon}</div> : null}
      <h3>{title}</h3>
      {hint ? <p className="muted">{hint}</p> : null}
      {action || null}
    </div>
  )
}

export function FilterChips({ options, value, onChange }) {
  return (
    <div className="filter-chips">
      {(options || []).map((o) => (
        <button
          key={o.id}
          type="button"
          className={`chip ${value === o.id ? 'chip-active' : ''}`}
          onClick={() => onChange?.(o.id)}
        >
          {o.label}{o.count != null ? ` (${o.count})` : ''}
        </button>
      ))}
    </div>
  )
}

export function Toolbar({ children }) {
  return <div className="toolbar sticky-tools">{children}</div>
}

export function StatCard({ label, value, hint, tone }) {
  return (
    <div className={`stat-card ${tone ? `stat-${tone}` : ''}`}>
      <div className="stat-label">{label}</div>
      <div className="stat-value">{value}</div>
      {hint ? <div className="stat-hint muted">{hint}</div> : null}
    </div>
  )
}

export function formatDateZA(iso) {
  if (!iso) return '—'
  try {
    return new Date(iso).toLocaleDateString('en-ZA', { year: 'numeric', month: 'short', day: 'numeric' })
  } catch {
    return String(iso)
  }
}

export function relativeTime(iso) {
  if (!iso) return ''
  const t = new Date(iso).getTime()
  if (!t) return ''
  const s = Math.round((Date.now() - t) / 1000)
  if (s < 60) return 'just now'
  if (s < 3600) return `${Math.floor(s / 60)}m ago`
  if (s < 86400) return `${Math.floor(s / 3600)}h ago`
  if (s < 604800) return `${Math.floor(s / 86400)}d ago`
  return formatDateZA(iso)
}

export function daysOverdue(dueIso) {
  if (!dueIso) return 0
  const due = new Date(dueIso)
  due.setHours(0, 0, 0, 0)
  const now = new Date()
  now.setHours(0, 0, 0, 0)
  return Math.max(0, Math.round((now - due) / 86400000))
}

export function matchesQuery(obj, query, fields) {
  const q = String(query || '').trim().toLowerCase()
  if (!q) return true
  const hay = (fields || Object.keys(obj || {})).map((f) => String(obj?.[f] ?? '')).join(' ').toLowerCase()
  return hay.includes(q)
}

export function CopyButton({ text, label = 'Copy' }) {
  const [done, setDone] = useState(false)
  return (
    <button
      type="button"
      className="btn btn-outline btn-sm"
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(String(text || ''))
          setDone(true)
          setTimeout(() => setDone(false), 1200)
        } catch {}
      }}
    >
      {done ? 'Copied' : label}
    </button>
  )
}

export function Skeleton({ rows = 3, height = 14 }) {
  return (
    <div className="skeleton-stack">
      {Array.from({ length: rows }).map((_, i) => (
        <div key={i} className="skeleton-row" style={{ height }} />
      ))}
    </div>
  )
}

export function SortableTh({ id, label, sort, onSort, align }) {
  const active = sort?.key === id
  return (
    <th className={align === 'right' ? 'num' : ''} style={{ cursor: 'pointer' }} onClick={() => onSort?.(id)}>
      {label}{active ? (sort.dir === 'asc' ? ' ↑' : ' ↓') : ''}
    </th>
  )
}

export function useSort(defaultKey = 'date', defaultDir = 'desc') {
  const [sort, setSort] = useState({ key: defaultKey, dir: defaultDir })
  const onSort = (key) => {
    setSort((s) => (s.key === key ? { key, dir: s.dir === 'asc' ? 'desc' : 'asc' } : { key, dir: 'asc' }))
  }
  const sortRows = (rows) => {
    const arr = [...(rows || [])]
    const { key, dir } = sort
    arr.sort((a, b) => {
      const av = a?.[key]
      const bv = b?.[key]
      if (av == null && bv == null) return 0
      if (av == null) return 1
      if (bv == null) return -1
      if (typeof av === 'number' && typeof bv === 'number') return dir === 'asc' ? av - bv : bv - av
      return dir === 'asc' ? String(av).localeCompare(String(bv)) : String(bv).localeCompare(String(av))
    })
    return arr
  }
  return { sort, onSort, sortRows }
}

export function ConfirmDialog({ open, title, message, confirmLabel = 'Confirm', danger, onConfirm, onCancel }) {
  if (!open) return null
  return (
    <div className="modal-backdrop" role="presentation" onClick={onCancel}>
      <div className="modal card" role="dialog" onClick={(e) => e.stopPropagation()}>
        <h3>{title}</h3>
        <p className="muted">{message}</p>
        <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end' }}>
          <button type="button" className="btn btn-outline" onClick={onCancel}>Cancel</button>
          <button type="button" className={`btn ${danger ? 'btn-danger' : 'btn-primary'}`} onClick={onConfirm}>{confirmLabel}</button>
        </div>
      </div>
    </div>
  )
}

export function Segmented({ options, value, onChange }) {
  return (
    <div className="segmented">
      {(options || []).map((o) => (
        <button key={o.id} type="button" className={value === o.id ? 'active' : ''} onClick={() => onChange?.(o.id)}>{o.label}</button>
      ))}
    </div>
  )
}

export function LoadingButton({ loading, children, className = 'btn btn-primary', disabled, ...rest }) {
  return (
    <button type="button" className={className} disabled={disabled || loading} {...rest}>
      {loading ? '…' : children}
    </button>
  )
}

export function ProgressBar({ value, max = 100, tone }) {
  const pct = Math.max(0, Math.min(100, (Number(value) / (Number(max) || 1)) * 100))
  return (
    <div className={`progress-bar ${tone ? `progress-${tone}` : ''}`} title={`${Math.round(pct)}%`}>
      <span style={{ width: `${pct}%` }} />
    </div>
  )
}

export function PageFade({ children }) {
  return <div className="page-fade motion-fade-in">{children}</div>
}

export function PageHeader({ title, subtitle, actions }) {
  return (
    <div className="page-header">
      <div>
        <h1>{title}</h1>
        {subtitle ? <p className="subtitle">{subtitle}</p> : null}
      </div>
      {actions ? <div className="page-header-actions">{actions}</div> : null}
    </div>
  )
}

export function Kbd({ children }) {
  return <kbd className="kbd">{children}</kbd>
}

export function downloadCsv(filename, headers, rows) {
  const esc = (v) => {
    const s = v == null ? '' : String(v)
    if (/[",\n\r]/.test(s)) return `"${s.replace(/"/g, '""')}"`
    return s
  }
  const lines = [headers.map(esc).join(',')]
  for (const row of rows || []) lines.push(row.map(esc).join(','))
  const blob = new Blob([lines.join('\n')], { type: 'text/csv;charset=utf-8' })
  const a = document.createElement('a')
  a.href = URL.createObjectURL(blob)
  a.download = filename || 'export.csv'
  a.click()
  setTimeout(() => URL.revokeObjectURL(a.href), 2000)
}

export class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props)
    this.state = { error: null }
  }
  static getDerivedStateFromError(error) {
    return { error }
  }
  render() {
    if (this.state.error) {
      return (
        <div className="card" style={{ margin: 24 }}>
          <h2>Something went wrong</h2>
          <p className="muted">{String(this.state.error?.message || this.state.error)}</p>
          <button type="button" className="btn btn-primary" onClick={() => this.setState({ error: null })}>Try again</button>
        </div>
      )
    }
    return this.props.children
  }
}

export function ActionMenu({ label = 'Actions', items = [], align = 'right' }) {
  const [open, setOpen] = useState(false)
  const rootRef = useRef(null)
  useEffect(() => {
    if (!open) return undefined
    const onDoc = (e) => { if (!rootRef.current?.contains(e.target)) setOpen(false) }
    const onKey = (e) => { if (e.key === 'Escape') setOpen(false) }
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
    <div className="sa-action-menu" ref={rootRef} data-align={align} style={{ position: 'relative', display: 'inline-block' }}>
      <button type="button" className="btn btn-outline btn-sm" onClick={() => setOpen((v) => !v)} aria-expanded={open}>
        {label}
      </button>
      {open ? (
        <div className="card" style={{ position: 'absolute', zIndex: 40, right: align === 'right' ? 0 : 'auto', left: align === 'left' ? 0 : 'auto', minWidth: 160, padding: 6 }}>
          {visible.map((it) => (
            <button
              key={it.id || it.label}
              type="button"
              className="btn btn-ghost btn-sm"
              style={{ display: 'block', width: '100%', textAlign: 'left', color: it.danger ? 'var(--danger, #b91c1c)' : undefined }}
              disabled={it.disabled}
              onClick={() => { setOpen(false); try { it.onClick?.() } catch (e) { console.error(e) } }}
            >
              {it.label}
            </button>
          ))}
        </div>
      ) : null}
    </div>
  )
}

export function EditableCell({ value, onSave, placeholder = '', type = 'text', disabled = false }) {
  const [editing, setEditing] = useState(false)
  const [draft, setDraft] = useState(value ?? '')
  const inputRef = useRef(null)
  useEffect(() => { setDraft(value ?? '') }, [value])
  useEffect(() => {
    if (editing && inputRef.current) {
      inputRef.current.focus()
      inputRef.current.select?.()
    }
  }, [editing])
  if (disabled) return <span className="editable-cell muted">{value || placeholder || '—'}</span>
  if (!editing) {
    return (
      <button type="button" className="editable-cell" onClick={() => setEditing(true)} title="Click to edit">
        {value || <span className="muted">{placeholder || '—'}</span>}
      </button>
    )
  }
  const commit = async () => {
    setEditing(false)
    const next = type === 'number' ? Number(draft) : String(draft ?? '')
    if (String(next) === String(value ?? '')) return
    try { await onSave?.(next) } catch (e) { console.error(e); setDraft(value ?? '') }
  }
  return (
    <input
      ref={inputRef}
      className="input editable-cell-input"
      type={type}
      value={draft ?? ''}
      placeholder={placeholder}
      onChange={(e) => setDraft(e.target.value)}
      onBlur={commit}
      onKeyDown={(e) => {
        if (e.key === 'Enter') { e.preventDefault(); commit() }
        if (e.key === 'Escape') { setDraft(value ?? ''); setEditing(false) }
      }}
    />
  )
}

export function SelectCell({ value, options = [], onChange, disabled }) {
  return (
    <select className="input select-cell" value={value ?? ''} disabled={disabled} onChange={(e) => onChange?.(e.target.value)}>
      {options.map((o) => {
        const id = typeof o === 'object' ? o.id : o
        const label = typeof o === 'object' ? o.label : o
        return <option key={id} value={id}>{label}</option>
      })}
    </select>
  )
}

export function DataTable({ children, sticky = true, className = '' }) {
  return (
    <div className={`data-table-wrap ${sticky ? 'sticky-head' : ''} ${className}`}>
      <table className="table data-table">{children}</table>
    </div>
  )
}

export { default as Modal } from './Modal'
