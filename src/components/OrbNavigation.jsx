import React, { useEffect, useMemo, useRef, useState } from 'react'
import { NavLink, useLocation } from 'react-router-dom'
import AppLogo from './AppLogo'
import { getOrbNavCatalog } from '../lib/orbNavCatalog'

function readNavigationStyle() {
  try {
    return JSON.parse(localStorage.getItem('sa_nav_prefs') || '{}').navigationStyle === 'smart-dock'
      ? 'smart-dock'
      : 'command-hub'
  } catch {
    return 'command-hub'
  }
}

export default function OrbNavigation({
  accessStatus,
  isOwner = false,
  businessTypeId,
  navigationStyle = 'command-hub',
}) {
  const [menuOpen, setMenuOpen] = useState(false)
  const [activeCategory, setActiveCategory] = useState(null)
  const [style, setStyle] = useState(() => navigationStyle || readNavigationStyle())
  const touch = useRef(null)
  const suppressClickUntil = useRef(0)
  const nav = useLocation()

  useEffect(() => setStyle(navigationStyle || readNavigationStyle()), [navigationStyle])

  useEffect(() => {
    setMenuOpen(false)
    setActiveCategory(null)
  }, [nav.pathname, nav.search])

  useEffect(() => {
    const onPrefs = (event) => {
      setStyle(event.detail?.navigationStyle === 'smart-dock' ? 'smart-dock' : 'command-hub')
    }
    const onPageShow = () => {
      setMenuOpen(false)
      setActiveCategory(null)
    }
    window.addEventListener('sa-nav-prefs', onPrefs)
    window.addEventListener('pageshow', onPageShow)
    return () => {
      window.removeEventListener('sa-nav-prefs', onPrefs)
      window.removeEventListener('pageshow', onPageShow)
    }
  }, [])

  useEffect(() => {
    if (!menuOpen) return undefined
    const onKeyDown = (event) => {
      if (event.key === 'Escape') {
        setMenuOpen(false)
        setActiveCategory(null)
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [menuOpen])

  const catalog = useMemo(
    () => getOrbNavCatalog({ status: accessStatus, isOwner, businessTypeId }),
    [accessStatus, isOwner, businessTypeId],
  )
  const categories = catalog.categories
  const selected = categories.find((category) => category.id === activeCategory)

  const openMenu = () => {
    setMenuOpen(true)
    setActiveCategory(null)
  }
  const closeMenu = () => {
    setMenuOpen(false)
    setActiveCategory(null)
  }
  const handleTriggerClick = () => {
    if (Date.now() < suppressClickUntil.current) return
    if (menuOpen) closeMenu()
    else openMenu()
  }
  const handleTouchStart = (event) => {
    const point = event.touches?.[0]
    if (point) touch.current = { x: point.clientX, y: point.clientY, time: Date.now() }
  }
  const handleTouchEnd = (event) => {
    if (!touch.current) return
    const origin = touch.current
    touch.current = null
    const point = event.changedTouches?.[0]
    if (!point || Date.now() - origin.time > 900) return
    const dx = point.clientX - origin.x
    const dy = point.clientY - origin.y
    if (Math.abs(dy) > Math.abs(dx) * 1.15 && dy < -48) {
      // Prevent the synthetic click after a swipe from immediately closing the menu.
      suppressClickUntil.current = Date.now() + 500
      openMenu()
    } else if (Math.abs(dy) > Math.abs(dx) * 1.15 && dy > 48) {
      suppressClickUntil.current = Date.now() + 500
      closeMenu()
    }
  }

  return (
    <>
      <style>{`
        .sa-orb-dock{position:fixed;z-index:80;left:0;right:0;bottom:calc(8px + env(safe-area-inset-bottom,0px));display:flex;align-items:center;justify-content:center;pointer-events:none;padding:0 12px}
        .sa-orb-trigger{pointer-events:auto;touch-action:pan-x;user-select:none;-webkit-user-select:none;width:76px;height:76px;flex:0 0 76px;border-radius:50%;border:1px solid rgba(184,255,217,.72);padding:5px;display:grid;place-items:center;background:radial-gradient(circle at 34% 24%,#f4fff9 0%,#b8ffd9 7%,#20d98a 31%,#0d6a49 62%,#071b14 100%);box-shadow:0 0 0 3px rgba(32,217,138,.16),0 0 22px 8px rgba(32,217,138,.34),0 10px 28px #0008;cursor:pointer;transition:transform .18s ease,box-shadow .18s ease}
        .sa-orb-trigger:active{transform:scale(.94)}
        .sa-orb-trigger img{width:54px!important;height:54px!important;border-radius:50%;object-fit:cover;pointer-events:none}
        .sa-orb-menu{position:absolute;bottom:88px;left:50%;transform:translateX(-50%);width:min(560px,calc(100vw - 20px));max-height:min(74vh,680px);overflow:hidden;display:flex;flex-direction:column;padding:16px;border-radius:24px;background:linear-gradient(145deg,rgba(13,43,32,.98),rgba(7,27,20,.98));border:1px solid rgba(184,255,217,.2);box-shadow:0 22px 60px rgba(0,0,0,.58),0 0 32px rgba(32,217,138,.10);backdrop-filter:blur(22px);pointer-events:auto;z-index:90;color:#eafff3;animation:emeraldMenuIn .22s ease both}
        @keyframes emeraldMenuIn{from{opacity:0;transform:translateX(-50%) translateY(12px) scale(.98)}to{opacity:1;transform:translateX(-50%) translateY(0) scale(1)}}
        .sa-orb-menu-head{display:flex;align-items:center;gap:11px;padding:0 2px 13px;border-bottom:1px solid rgba(184,255,217,.13);flex:0 0 auto}
        .sa-orb-menu-head strong{display:block;font-size:15px;letter-spacing:.01em}.sa-orb-menu-head span{display:block;margin-top:2px;color:#b8d9c8;font-size:11px}
        .sa-orb-menu-body{display:flex;gap:12px;min-height:0;overflow:auto;padding-top:13px}
        .sa-orb-categories{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:9px;align-content:start;min-height:0;overflow:auto}
        .sa-orb-category{min-width:0;display:flex;align-items:center;gap:10px;text-align:left;padding:11px;border:1px solid rgba(184,255,217,.12);border-radius:16px;background:rgba(255,255,255,.045);color:#eafff3;cursor:pointer;min-height:66px;transition:background .18s,border-color .18s,transform .18s}
        .sa-orb-category:hover,.sa-orb-category:focus-visible,.sa-orb-category[aria-pressed=true]{background:rgba(32,217,138,.13);border-color:rgba(32,217,138,.55);outline:2px solid transparent}
        .sa-orb-category-icon{width:38px;height:38px;flex:0 0 38px;display:grid;place-items:center;border-radius:12px;background:rgba(32,217,138,.13);color:#b8ffd9;font-size:20px}
        .sa-orb-category-copy{min-width:0}.sa-orb-category-copy strong{display:block;font-size:12px;line-height:1.25}
        .sa-orb-tools-panel{display:flex;flex-direction:column;min-width:0;flex:1;overflow:auto}
        .sa-orb-panel-head{display:flex;align-items:center;gap:9px;margin-bottom:11px}
        .sa-orb-back{min-width:42px;min-height:42px;border:1px solid rgba(184,255,217,.2);border-radius:12px;background:rgba(255,255,255,.06);color:#eafff3;font-size:18px;cursor:pointer}
        .sa-orb-panel-title{min-width:0}.sa-orb-panel-title strong{display:block;font-size:14px}.sa-orb-panel-title span{display:block;color:#a9cbbb;font-size:10px;margin-top:2px}
        .sa-orb-primary-grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:9px;margin-bottom:12px}
        .sa-orb-primary-grid a{min-width:0;min-height:88px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:7px;padding:9px 5px;border:1px solid rgba(32,217,138,.3);border-radius:15px;background:rgba(32,217,138,.10);color:#eafff3;text-decoration:none;text-align:center;font-size:11px;font-weight:800}
        .sa-orb-primary-grid a span:first-child{display:grid;place-items:center;width:40px;height:40px;border-radius:12px;background:rgba(32,217,138,.18);color:#b8ffd9;font-size:22px}
        .sa-orb-tools-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px;align-content:start}
        .sa-orb-tools-grid a{min-width:0;min-height:52px;display:flex;align-items:center;gap:10px;padding:9px 11px;border:1px solid rgba(184,255,217,.12);border-radius:13px;background:rgba(255,255,255,.045);color:#eafff3;text-decoration:none;font-size:11px;font-weight:700}
        .sa-orb-tools-grid a span:first-child{font-size:19px;flex:0 0 25px;text-align:center}
        .sa-orb-primary-grid a:focus-visible,.sa-orb-tools-grid a:focus-visible{outline:2px solid #20d98a;outline-offset:2px}
        .sa-orb-layout-dock .sa-orb-menu-body{display:grid;grid-template-columns:minmax(138px,.82fr) minmax(0,1.5fr);overflow:hidden}
        .sa-orb-layout-dock .sa-orb-categories{display:flex;flex-direction:column;gap:6px}
        .sa-orb-layout-dock .sa-orb-category{min-height:48px;padding:7px 9px;border-radius:12px}
        .sa-orb-layout-dock .sa-orb-category-icon{width:32px;height:32px;flex-basis:32px;font-size:17px;border-radius:10px}
        .sa-orb-layout-hub .sa-orb-menu-body{display:flex;flex-direction:column}
        .sa-orb-layout-hub .sa-orb-categories{grid-template-columns:repeat(2,minmax(0,1fr))}
        .sa-orb-backdrop{position:fixed;inset:0;z-index:70;border:0;background:rgba(2,10,7,.55);backdrop-filter:blur(3px);cursor:pointer}
        @media(min-width:600px){.sa-orb-menu{width:min(640px,calc(100vw - 32px));padding:18px}.sa-orb-layout-hub .sa-orb-categories{grid-template-columns:repeat(3,minmax(0,1fr))}.sa-orb-layout-hub .sa-orb-category{min-height:74px}}
        @media(max-width:520px){.sa-orb-trigger{width:68px;height:68px;flex-basis:68px}.sa-orb-trigger img{width:48px!important;height:48px!important}.sa-orb-menu{bottom:80px;padding:12px;border-radius:20px;max-height:min(76vh,680px)}.sa-orb-layout-dock .sa-orb-menu-body{grid-template-columns:minmax(112px,.8fr) minmax(0,1.4fr)}.sa-orb-category{gap:7px;padding:8px}.sa-orb-category-icon{width:32px;height:32px;flex-basis:32px;font-size:17px}.sa-orb-category-copy strong{font-size:10px}.sa-orb-primary-grid{grid-template-columns:repeat(2,minmax(0,1fr))}.sa-orb-primary-grid a{min-height:76px;font-size:10px}.sa-orb-tools-grid{grid-template-columns:1fr}.sa-orb-tools-grid a{min-height:46px;font-size:10px}}
        @media(max-width:360px){.sa-orb-layout-dock .sa-orb-menu-body{display:flex;flex-direction:column}.sa-orb-layout-dock .sa-orb-categories{flex-direction:row;overflow-x:auto;overflow-y:hidden;padding-bottom:5px}.sa-orb-layout-dock .sa-orb-category{flex:0 0 auto;min-width:118px}.sa-orb-layout-dock .sa-orb-primary-grid{grid-template-columns:repeat(2,minmax(0,1fr))}}
        @media(prefers-reduced-motion:reduce){.sa-orb-menu,.sa-orb-trigger,.sa-orb-category{animation:none!important;transition:none!important}}
        html.nav-bottom .main{padding-bottom:calc(108px + env(safe-area-inset-bottom,0px))!important}
        html.nav-bottom,html.nav-bottom body{overscroll-behavior-y:none}
      `}</style>
      <nav className="sa-orb-dock" aria-label="SA Invoice Pro navigation">
        <div style={{position:'relative',display:'grid',placeItems:'center',flex:'0 0 76px'}}>
          {menuOpen ? (
            <section className={'sa-orb-menu sa-orb-layout-' + (style === 'smart-dock' ? 'dock' : 'hub')} role="dialog" aria-modal="true" aria-label="Main navigation menu" data-testid="orb-navigation-panel">
              <header className="sa-orb-menu-head"><AppLogo size={34}/><div><strong>SA Invoice Pro</strong><span>{selected ? selected.label : 'Choose a category to continue'}</span></div></header>
              <div className="sa-orb-menu-body">
                {(!selected || style === 'smart-dock') ? (
                  <div className="sa-orb-categories" aria-label="Navigation categories">
                    {categories.map((category) => (
                      <button key={category.id} type="button" className="sa-orb-category" aria-pressed={activeCategory === category.id} onClick={() => setActiveCategory(category.id)}>
                        <span className="sa-orb-category-icon" aria-hidden="true">{category.icon}</span>
                        <span className="sa-orb-category-copy"><strong>{category.label}</strong></span>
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
                    {selected.primaryItems.length ? (
                      <div className="sa-orb-primary-grid" aria-label="Featured tools in this category">
                        {selected.primaryItems.map((item) => (
                          <NavLink key={item.id} to={item.to} end={item.end} onClick={closeMenu}>
                            <span aria-hidden="true">{item.icon}</span><span>{item.label}</span>
                          </NavLink>
                        ))}
                      </div>
                    ) : null}
                    <div className="sa-orb-tools-grid">
                      {selected.items.filter((item) => !item.primary).map((item) => (
                        <NavLink key={item.id} to={item.to} end={item.end} onClick={closeMenu}>
                          <span aria-hidden="true">{item.icon}</span><span>{item.label}</span>
                        </NavLink>
                      ))}
                    </div>
                  </div>
                ) : (
                  <div className="sa-orb-tools-panel" aria-live="polite">
                    <div className="sa-orb-panel-title"><strong>Workspace categories</strong><span>Select a category to reveal its tools here.</span></div>
                  </div>
                )}
              </div>
            </section>
          ) : null}
          <button type="button" className="sa-orb-trigger" data-testid="orb-single-trigger"
            onTouchStart={handleTouchStart} onTouchEnd={handleTouchEnd} onTouchCancel={() => { touch.current = null }}
            onClick={handleTriggerClick}
            aria-label={menuOpen ? 'Close navigation menu' : 'Open navigation menu'} aria-haspopup="dialog" aria-expanded={menuOpen}
            title="Tap to open navigation; swipe up to open">
            <AppLogo size={54}/>
          </button>
        </div>
      </nav>
      {menuOpen ? <button type="button" aria-label="Close navigation menu" onClick={closeMenu} className="sa-orb-backdrop" /> : null}
    </>
  )
}
