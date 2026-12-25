// Only the static storefront and its assets belong in the public deployment.
const { copyFileSync, cpSync, mkdirSync, readdirSync } = require('node:fs')

mkdirSync('dist/src', { recursive: true })
for (const filename of ['index.html', 'style.css', 'store.css', 'manager.css', 'studio.css', 'reviews.css', 'tokens.css', 'base.css']) {
  copyFileSync(filename, 'dist/' + filename)
}
for (const filename of readdirSync('src').filter(file => file.endsWith('.js'))) {
  copyFileSync('src/' + filename, 'dist/src/' + filename)
}
cpSync('assets', 'dist/assets', { recursive: true })
