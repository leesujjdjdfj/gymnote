import { execFileSync } from 'node:child_process'
import { copyFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { build } from 'vite'

const require = createRequire(import.meta.url)
const env = {
  ...process.env,
  VITE_MOBILE: '1',
  VITE_NONCOMMERCIAL_CATALOGUE_MEDIA: '1',
  VITE_NO_CATALOGUE_MEDIA: '0',
  VITE_IMG_BASE: '',
  VITE_GIF_BASE: '',
  VITE_CLIP_EXT: 'mp4',
  VITE_BUILTIN_CLIP_PX: '180',
  APP_MEDIA_DIR: '',
}
const run = (...args) => execFileSync(process.execPath, args, { env, stdio: 'inherit' })
// Vite loads its env from the process, including when it loads the config itself.
Object.assign(process.env, env)
await build()
run('scripts/check-season-clock.mjs', 'dist')
run('../scripts/catalogue/stage-media.mjs', 'dist')
for (const file of ['LICENSE', 'NOTICE.md']) copyFileSync('../' + file, 'dist/' + file)
run(require.resolve('@capacitor/cli/bin/capacitor'), process.argv.includes('--sync') ? 'sync' : 'copy', 'ios')
run('scripts/check-mobile-bundle.mjs', '--ios-only')
