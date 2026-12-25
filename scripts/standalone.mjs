import { readFileSync as read, writeFileSync as write } from 'node:fs'
let html = read('dist/index.html', 'utf8')
const script = html.match(/<script [^>]*src="\.\/([^"]+)"[^>]*><\/script>/)
const css = html.match(/<link rel="stylesheet" [^>]*href="\.\/([^"]+)"[^>]*>/)
const notices = read('dist/NOTICES.txt', 'utf8')
if (/<\/script/i.test(notices)) throw new Error('Unexpected closing tag in notices')
html = html
  .replace(css[0], () => '<style>' + read('dist/' + css[1], 'utf8') + '</style>')
  .replace(
    script[0],
    () =>
      '<script type="module">' +
      read('dist/' + script[1], 'utf8').replace(/<\/script/gi, '<\\/script') +
      '</script>',
  )
// An inert text block preserves the original license text, including long runs of dashes.
html = html.replace(
  '</body>',
  () => '<script id="third-party-notices" type="text/plain">\n' + notices + '</script>\n</body>',
)
write('dist/index.html', html)
