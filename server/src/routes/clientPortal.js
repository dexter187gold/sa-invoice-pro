/**
 * Customer self-registration + PIN login for magic portal links.
 * Paths match SPA Portal.jsx and client-portal/app.js:
 *   POST /api/client-portal/register-from-link
 *   POST /api/client-portal/login
 */
import { Router } from 'express'
import { registerFromInviteLink, loginPortalAccount, getSession } from '../portal-store.js'

export const clientPortalRouter = Router()

clientPortalRouter.post('/register-from-link', (req, res, next) => {
  try {
    const body = req.body || {}
    const inviteToken = body.inviteToken || body.token || body.portalToken || ''
    const email = body.email || body.username || ''
    const pin = body.pin || body.password || ''
    const name = body.name || ''
    if (!inviteToken) {
      return res.status(400).json({ error: true, message: 'Invitation token is required' })
    }
    const result = registerFromInviteLink({ inviteToken, name, email, pin })
    res.status(201).json({
      ok: true,
      token: result.token,
      expires: result.expires,
      inviteToken: result.inviteToken,
      email: result.email,
      clientId: result.clientId,
      message: 'Portal account created',
    })
  } catch (e) {
    if (e.status) {
      return res.status(e.status).json({ error: true, code: e.code, message: e.message })
    }
    next(e)
  }
})

clientPortalRouter.post('/login', (req, res, next) => {
  try {
    const body = req.body || {}
    const email = body.email || body.username || ''
    const pin = body.pin || body.password || ''
    const result = loginPortalAccount({ email, pin })
    res.json({
      ok: true,
      token: result.token,
      expires: result.expires,
      inviteToken: result.inviteToken,
      email: result.email,
      clientId: result.clientId,
      portal: result.portal,
    })
  } catch (e) {
    if (e.status) {
      return res.status(e.status).json({ error: true, code: e.code, message: e.message })
    }
    next(e)
  }
})

/** Optional session check for SPA */
clientPortalRouter.get('/session', (req, res) => {
  const auth = req.headers.authorization || ''
  const token = (auth.startsWith('Bearer ') ? auth.slice(7) : '') || req.query.token || ''
  const session = getSession(token)
  if (!session) return res.status(401).json({ error: true, message: 'Session invalid or expired' })
  res.json({ ok: true, session })
})
