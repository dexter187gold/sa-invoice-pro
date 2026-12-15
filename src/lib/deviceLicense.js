/**
 * Soft device license for commercial pilot / tester trial.
 * 7-day full desk; after trial soft messaging + donate — no hard crash of workspace.
 */
import { getLicenseStatus, ALPHA_TRIAL_DAYS } from './license.js'

/** Soft mode: never hard-lock the whole app after trial (stability). */
export const ALPHA_SOFT_MODE = true

export const SOFT_LIMITS = {
  maxDevicesHint: 3,
  trialDaysSoft: ALPHA_TRIAL_DAYS || 7,
}

export async function getSoftLicenseState() {
  const st = await getLicenseStatus()
  const licensed = !!st.licensed
  const trialDaysLeft = st.trialDaysLeft
  let level = 'ok' // ok | warn | trial_ended_soft
  let message = ''

  if (licensed) {
    level = 'ok'
    message = 'Licensed workspace'
  } else if (trialDaysLeft != null && trialDaysLeft <= 0) {
    level = 'trial_ended_soft'
    message =
      'Your 7-day full trial has ended. Core desk stays available. Like the app? A small donation keeps SA Invoice Pro alive — or activate a licence when ready.'
  } else if (trialDaysLeft != null && trialDaysLeft <= 2) {
    level = 'warn'
    message = `${trialDaysLeft} day(s) left on your full-capability trial. Enjoy the desk — donate if it helps your business.`
  } else {
    level = 'ok'
    message = `Full commercial trial · ${trialDaysLeft ?? '—'} of ${st.trialDaysTotal ?? 7} days · every desk feature unlocked`
  }

  return {
    ...st,
    softMode: ALPHA_SOFT_MODE,
    level,
    message,
    canUseDesk: true,
    showBanner: !licensed && (level === 'warn' || level === 'trial_ended_soft' || (trialDaysLeft != null && trialDaysLeft <= 7)),
  }
}

export function softLicenseBannerText(state) {
  if (!state?.showBanner) return ''
  return state.message || ''
}
