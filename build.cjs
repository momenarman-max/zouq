// Only the static storefront and its assets belong in the public deployment.
const { copyFileSync, cpSync, mkdirSync, readdirSync } = require('node:fs')

mkdirSync('dist/src', { recursive: true })
for (const filename of ['index.html', 'style.css', 'store.css', 'tokens.css', 'base.css']) {
  copyFileSync(filename, 'dist/' + filename)
}
for (const filename of readdirSync('src').filter(file => file.endsWith('.js'))) {
  copyFileSync('src/' + filename, 'dist/src/' + filename)
}
for (const dir of ['assets', 'zzoouuqq']) {
  cpSync(dir, 'dist/' + dir, { recursive: true })
}
