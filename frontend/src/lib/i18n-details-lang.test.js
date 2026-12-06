/* The first details load and a language switch can overlap: setLang reloads the descriptions
   only once a load has finished, so one that started under German and finished under French
   used to put German descriptions under French. They are kept only for the language they were
   loaded for; the loader then loads the current language's own. */
import { describe, expect, it } from 'vitest'
import * as core from './i18n-core.js'

const ex = { id: '9999', st: [] }

describe('a language switch while the details load', () => {
  it('keeps untranslated catalogue copy out of the Korean view without losing the original', () => {
    core._setLangState('ko', {}, { 9998: ['들어 올리세요.'] }, null, false, false)
    core._setDetails({ 9999: ['Lift.'] }, { 9999: 'A lift.' }, { 9998: '들어 올리는 운동이에요.' }, 'ko')
    const translatedOnly = { translatedOnly: true }
    expect(core.descFor(ex, translatedOnly)).toBe('')
    expect(core.instrFor(ex, translatedOnly)).toEqual([])
    expect(core.descFor(ex)).toBe('A lift.')
    expect(core.instrFor(ex)).toEqual(['Lift.'])
    expect(core.descFor({ id: '9998' }, translatedOnly)).toBe('들어 올리는 운동이에요.')
    expect(core.instrFor({ id: '9998' }, translatedOnly)).toEqual(['들어 올리세요.'])
  })

  it('keeps the descriptions of one language from landing under another', () => {
    core._setLangState('de', {}, null, null, true, false)
    expect(core._setDetails({ 9999: ['Lift.'] }, { 9999: 'A lift.' }, { 9999: 'Ein Heben.' }, 'de')).toBe(true)
    expect(core.descFor(ex)).toBe('Ein Heben.')
    core._setLangState('fr', {}, null, null, true, false)
    // German descriptions that finished loading after the switch to French
    expect(core._setDetails({ 9999: ['Lift.'] }, { 9999: 'A lift.' }, { 9999: 'Ein Heben.' }, 'de')).toBe(false)
    expect(core.descFor(ex)).not.toBe('Ein Heben.')
    expect(core.instrFor(ex)).toEqual(['Lift.'])   // the English steps are every language's
    expect(core._setDetails(null, null, { 9999: 'Un levé.' }, 'fr')).toBe(true)
    expect(core.descFor(ex)).toBe('Un levé.')
  })
})
