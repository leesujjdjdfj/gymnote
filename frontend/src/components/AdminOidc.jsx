// Admin → "Sign in with your identity provider": what the server was told (OIDC_*) and what it
// found at the provider, with a button that asks again. Renders nothing on an instance without
// OIDC.
import { useEffect, useState } from 'react'
import { api } from '../lib/api.js'
import { useStore } from '../store/useStore.js'
import { oidcOn } from '../lib/oidc.js'
import { Button } from './ui.jsx'
import { dateLocale, t, useLang } from '../lib/i18n.js'

const when = ts => (ts ? new Date(ts).toLocaleString(dateLocale()) : t('Never'))
const yes = v => (v ? t('On') : t('Off'))

export default function AdminOidc() {
  useLang()
  const config = useStore(s => s.config)
  const on = oidcOn(config)
  const [st, setSt] = useState(null)
  const [err, setErr] = useState(null)
  const [busy, setBusy] = useState(false)
  useEffect(() => { if (on) api('/api/admin/oidc').then(setSt, e => setErr(e.message)) }, [on])
  if (!on) return null
  const check = () => {
    setBusy(true)
    api('/api/admin/oidc/check', { method: 'POST', body: '{}' }).then(r => { setSt(r); setErr(null) }, e => setErr(e.message)).finally(() => setBusy(false))
  }
  const ok = st && st.reachable && st.keys > 0
  const rows = st ? [
    ['Provider', st.issuer],
    ['Client', st.clientId + (st.confidential ? t(' (with a secret)') : t(' (public, PKCE only)'))],
    ['Redirect URI', st.redirectUri],
    ['Scopes', st.scopes.join(' ')],
    ['Groups claim', st.groupsClaim],
    ['Who may sign up', st.allowedGroups.length ? t('Members of {0}', st.allowedGroups.join(', ')) : st.roleRules ? t('Users allowed by an access= rule') : t('Anyone who signs in through the provider')],
    ['Role map rules', String(st.roleRules)],
    ['Provider only', st.only ? t('On (only admins may use passkeys or passwords)') : t('Off')],
    ['Link by verified e-mail', yes(st.linkByEmail)],
    ['Provider logout', st.logout ? t('On') : st.logoutAsked ? t('Requested, but the provider has no end_session_endpoint') : t('Off')],
    ['Signing keys', st.keys + (st.algs.length ? ' (' + st.algs.join(', ') + ')' : '')],
    ['Linked profiles', String(st.linked)],
    ['Last successful check', when(st.lastOk)]
  ] : []
  return <div className="card">
    <div className="row between"><h2 style={{ margin: 0 }}>{t('Identity provider')}</h2>
      <Button size="sm" icon="reset" onClick={check} disabled={busy}>{busy ? t('Checking…') : t('Check now')}</Button></div>
    <div className="adm-lead">
      {!st ? (err || t('Loading…'))
        : ok ? t('Sign-in with {0} is working. The provider responded and its signing keys are ready.', st.label)
          : t('Sign-in with {0} is unavailable. See the last error for details.', st.label)}
    </div>
    {st && st.lastError && <div className="small" role="alert" style={{ color: 'var(--red)', marginBottom: 10 }}>
      {t('Last error ({0}): {1}', when(st.lastErrorAt), st.lastError)}
    </div>}
    {st && st.plainHttp && <div className="small" style={{ color: 'var(--orange)', marginBottom: 10 }}>
      {t('The provider uses HTTP. Tokens are sent without encryption.')}
    </div>}
    {rows.map(([k, v]) => <div key={k} className="row between" style={{ padding: '6px 0', borderBottom: 'var(--hair) solid var(--sep)', gap: 12 }}>
      <span className="dim small">{t(k)}</span><span className="small" style={{ textAlign: 'end', overflowWrap: 'anywhere' }}>{v}</span>
    </div>)}
  </div>
}
