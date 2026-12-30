import { readFile, writeFile } from 'node:fs/promises'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { createRequire } from 'node:module'

// Preserve the source palette, typography, responsive layouts and motion.
// Only the two main theme stylesheets are needed; no unversioned implicit imports.
const require = createRequire(import.meta.url)
const less = require('less')
const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const source = resolve(root, '../n0tssss/N0tsBlogWeb/assets/css')
const target = resolve(root, 'app/assets/css')
for (const name of ['global.less', 'themes.less']) {
  const src = await readFile(resolve(source, name), 'utf8')
  const { css } = await less.render(src, { filename: resolve(source, name) })
  // Keep CSS custom properties and selectors intact. No source-map or dead JS.
  await writeFile(resolve(target, name.replace('.less', '.css')), css, 'utf8')
}
