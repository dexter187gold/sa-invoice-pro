import React from 'react'
import { NavLink, useNavigate } from 'react-router-dom'
import { navigateWithTransition } from '../lib/viewTransitions'

/**
 * NavLink that uses View Transitions when the browser supports them.
 * Modifier-clicks (new tab) keep native behaviour.
 */
export default function VtNavLink({ to, onClick, children, ...rest }) {
  const nav = useNavigate()
  return (
    <NavLink
      to={to}
      {...rest}
      onClick={(event) => {
        onClick?.(event)
        if (event.defaultPrevented) return
        if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button !== 0) return
        event.preventDefault()
        navigateWithTransition(nav, to)
      }}
    >
      {children}
    </NavLink>
  )
}
