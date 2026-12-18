import React, { useEffect, useMemo, useState } from 'react'
import { NavLink, useLocation } from 'react-router-dom'
import AppLogo from './AppLogo'
import { ROOT_NAV } from './shellNav'
import { canAccessPath } from '../lib/accessControl'

const CATEGORIES = [
  { id: 'overview', label: 'Overview', icon: '⌂', description: 'Your workspace at a glance', paths: ['/', '/dashboard'] },
  { id: 'invoicing', label: 'Invoicing & Quotes', icon: '▤', description: 'Create, send and manage documents', paths: ['/invoices', '/invoices/new', '/quotes', '/quotes/new', '/recurring', '/bank'] },
  { id: 'clients', label: 'Clients & Portals', icon: '♙', description: 'Customer records and portal access', paths: ['/clients', '/portal-admin', '/inbox'] },
  { id: 'jobs', label: 'Jobs & Tickets', icon: '⚒', description: 'Job cards, technicians and services', paths: ['/tickets', '/tickets/bill', '/field', '/products'] },
  { id: 'finance', label: 'Payments & Finance', icon: 'R', description: 'Money in, expenses and accounts', paths: ['/payments', '/expenses', '/accounting', '/payroll', '/employees', '/branches'] },
  { id: 'communications', label: 'Communications', icon: '✉', description: 'Customer messages and follow-ups', paths: ['/inbox', '/wa-chase', '/wa-templates', '/sms'] },
  { id: 'insights', label: 'Reports & Documents', icon: '▥', description: 'Business insights and files', paths: ['/reports', '/documents', '/content-studio'] },
  { id: 'settings', label: 'Settings & Administration', icon: '⚙', description: 'Workspace, security and support', paths: ['/settings', '/privacy', '/owner-console', '/owner-recovery', '/license', '/support', '/about'] },
]

// Supplemental routes stay local to the orb: no global sidebar or backend contract changes.
const CATEGORY_FALLBACKS = {
  '/employees': { to: '/employees', label: 'Employees', icon: '👥' },
  '/branches': { to: '/branches', label: 'Branches', icon: '🏢' },
  '/sms': { to: '/sms', label: 'SMS gateway', icon: '📨' },
  '/payroll': { to: '/payroll', label: 'Payroll', icon: '💼' },
  '/owner-recovery': { to: '/owner-recovery', label: 'Owner recovery', icon: '🛡️' },
}

function readNavigationStyle() {
  try {
    const value = JSON.parse(localStorage.getItem('sa_nav_prefs') || '{}').navigationStyle
    return value === 'smart-dock' ? 'smart-dock' : 'command-hub'
  } catch {
    return 'command-hub'
  }
}

