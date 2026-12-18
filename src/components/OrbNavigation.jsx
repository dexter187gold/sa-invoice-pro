import React, { useEffect, useRef, useState } from 'react'
import { NavLink, useNavigate, useLocation } from 'react-router-dom'
import AppLogo from './AppLogo'
import { ROOT_NAV } from './shellNav'
import { canAccessPath } from '../lib/accessControl'

const LEFT = [
  { to: '/invoices/new', label: 'New invoice', icon: '＋' },
  { to: '/invoices', label: 'Invoices', icon: '▤' },
  { to: '/clients', label: 'Clients', icon: '♙' },
  { to: '/tickets', label: 'Job cards', icon: '⚒' },
  { to: '/quotes', label: 'Quotes', icon: '▧' },
]
const RIGHT = [
  { to: '/payments', label: 'Payments', icon: 'R' },
  { to: '/expenses', label: 'Expenses', icon: '↗' },
  { to: '/inbox', label: 'Inbox', icon: '✉' },
  { to: '/reports', label: 'Reports', icon: '▥' },
  { to: '/settings', label: 'Settings', icon: '⚙' },
]

const DOUBLE_TAP_MS = 340

export default function OrbNavigation({ accessStatus, isOwner = false }) {
  // Always start collapsed — login, signup, refresh, cold load
  const [flowOpen, setFlowOpen] = useState(false)
  const [menuOpen, setMenuOpen] = useState(false)
  const [gestureHint, setGestureHint] = useState('')
  const touch = useRef(null)
  const clickTimer = useRef(null)
  const lastTapAt = useRef(0)
  const suppressClick = useRef(false)
  const nav = useNavigate()
  const location = useLocation()

  const collapseAll = () => {
    setMenuOpen(false)
    setFlowOpen(false)
  }

  // Route change, refresh, login/signup: hide side icons + menu
  useEffect(() => {
    collapseAll()
  }, [location.pathname, location.search])

  useEffect(() => {
    const onPageShow = () => collapseAll()
    const onVisible = () => {
      if (document.visibilityState === 'visible') {
        // Do not force-close mid-session; only ensure we never restore an open state from bfcache
      }
    }
    window.addEventListener('pageshow', onPageShow)
    document.addEventListener('visibilitychange', onVisible)
    return () => {
      window.removeEventListener('pageshow', onPageShow)
      document.removeEventListener('visibilitychange', onVisible)
      if (clickTimer.current) window.clearTimeout(clickTimer.current)
    }
  }, [])

  const menuItems = ROOT_NAV.filter((item) =>
    item.to !== '/dev-portal' && canAccessPath(item.to, accessStatus, isOwner),
  )

  useEffect(() => {
    if (!menuOpen) return undefined
    const previousOverflow = document.body.style.overflow
    const previousOverscroll = document.body.style.overscrollBehavior
    document.body.style.overflow = 'hidden'
    document.body.style.overscrollBehavior = 'none'
    return () => {
      document.body.style.overflow = previousOverflow
      document.body.style.overscrollBehavior = previousOverscroll
    }
  }, [menuOpen])

  const start = (event) => {
    const point = event.touches?.[0]
    if (!point) return
    touch.current = { x: point.clientX, y: point.clientY, time: Date.now() }
    suppressClick.current = false
  }

  const end = (event) => {
    if (!touch.current) return
    const point = event.changedTouches?.[0]
    const origin = touch.current
    touch.current = null
    if (!point) return
    const dx = point.clientX - origin.x
    const dy = point.clientY - origin.y
    if (Date.now() - origin.time > 900 || Math.max(Math.abs(dx), Math.abs(dy)) < 48) return
    suppressClick.current = true
    if (Math.abs(dy) > Math.abs(dx) * 1.15) {
      if (dy < -48) {
        // Swipe up → main menu (same as double-tap)
        setFlowOpen(false)
        setMenuOpen(true)
        setGestureHint('Main menu')
      } else {
        collapseAll()
        setGestureHint('Navigation hidden')
      }
    } else if (Math.abs(dx) >= 58) {
      setMenuOpen(false)
      setFlowOpen(false)
      const destination = dx < 0 ? '/invoices/new' : '/tickets'
      setGestureHint(dx < 0 ? 'New invoice' : 'Create job card')
      nav(destination)
    }
    window.setTimeout(() => { suppressClick.current = false; setGestureHint('') }, 650)
  }

  /** Single tap/click → expand or hide left/right shortcut icons */
  const toggleFlow = () => {
    setMenuOpen(false)
    setFlowOpen((value) => !value)
    setGestureHint('')
  }

  /** Double tap/click → open or close the full orb menu */
  const toggleMenu = () => {
    if (clickTimer.current) {
      window.clearTimeout(clickTimer.current)
      clickTimer.current = null
    }
    setFlowOpen(false)
    setMenuOpen((value) => !value)
    setGestureHint('')
  }

  const handleClick = (event) => {
    if (suppressClick.current) return
    event.preventDefault?.()

    // Prefer event.detail for mouse double-clicks; also track timing for touch
    const now = Date.now()
    const isDoubleByDetail = event.detail > 1
    const isDoubleByTiming = now - lastTapAt.current > 0 && now - lastTapAt.current < DOUBLE_TAP_MS

    if (isDoubleByDetail || isDoubleByTiming) {
      lastTapAt.current = 0
      toggleMenu()
      return
    }

    lastTapAt.current = now
    if (clickTimer.current) window.clearTimeout(clickTimer.current)
    // Delay single-tap action so a second tap can become double-tap
    clickTimer.current = window.setTimeout(() => {
      clickTimer.current = null
      toggleFlow()
    }, DOUBLE_TAP_MS)
  }

  const handleDoubleClick = (event) => {
    // Native dblclick (desktop) — cancel pending single and toggle menu
    event.preventDefault?.()
    lastTapAt.current = 0
    toggleMenu()
  }

  const renderRail = (items, side) => (
    <div
      className={'orb-rail orb-rail-' + side + (flowOpen ? ' is-expanded' : ' is-collapsed')}
      aria-hidden={!flowOpen}
      aria-label={side === 'left' ? 'Primary shortcuts' : 'Quick access'}
    >
      {items.map((item) => (
        <NavLink
          key={item.to}
          to={item.to}
          tabIndex={flowOpen ? 0 : -1}
          className={({ isActive }) => 'orb-shortcut' + (isActive ? ' active' : '')}
          title={item.label}
          aria-label={item.label}
        >
          <span className="orb-shortcut-icon" aria-hidden="true">{item.icon}</span>
          <span className="orb-shortcut-label">{item.label}</span>
        </NavLink>
      ))}
    </div>
  )

  return (
    <>
      <style>{`
        .sa-orb-dock{position:fixed;z-index:80;left:0;right:0;bottom:calc(7px + env(safe-area-inset-bottom,0px));display:flex;align-items:center;justify-content:center;gap:clamp(5px,1.4vw,18px);padding:0 8px;pointer-events:none}
        /* Collapsed: icons tucked into the orb (invisible, no hit target) */
        .orb-rail{position:absolute;top:50%;display:flex;align-items:center;gap:clamp(3px,.7vw,10px);max-width:calc((100vw - 104px)/2);min-width:0;overflow:hidden;scrollbar-width:none;overscroll-behavior-x:contain;-webkit-overflow-scrolling:touch;pointer-events:none;padding:7px 2px;opacity:0;visibility:hidden;transform:translateY(-50%) scale(0.12);transition:opacity .28s ease,transform .42s cubic-bezier(.18,.85,.25,1),visibility .28s;will-change:transform,opacity}
        .orb-rail-left{left:6px;transform-origin:right center;transform:translate(calc(50vw - 50% - 6px), -50%) scale(0.08)}
        .orb-rail-right{right:6px;transform-origin:left center;transform:translate(calc(50% - 50vw + 6px), -50%) scale(0.08)}
        /* Expanded: animate outward to left / right positions */
        .sa-orb-dock.is-flow-open .orb-rail,
        .orb-rail.is-expanded{opacity:1;visibility:visible;pointer-events:auto;transform:translateY(-50%) scale(1)}
        .sa-orb-dock.is-flow-open .orb-rail-left,
        .orb-rail-left.is-expanded{transform:translate(0,-50%) scale(1)}
        .sa-orb-dock.is-flow-open .orb-rail-right,
        .orb-rail-right.is-expanded{transform:translate(0,-50%) scale(1)}
        .orb-rail::-webkit-scrollbar{display:none}
        .orb-shortcut{flex:0 0 auto;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:3px;min-width:48px;padding:5px 7px;border:1px solid transparent;border-radius:12px;color:var(--text);text-decoration:none;background:color-mix(in srgb,var(--card,#111827) 88%,transparent);backdrop-filter:blur(16px);font:inherit;cursor:pointer;-webkit-tap-highlight-color:transparent;transition:transform .2s ease,opacity .2s ease}
        .sa-orb-dock.is-flow-open .orb-shortcut{animation:orbShortcutOut .38s cubic-bezier(.18,.85,.25,1) both}
        .sa-orb-dock.is-flow-open .orb-rail-left .orb-shortcut:nth-child(1){animation-delay:20ms}
        .sa-orb-dock.is-flow-open .orb-rail-left .orb-shortcut:nth-child(2){animation-delay:45ms}
        .sa-orb-dock.is-flow-open .orb-rail-left .orb-shortcut:nth-child(3){animation-delay:70ms}
        .sa-orb-dock.is-flow-open .orb-rail-left .orb-shortcut:nth-child(4){animation-delay:95ms}
        .sa-orb-dock.is-flow-open .orb-rail-left .orb-shortcut:nth-child(5){animation-delay:120ms}
        .sa-orb-dock.is-flow-open .orb-rail-right .orb-shortcut:nth-child(1){animation-delay:20ms}
        .sa-orb-dock.is-flow-open .orb-rail-right .orb-shortcut:nth-child(2){animation-delay:45ms}
        .sa-orb-dock.is-flow-open .orb-rail-right .orb-shortcut:nth-child(3){animation-delay:70ms}
        .sa-orb-dock.is-flow-open .orb-rail-right .orb-shortcut:nth-child(4){animation-delay:95ms}
        .sa-orb-dock.is-flow-open .orb-rail-right .orb-shortcut:nth-child(5){animation-delay:120ms}
        @keyframes orbShortcutOut{from{opacity:0;transform:scale(.5)}to{opacity:1;transform:scale(1)}}
        .orb-shortcut.active{border-color:color-mix(in srgb,var(--green,#16a34a) 55%,transparent);color:var(--green,#16a34a);background:color-mix(in srgb,var(--green,#16a34a) 12%,var(--card,#111827))}
        .orb-shortcut-icon{font-size:19px;line-height:1.15;font-weight:800}.orb-shortcut-label{font-size:9px;font-weight:700;white-space:nowrap}
        .sa-orb-trigger{touch-action:manipulation;user-select:none;-webkit-user-select:none;pointer-events:auto;position:relative;flex:0 0 76px;width:76px;height:76px;border-radius:50%;border:1px solid rgba(255,255,255,.75);padding:5px;display:grid;place-items:center;background:radial-gradient(circle at 34% 24%,#ffffff 0%,#d8fff0 8%,#168c61 34%,#07553d 66%,#062d27 100%);box-shadow:0 0 0 3px #12b98135,0 0 18px 7px #10b98170,0 10px 28px #0008;cursor:pointer;-webkit-tap-highlight-color:transparent;transition:transform .18s ease,box-shadow .18s ease}
        .sa-orb-trigger:active{transform:scale(.94)}
        .sa-orb-trigger img{width:54px!important;height:54px!important;border-radius:50%;object-fit:cover;pointer-events:none}
        .sa-orb-menu{position:absolute;bottom:88px;left:50%;transform:translateX(-50%);width:min(420px,calc(100vw - 20px));max-height:min(70vh,520px);overflow:auto;padding:14px 12px 16px;border-radius:22px;background:color-mix(in srgb,var(--card,#0f172a) 92%,transparent);border:1px solid rgba(255,255,255,.12);box-shadow:0 18px 50px #000a;backdrop-filter:blur(18px);pointer-events:auto;animation:orbMenuIn .28s ease both;z-index:90}
        @keyframes orbMenuIn{from{opacity:0;transform:translateX(-50%) translateY(12px) scale(.94)}to{opacity:1;transform:translateX(-50%) translateY(0) scale(1)}}
        .sa-orb-backdrop{position:fixed;inset:0;z-index:70;border:0;background:rgba(2,6,12,.45);backdrop-filter:blur(2px);cursor:pointer}
        .sa-orb-menu-head{display:flex;align-items:center;gap:10px;margin-bottom:10px;padding:0 4px}.sa-orb-menu-head strong{display:block;font-size:14px}.sa-orb-menu-head span{display:block;font-size:10px;color:var(--muted)}
        .sa-orb-grid{display:flex;flex-wrap:wrap;justify-content:center;align-items:center;gap:clamp(10px,2.2vw,20px);padding:6px 2px}
        .sa-orb-grid a{position:relative;display:flex;flex:0 0 clamp(70px,15vw,104px);min-height:82px;flex-direction:column;align-items:center;justify-content:center;gap:8px;padding:9px 5px;border:1px solid transparent;border-radius:18px;background:transparent;color:var(--text);text-decoration:none;font-size:11px;font-weight:700;text-align:center;text-shadow:0 2px 8px #000b;animation:orbItemIn .36s both;transition:transform .18s ease,color .18s ease,background .18s ease}
        .sa-orb-grid a span:first-child{display:grid;place-items:center;width:48px;height:48px;border-radius:50%;font-size:25px;line-height:1;background:rgba(255,255,255,.09);border:1px solid rgba(255,255,255,.24);box-shadow:0 5px 18px #0003;backdrop-filter:blur(12px);text-shadow:none}
        .sa-orb-grid a:nth-child(3n+1){animation-delay:35ms}.sa-orb-grid a:nth-child(3n+2){animation-delay:75ms}.sa-orb-grid a:nth-child(3n){animation-delay:115ms}
        @keyframes orbItemIn{from{opacity:0;transform:translateY(16px) scale(.86)}to{opacity:1;transform:translateY(0) scale(1)}}
        .sa-orb-menu a:hover,.sa-orb-grid a:focus-visible,.sa-orb-grid a:active{color:var(--green,#16a34a);background:rgba(16,185,129,.10);outline:none;transform:translateY(-3px) scale(1.04)}
        .sa-orb-hint{position:absolute;bottom:88px;left:50%;transform:translateX(-50%);white-space:nowrap;padding:7px 12px;border-radius:99px;background:#064e3b;color:white;font-size:11px;font-weight:800;box-shadow:0 4px 20px #0005;pointer-events:none;z-index:85}
        @media(max-width:520px){.sa-orb-dock{gap:3px}.orb-rail{max-width:calc((100vw - 88px)/2);gap:1px}.orb-shortcut{min-width:42px;padding:5px 4px}.orb-shortcut-label{font-size:8px}.sa-orb-trigger{width:68px;height:68px;flex-basis:68px}.sa-orb-trigger img{width:48px!important;height:48px!important}.sa-orb-menu{bottom:80px}}
        @media(prefers-reduced-motion:reduce){.sa-orb-menu,.sa-orb-grid a,.orb-shortcut{animation:none!important}.orb-rail,.sa-orb-trigger{transition:none}}
        html.nav-bottom .main{padding-bottom:calc(108px + env(safe-area-inset-bottom,0px))!important} html.nav-bottom,html.nav-bottom body{overscroll-behavior-y:none} .sa-orb-dock{touch-action:pan-x}
      `}</style>
      <nav className={'sa-orb-dock' + (flowOpen ? ' is-flow-open' : '')} aria-label="SA Invoice Pro navigation">
        {renderRail(LEFT.filter((item) => canAccessPath(item.to, accessStatus, isOwner)), 'left')}
        <div style={{ position: 'relative', flex: '0 0 76px', display: 'grid', placeItems: 'center' }}>
          {menuOpen ? (
            <div className="sa-orb-menu" id="sa-orb-main-menu" role="dialog" aria-label="Main menu"
              onTouchStart={(event) => event.stopPropagation()} onTouchMove={(event) => event.stopPropagation()}>
              <div className="sa-orb-menu-head"><AppLogo size={30}/><div><strong>SA Invoice Pro</strong><span>Choose where you want to go</span></div></div>
              <div className="sa-orb-grid">
                {menuItems.map((item) => (
                  <NavLink key={item.to} to={item.to} onClick={() => setMenuOpen(false)}>
                    <span aria-hidden="true">{item.icon}</span><span>{item.label}</span>
                  </NavLink>
                ))}
                <a href="https://sa-invoice.pages.dev/" target="_blank" rel="noopener noreferrer"
                  aria-label="Open SA Invoice Pro public website in a new tab" onClick={() => setMenuOpen(false)}>
                  <span aria-hidden="true">🌐</span><span>SA Invoice Pro website</span>
                </a>
              </div>
            </div>
          ) : null}
          {gestureHint ? <span className="sa-orb-hint" role="status" aria-live="polite">{gestureHint}</span> : null}
          <button type="button" className="sa-orb-trigger"
            onTouchStart={start} onTouchMove={(event) => event.preventDefault()}
            onTouchEnd={end} onTouchCancel={() => { touch.current = null }}
            onClick={handleClick} onDoubleClick={handleDoubleClick}
            onKeyDown={(event) => { if (event.altKey && event.key.toLowerCase() === "m") { event.preventDefault(); toggleMenu() } }}
            aria-label="Navigation orb. Activate to show shortcuts; press Alt plus M to open the main menu."
            aria-haspopup="dialog" aria-controls="sa-orb-main-menu" aria-keyshortcuts="Alt+M"
            aria-expanded={menuOpen || flowOpen}
            title="Single tap: shortcuts · Double tap: main menu · Alt+M: main menu · Swipe up: menu">
            <AppLogo size={54}/>
          </button>
        </div>
        {renderRail(RIGHT.filter((item) => canAccessPath(item.to, accessStatus, isOwner)), 'right')}
      </nav>
      {menuOpen ? <button type="button" aria-label="Close main menu" onClick={() => setMenuOpen(false)} className="sa-orb-backdrop" /> : null}
    </>
  )
}
