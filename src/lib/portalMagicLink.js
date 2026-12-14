/**
 * Build shareable portal magic-link text + optional server issue.
 * Includes retry for flaky cloud PIN issuance.
 */
import { Sync } from './sync.js'

async function withRetry(fn, tries = 3, baseMs = 450) {
  let last
  for (let i = 0; i < tries; i++) {
    try {
      return await fn()
    } catch (e) {
      last = e
      if (i < tries - 1) {
        await new Promise((r) => setTimeout(r, baseMs * (i + 1)))
      }
    }
  }
  throw last
}

export async function issuePortalMagicLink(client, { days = 90 } = {}) {
  if (!client?.id) throw new Error('Client required')
  if (!Sync.isLoggedIn()) throw new Error('Sign in to cloud under Settings first — portal links need cloud sync')

  const data = await withRetry(
    () => Sync.createPortalLink(client.id, { days }),
    3,
    400,
  )

  let pinInfo = null
  const email = String(client.email || '').trim().toLowerCase()
  if (email.includes('@') && Sync.issueClientPortalLogin) {
    try {
      pinInfo = await withRetry(
        () => Sync.issueClientPortalLogin({
          clientId: client.id,
          email,
          name: client.name || email,
          phone: client.phone || '',
        }),
        3,
        500,
      )
    } catch (e) {
      console.warn('[magic-link] pin issue after retries', e?.message || e)
      // Link still usable without PIN on many servers
    }
  }

  const url = data?.url || pinInfo?.url || ''
  if (!url) throw new Error('Cloud did not return a portal URL — push workspace once from Settings and retry')

  const pin = pinInfo?.pin || pinInfo?.account?.pin || pinInfo?.temporaryPin
  const user = pinInfo?.username || pinInfo?.email || email
  const message = pin
    ? `Your client portal (valid ~${days} days)\n${url}\nLogin: ${user}\nPIN: ${pin}\nOr open the link on this device for one-tap access.`
    : `Your client portal (valid ~${days} days)\n${url}\n(Open the link on this device — PIN login may be issued after email is on file.)`

  return {
    url,
    pin: pin || null,
    username: user || null,
    message,
    raw: data,
    pinInfo,
    partial: !pin && !!email,
  }
}