export default function OrbNavigation({ accessStatus, isOwner = false, navigationStyle = 'command-hub' }) {
  const [menuOpen, setMenuOpen] = useState(false)
  const [activeCategory, setActiveCategory] = useState(null)
  const [gestureHint, setGestureHint] = useState('')
  const [style, setStyle] = useState(() => navigationStyle || readNavigationStyle())
  const touch = React.useRef(null)
  const nav = useLocation()

  useEffect(() => setStyle(navigationStyle || readNavigationStyle()), [navigationStyle])
  useEffect(() => {
    setMenuOpen(false)
    setActiveCategory(null)
    setGestureHint('')
  }, [nav.pathname, nav.search])

  useEffect(() => {
    const onPrefs = (event) => setStyle(event.detail?.navigationStyle === 'smart-dock' ? 'smart-dock' : 'command-hub')
    window.addEventListener('sa-nav-prefs', onPrefs)
    const onPageShow = () => { setMenuOpen(false); setActiveCategory(null) }
    window.addEventListener('pageshow', onPageShow)
    return () => {
      window.removeEventListener('sa-nav-prefs', onPrefs)
      window.removeEventListener('pageshow', onPageShow)
    }
  }, [])

  const visibleItems = useMemo(
    () => ROOT_NAV.filter((item) => item.to !== '/dev-portal' && canAccessPath(item.to, accessStatus, isOwner)),
    [accessStatus, isOwner],
  )
  const categories = useMemo(() => CATEGORIES.map((category) => ({
    ...category,
    items: category.paths
      .map((path) => {
        const registered = visibleItems.find((item) => item.to === path)
        if (registered) return registered
        const fallback = CATEGORY_FALLBACKS[path]
        return fallback && canAccessPath(path, accessStatus, isOwner) ? fallback : null
      })
      .filter((item, index, all) => item && all.findIndex((entry) => entry.to === item.to) === index),
  })).filter((category) => category.items.length), [visibleItems])
  const selected = categories.find((category) => category.id === activeCategory)

  const openMenu = () => {
    setMenuOpen(true)
    setActiveCategory(null)
    setGestureHint('')
  }
  const closeMenu = () => {
    setMenuOpen(false)
    setActiveCategory(null)
    setGestureHint('')
  }
  const toggleMenu = () => menuOpen ? closeMenu() : openMenu()

  const start = (event) => {
    const point = event.touches?.[0]
    if (point) touch.current = { x: point.clientX, y: point.clientY, time: Date.now() }
  }
  const end = (event) => {
    if (!touch.current) return
    const origin = touch.current
    touch.current = null
    const point = event.changedTouches?.[0]
    if (!point || Date.now() - origin.time > 900) return
    const dx = point.clientX - origin.x
    const dy = point.clientY - origin.y
    if (Math.abs(dy) > Math.abs(dx) * 1.15 && dy < -48) {
      openMenu()
      setGestureHint('Navigation opened')
    } else if (Math.abs(dy) > Math.abs(dx) * 1.15 && dy > 48) {
      closeMenu()
    }
  }

  return (
    <>
      <style>{`
        .sa-orb-dock{position:fixed;z-index:80;left:0;right:0;bottom:calc(8px + env(safe-area-inset-bottom,0px));display:flex;align-items:center;justify-content:center;pointer-events:none;padding:0 12px}
        .sa-orb-trigger{pointer-events:auto;touch-action:manipulation;user-select:none;-webkit-user-select:none;width:76px;height:76px;flex:0 0 76px;border-radius:50%;border:1px solid rgba(184,255,217,.72);padding:5px;display:grid;place-items:center;background:radial-gradient(circle at 34% 24%,#f4fff9 0%,#b8ffd9 7%,#20d98a 31%,#0d6a49 62%,#071b14 100%);box-shadow:0 0 0 3px rgba(32,217,138,.16),0 0 22px 8px rgba(32,217,138,.34),0 10px 28px #0008;cursor:pointer;transition:transform .18s ease,box-shadow .18s ease}
        .sa-orb-trigger:active{transform:scale(.94)}
        .sa-orb-trigger img{width:54px!important;height:54px!important;border-radius:50%;object-fit:cover;pointer-events:none}
        .sa-orb-menu{position:absolute;bottom:88px;left:50%;transform:translateX(-50%);width:min(520px,calc(100vw - 20px));max-height:min(72vh,620px);overflow:hidden;display:flex;flex-direction:column;padding:16px;border-radius:24px;background:linear-gradient(145deg,rgba(13,43,32,.97),rgba(7,27,20,.97));border:1px solid rgba(184,255,217,.2);box-shadow:0 22px 60px rgba(0,0,0,.58),0 0 32px rgba(32,217,138,.10);backdrop-filter:blur(22px);pointer-events:auto;z-index:90;color:#eafff3;animation:emeraldMenuIn .24s ease both}
        @keyframes emeraldMenuIn{from{opacity:0;transform:translateX(-50%) translateY(12px) scale(.97)}to{opacity:1;transform:translateX(-50%) translateY(0) scale(1)}}
        .sa-orb-menu-head{display:flex;align-items:center;gap:11px;padding:0 2px 13px;border-bottom:1px solid rgba(184,255,217,.13);flex:0 0 auto}
        .sa-orb-menu-head strong{display:block;font-size:15px;letter-spacing:.01em}.sa-orb-menu-head span{display:block;margin-top:2px;color:#b8d9c8;font-size:11px}
        .sa-orb-menu-body{display:flex;gap:12px;min-height:0;overflow:hidden;padding-top:13px}
        .sa-orb-categories{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:9px;overflow:auto;align-content:start;min-height:0}
        .sa-orb-category{min-width:0;display:flex;align-items:center;gap:10px;text-align:left;padding:11px;border:1px solid rgba(184,255,217,.12);border-radius:16px;background:rgba(255,255,255,.045);color:#eafff3;cursor:pointer;min-height:66px;transition:background .18s,border-color .18s,transform .18s}
        .sa-orb-category:hover,.sa-orb-category:focus-visible,.sa-orb-category[aria-pressed=true]{background:rgba(32,217,138,.13);border-color:rgba(32,217,138,.55);outline:2px solid transparent}
        .sa-orb-category-icon{width:38px;height:38px;flex:0 0 38px;display:grid;place-items:center;border-radius:12px;background:rgba(32,217,138,.13);color:#b8ffd9;font-size:20px}
        .sa-orb-category-copy{min-width:0}.sa-orb-category-copy strong{display:block;font-size:12px;line-height:1.25}.sa-orb-category-copy small{display:block;color:#a9cbbb;font-size:10px;line-height:1.3;margin-top:3px}
        .sa-orb-tools-panel{display:flex;flex-direction:column;min-width:0;flex:1;overflow:auto}
        .sa-orb-panel-head{display:flex;align-items:center;gap:9px;margin-bottom:11px}
        .sa-orb-back{min-width:40px;min-height:40px;border:1px solid rgba(184,255,217,.2);border-radius:12px;background:rgba(255,255,255,.06);color:#eafff3;font-size:18px;cursor:pointer}
        .sa-orb-panel-title{min-width:0}.sa-orb-panel-title strong{display:block;font-size:14px}.sa-orb-panel-title span{display:block;color:#a9cbbb;font-size:10px;margin-top:2px}
        .sa-orb-tools-grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:9px;align-content:start}
        .sa-orb-tools-grid a{min-width:0;min-height:88px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:7px;padding:9px 5px;border:1px solid rgba(184,255,217,.12);border-radius:15px;background:rgba(255,255,255,.045);color:#eafff3;text-decoration:none;text-align:center;font-size:11px;font-weight:700;transition:transform .18s,background .18s,border-color .18s}
        .sa-orb-tools-grid a span:first-child{display:grid;place-items:center;width:38px;height:38px;border-radius:12px;background:rgba(32,217,138,.14);color:#b8ffd9;font-size:21px}
        .sa-orb-tools-grid a:hover,.sa-orb-tools-grid a:focus-visible{background:rgba(32,217,138,.13);border-color:rgba(32,217,138,.5);transform:translateY(-2px);outline:2px solid #20d98a}
        .sa-orb-layout-dock .sa-orb-menu-body{display:grid;grid-template-columns:minmax(138px, .82fr) minmax(0,1.5fr)}
        .sa-orb-layout-dock .sa-orb-categories{display:flex;flex-direction:column;gap:6px}
        .sa-orb-layout-dock .sa-orb-category{min-height:48px;padding:7px 9px;border-radius:12px}
        .sa-orb-layout-dock .sa-orb-category-icon{width:32px;height:32px;flex-basis:32px;font-size:17px;border-radius:10px}
        .sa-orb-layout-hub .sa-orb-menu-body{display:flex;flex-direction:column}
        .sa-orb-layout-hub .sa-orb-tools-panel{min-height:0}
        .sa-orb-layout-hub .sa-orb-categories{grid-template-columns:repeat(2,minmax(0,1fr))}
        .sa-orb-backdrop{position:fixed;inset:0;z-index:70;border:0;background:rgba(2,10,7,.55);backdrop-filter:blur(3px);cursor:pointer}
        .sa-orb-hint{position:absolute;bottom:88px;left:50%;transform:translateX(-50%);white-space:nowrap;padding:7px 12px;border-radius:99px;background:#0d6a49;color:#fff;font-size:11px;font-weight:800;z-index:85}
        @media(min-width:600px){.sa-orb-menu{width:min(600px,calc(100vw - 32px));padding:18px}.sa-orb-layout-hub .sa-orb-categories{grid-template-columns:repeat(4,minmax(0,1fr))}.sa-orb-layout-hub .sa-orb-category{flex-direction:column;align-items:flex-start;min-height:112px}.sa-orb-layout-hub .sa-orb-category-icon{width:44px;height:44px;font-size:23px}}
        @media(max-width:520px){.sa-orb-trigger{width:68px;height:68px;flex-basis:68px}.sa-orb-trigger img{width:48px!important;height:48px!important}.sa-orb-menu{bottom:80px;padding:12px;border-radius:20px;max-height:min(74vh,620px)}.sa-orb-layout-dock .sa-orb-menu-body{grid-template-columns:minmax(112px,.8fr) minmax(0,1.4fr)}.sa-orb-category{gap:7px;padding:8px}.sa-orb-category-icon{width:32px;height:32px;flex-basis:32px;font-size:17px}.sa-orb-category-copy strong{font-size:10px}.sa-orb-category-copy small{display:none}.sa-orb-tools-grid{grid-template-columns:repeat(2,minmax(0,1fr))}.sa-orb-tools-grid a{min-height:78px;font-size:10px}}
        @media(max-width:360px){.sa-orb-layout-dock .sa-orb-menu-body{display:flex;flex-direction:column}.sa-orb-layout-dock .sa-orb-categories{flex-direction:row;overflow-x:auto;overflow-y:hidden;padding-bottom:5px}.sa-orb-layout-dock .sa-orb-category{flex:0 0 auto;min-width:118px}.sa-orb-layout-dock .sa-orb-tools-grid{grid-template-columns:repeat(3,minmax(0,1fr))}}
        @media(prefers-reduced-motion:reduce){.sa-orb-menu,.sa-orb-trigger,.sa-orb-category,.sa-orb-tools-grid a{animation:none!important;transition:none!important}}
        html.nav-bottom .main{padding-bottom:calc(108px + env(safe-area-inset-bottom,0px))!important}
        html.nav-bottom,html.nav-bottom body{overscroll-behavior-y:none}
      `}</style>
      <nav className="sa-orb-dock" aria-label="SA Invoice Pro navigation">
        <div style={{position:'relative',display:'grid',placeItems:'center',flex:'0 0 76px'}}>
          {menuOpen ? (
            <section className={'sa-orb-menu sa-orb-layout-' + (style === 'smart-dock' ? 'dock' : 'hub')} role="dialog" aria-modal="true" aria-label="Main navigation menu">
              <header className="sa-orb-menu-head"><AppLogo size={34}/><div><strong>SA Invoice Pro</strong><span>{selected ? selected.label : 'Choose a category to continue'}</span></div></header>
              <div className="sa-orb-menu-body">
                {(style === 'smart-dock' || !selected) ? (
                  <div className="sa-orb-categories" aria-label="Navigation categories">
                    {categories.map((category) => (
                      <button key={category.id} type="button" className="sa-orb-category" aria-pressed={activeCategory === category.id} onClick={() => setActiveCategory(category.id)}>
                        <span className="sa-orb-category-icon" aria-hidden="true">{category.icon}</span>
                        <span className="sa-orb-category-copy"><strong>{category.label}</strong><small>{category.description}</small></span>
                      </button>
                    ))}
                  </div>
                ) : null}
                {selected ? (
                  <div className="sa-orb-tools-panel">
                    <div className="sa-orb-panel-head">
                      <button type="button" className="sa-orb-back" onClick={() => setActiveCategory(null)} aria-label="Back to all navigation categories">←</button>
                      <div className="sa-orb-panel-title"><strong>{selected.label}</strong><span>{selected.items.length} available {selected.items.length === 1 ? 'tool' : 'tools'}</span></div>
                    </div>
                    <div className="sa-orb-tools-grid">
                      {selected.items.map((item) => (
                        <NavLink key={item.to} to={item.to} onClick={closeMenu}>
                          <span aria-hidden="true">{item.icon}</span><span>{item.label}</span>
                        </NavLink>
                      ))}
                    </div>
                  </div>
                ) : (
                  <div className="sa-orb-tools-panel" aria-live="polite">
                    <div className="sa-orb-panel-title"><strong>Workspace categories</strong><span>Select a category to reveal its tools in this panel.</span></div>
                  </div>
                )}
              </div>
            </section>
          ) : null}
          {gestureHint ? <span className="sa-orb-hint" role="status" aria-live="polite">{gestureHint}</span> : null}
          <button type="button" className="sa-orb-trigger" onTouchStart={start} onTouchEnd={end} onTouchCancel={() => { touch.current = null }} onClick={toggleMenu}
            aria-label={menuOpen ? 'Close navigation menu' : 'Open navigation menu'} aria-haspopup="dialog" aria-expanded={menuOpen}
            title="Swipe up or tap to open navigation">
            <AppLogo size={54}/>
          </button>
        </div>
      </nav>
      {menuOpen ? <button type="button" aria-label="Close navigation menu" onClick={closeMenu} className="sa-orb-backdrop" /> : null}
    </>
  )
}
