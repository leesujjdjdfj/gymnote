// @vitest-environment happy-dom
// effectiveLang: the language a copy is shown in on this device, and the cached instance default
// (rememberDefaultLang) that stands in for /api/config until it answers, so a boot does not flash
// the browser's language first.
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { effectiveLang, rememberDefaultLang, browserLangs, rememberLangPick, langPick } from './default-lang.js'

const auto = { lang: 'en', langAuto: true }

beforeEach(() => localStorage.clear())
afterEach(() => vi.unstubAllEnvs())

describe('effectiveLang', () => {
  it('starts the phone app in Korean until a language is picked in Settings', () => {
    vi.stubEnv('VITE_MOBILE', '1')
    rememberLangPick('de')
    expect(effectiveLang(auto, { default_lang: 'fr' }, ['en-US'])).toBe('ko')
    expect(effectiveLang({ lang: 'en', langAuto: false }, { default_lang: 'fr' }, ['en-US'])).toBe('en')
  })
  it('keeps a language somebody picked, whatever the instance or browser say', () => {
    expect(effectiveLang({ lang: 'de' }, { default_lang: 'fr' }, ['it'])).toBe('de')
    expect(effectiveLang({ lang: 'en' }, { default_lang: 'fr' }, ['it'])).toBe('en')
  })
  it('falls back to English for a copy with no usable lang', () => {
    expect(effectiveLang(null, null, ['it'])).toBe('en')
    expect(effectiveLang({ lang: '' }, null, [])).toBe('en')
  })
  it('gives an unpicked copy the instance default, then the browser\'s language', () => {
    expect(effectiveLang(auto, { default_lang: 'fr' }, ['it'])).toBe('fr')
    expect(effectiveLang(auto, { default_lang: '' }, ['it-IT'])).toBe('it')
    expect(effectiveLang(auto, { default_lang: '' }, ['nl'])).toBe('en')
  })
  it('before the config is in, uses the default this device saw last', () => {
    rememberDefaultLang({ default_lang: 'fr' })
    expect(effectiveLang(auto, null, ['it'])).toBe('fr')
  })
  it('reads a remembered "no default" as no default, not as unknown', () => {
    rememberDefaultLang({})
    expect(localStorage.getItem('gym_default_lang')).toBe('')
    expect(effectiveLang(auto, null, ['it'])).toBe('it')
  })
  it('with nothing seen yet, shows the stored language unchanged until the config answers', () => {
    expect(effectiveLang({ lang: 'pt', langAuto: true }, null, ['it'])).toBe('pt')
  })
})

describe('the first screen\'s pick (#1037)', () => {
  it('outranks the instance default and the browser for a copy that never picked', () => {
    rememberLangPick('pt-BR')
    expect(langPick()).toBe('pt-BR')
    expect(effectiveLang(auto, { default_lang: 'fr' }, ['it'])).toBe('pt-BR')
    expect(effectiveLang(auto, null, ['it'])).toBe('pt-BR')
  })
  it('never beats a language picked in Settings (a signed-in account keeps its own)', () => {
    rememberLangPick('de')
    expect(effectiveLang({ lang: 'fr' }, null, [])).toBe('fr')
  })
  it('forgets junk', () => {
    rememberLangPick('xx')
    expect(langPick()).toBeNull()
    localStorage.setItem('gym_lang_pick', 'nope')
    expect(effectiveLang(auto, { default_lang: 'fr' }, [])).toBe('fr')
  })
})

describe('browserLangs', () => {
  it('lists navigator.languages without blanks', () => {
    const langs = browserLangs()
    expect(Array.isArray(langs)).toBe(true)
    expect(langs.every(Boolean)).toBe(true)
  })
})
