// @vitest-environment happy-dom
/* A start in another language than English loads three packs (the words, the exercise steps and
   the exercise names). They used to be awaited one after the other, three round trips before
   Home could draw; they are fetched side by side now, and still all land. */
import { describe, expect, it, vi } from 'vitest'

const log = vi.hoisted(() => [])
vi.mock('../locales/de.js', async () => {
  log.push('words')
  await new Promise(r => setTimeout(r, 30))
  log.push('words done')
  return { default: { Plan: 'Plan (de)' } }
})
vi.mock('../instr/de.js', () => { log.push('steps'); return { default: {} } })
vi.mock('../exercise-names/de.js', () => { log.push('names'); return { default: {} } })

import { setLang, t, getLang } from './i18n.js'

describe('setLang', () => {
  it('loads GymNote Korean copy with the shared pack and leaves the English setting available', async () => {
    await setLang('ko')
    expect(t('No freezes')).toBe('기록 보호 안 함')
    expect(t('View the original exercise description (English)')).toBe('운동 설명 원문 보기 (영어)')
    expect(t('{0} day a week', 1)).toBe('주 1일')
    await setLang('en')
    expect(t('No freezes')).toBe('No freezes')
  })

  it('fetches the language packs side by side', async () => {
    await setLang('de')
    expect(getLang()).toBe('de')
    expect(t('Plan')).toBe('Plan (de)')
    expect(log.indexOf('steps')).toBeGreaterThan(-1)
    expect(log.indexOf('names')).toBeGreaterThan(-1)
    expect(log.indexOf('steps')).toBeLessThan(log.indexOf('words done'))
    expect(log.indexOf('names')).toBeLessThan(log.indexOf('words done'))
  })
})
