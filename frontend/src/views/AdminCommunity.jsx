// Admin → Community (library design 6.2): what was reported, what waits for a look (SHARE_REVIEW),
// and everything shared. Approve, hide, restore, remove, and pause sharing for a person, each with
// a short reason that lands in the activity log.
import { useEffect, useState } from 'react'
import { useStore } from '../store/useStore.js'
import { useUI } from '../store/useUI.js'
import { fmtDate, isoOf } from '../lib/format.js'
import { libraryOf, adminShared, moderateShared, banSharing } from '../lib/shared-api.js'
import { TYPE } from '../lib/shared-items.js'
import { Button } from '../components/ui.jsx'
import { t, useLang } from '../lib/i18n.js'

const STATUS = { live: 'Shared', pending: 'Waiting', hidden: 'hidden', removed: 'removed', withdrawn: 'Withdrawn' }
const day = ms => fmtDate(isoOf(new Date(ms || 0)))
const REASON = { spam: 'spam', offensive: 'rude or not okay', 'not-theirs': 'not theirs', licensed: 'licensed material', personal: 'personal data', other: 'other' }
const VERB = { approve: 'Approve', hide: 'Hide', restore: 'Restore', remove: 'Remove for good' }

export default function AdminCommunity({ tick }) {
  useLang()
  const config = useStore(s => s.config)
  const toast = useUI(s => s.toast)
  const openSheet = useUI(s => s.openSheet)
  const [tab, setTab] = useState('reported')
  const [d, setD] = useState(null)
  const on = !!libraryOf(config)
  const load = () => adminShared(tab === 'reported' ? { reported: true } : tab === 'pending' ? { status: 'pending' } : {})
    .then(setD).catch(e => toast(e.message))
  useEffect(() => { if (on) load() }, [tab, tick, on]) // eslint-disable-line react-hooks/exhaustive-deps
  if (!on) return null
  const act = (item, action) => openSheet(close => <ReasonSheet title={t('{0}: “{1}”?', t(VERB[action]), item.title)}
    lead={action === 'remove'
      ? t('The files will be removed from the shared folder and from the folders of {0} people who copied them. They cannot be shared again. Copies of text such as routines or tips will remain.', item.importers)
      : action === 'hide' ? t('New users cannot see or copy this item. Existing copies will remain. You can restore the item later.') : t('Everyone on the server can see and copy this item again.')}
    danger={action === 'remove' || action === 'hide'} confirm={t(VERB[action])}
    onDone={reason => moderateShared(item.id, action, reason).then(r => { toast(action === 'remove' ? t('Removed, including {0} copies', r.copiesRemoved || 0) : t('Done')); close(); load() }).catch(e => toast(e.message))}
    close={close} />)
  const ban = item => openSheet(close => <ReasonSheet title={t(item.owner.banned ? 'Allow {0} to share again?' : 'Pause sharing for {0}?', item.owner.name)}
    lead={item.owner.banned ? t('Items hidden by the pause will reappear. Items hidden for another reason will remain hidden.') : t('This person cannot share or edit items. Their existing shares will be hidden until sharing is restored.')}
    danger={!item.owner.banned} confirm={t(item.owner.banned ? 'Allow sharing' : 'Pause sharing')} optional={item.owner.banned}
    onDone={reason => banSharing(item.owner.id, !item.owner.banned, reason).then(r => { toast(t('{0} community items updated', r.items)); close(); load() }).catch(e => toast(e.message))}
    close={close} />)
  const counts = d?.counts || {}
  return <div className="card">
    <div className="row between"><h2 style={{ margin: 0 }}>{t('Community')}</h2>
      {counts.reported > 0 && <span className="adm-pill bad">{t('{0} reports', counts.reported)}</span>}</div>
    <div className="adm-lead">{t('Shared items are hidden after reports from three different people or one report about licensed material. You can review them here.')}{d?.review && ' ' + t('New items are waiting for approval because SHARE_REVIEW is on.')}</div>
    <div className="row" style={{ gap: 6, margin: '4px 0 8px', flexWrap: 'wrap' }}>
      {[['reported', t('Reported')], ['pending', t('Waiting') + (counts.pending ? ' (' + counts.pending + ')' : '')], ['all', t('All')]].map(([k, l]) =>
        <button key={k} className={'chip nocap' + (tab === k ? ' on' : '')} aria-pressed={tab === k} onClick={() => setTab(k)}>{l}</button>)}
    </div>
    {d && !d.items.length && <div className="adm-empty">{t(tab === 'reported' ? 'No reports yet.' : tab === 'pending' ? 'No items are waiting for approval.' : 'No items have been shared yet.')}</div>}
    {(d?.items || []).map(it => <div key={it.id} style={{ padding: '10px 0', borderBottom: 'var(--hair) solid var(--sep)', opacity: it.status === 'removed' || it.status === 'withdrawn' ? 0.55 : 1 }}>
      <div className="row between" style={{ gap: 8 }}>
        <div className="small" style={{ fontWeight: 600, minWidth: 0, overflowWrap: 'anywhere' }}>{it.title}</div>
        <span className={'adm-pill' + (it.status === 'live' ? ' acc' : it.status === 'pending' || it.status === 'hidden' ? ' bad' : '')}>{t(STATUS[it.status] || it.status)}</span></div>
      <div className="dim" style={{ fontSize: 'var(--fs-caption2)' }}>{t('{0} · By {1} · {2} · {3} copies', t(TYPE[it.type]?.one || it.type), (it.owner.name || t('Deleted profile')) + (it.owner.banned ? ' (' + t('Sharing paused') + ')' : ''), day(it.createdAt), it.importers)}{it.mod && ' · ' + t('Last action: {0} by {1} ({2})', t(VERB[it.mod.action] || it.mod.action), it.mod.by || t('Automatically'), it.mod.reason || '')}</div>
      {it.desc && <div className="small" style={{ margin: '4px 0', whiteSpace: 'pre-line' }}>{it.desc}</div>}
      {it.reports.length > 0 && <ul className="small" style={{ margin: '4px 0', paddingInlineStart: 18 }}>
        {it.reports.map((r, i) => <li key={i}>{t('{0} · Reported by {1} · {2}', t(REASON[r.reason] || r.reason), r.by || t('Deleted profile'), day(r.at))}{r.note ? ': ' + r.note : ''}</li>)}</ul>}
      {it.status !== 'removed' && <div className="row" style={{ gap: 6, flexWrap: 'wrap', marginTop: 4 }}>
        {it.status === 'pending' && <button className="btn xs" onClick={() => act(it, 'approve')}>{t('Approve')}</button>}
        {it.status === 'live' && <button className="btn xs" onClick={() => act(it, 'hide')}>{t('Hide')}</button>}
        {it.status === 'hidden' && <button className="btn xs" onClick={() => act(it, 'restore')}>{t('Restore')}</button>}
        <button className="btn xs" style={{ color: 'var(--red)' }} onClick={() => act(it, 'remove')}>{t('Remove')}</button>
        {it.owner.id && <button className="btn xs" onClick={() => ban(it)}>{t(it.owner.banned ? 'Allow sharing' : 'Pause sharing')}</button>}
      </div>}
    </div>)}
  </div>
}

function ReasonSheet({ title, lead, confirm, danger, optional, onDone, close }) {
  const [reason, setReason] = useState('')
  const [busy, setBusy] = useState(false)
  const ok = optional || reason.trim().length > 0
  return <>
    <h3>{title}</h3>
    <div className="adm-lead">{lead}</div>
    <input className="field" placeholder={t('Write a short reason for the activity log')} value={reason} maxLength={200} onChange={e => setReason(e.target.value)} aria-label={t('Reason')} />
    <div style={{ height: 12 }} />
    <Button variant={danger ? 'danger' : 'primary'} disabled={!ok || busy} onClick={() => { setBusy(true); onDone(reason.trim()) }}>{confirm}</Button>
    <Button variant="ghost" onClick={close}>{t('Cancel')}</Button>
  </>
}
