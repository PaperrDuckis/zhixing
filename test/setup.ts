import 'fake-indexeddb/auto'
import fs from 'node:fs'
import path from 'node:path'
import { vi } from 'vitest'
const PUB = path.resolve(import.meta.dirname, '../public')
/** serve public/ to fetch('./…'); tests that need a server replace this */
export const files: typeof fetch = async u => { const f = path.join(PUB, String(u)); return fs.existsSync(f) ? new Response(fs.readFileSync(f)) : new Response('', { status: 404 }) }
vi.stubGlobal('fetch', files)
vi.stubGlobal('matchMedia', () => ({ matches: false, addEventListener() {} }))
vi.stubGlobal('document', { documentElement: { classList: { toggle() {} }, style: { setProperty() {} }, lang: '' }, querySelector: () => null })
