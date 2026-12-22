#!/usr/bin/env python3
"""Compone dist/index.html (file unico) da src/ e assets/. Uso: python3 build.py"""
import base64, pathlib
R = pathlib.Path(__file__).parent
logo = 'data:image/png;base64,' + base64.b64encode((R/'assets/logo.png').read_bytes()).decode()
head = (R/'src/head.html').read_text().replace('</style>', 'section.card{scroll-margin-top:130px}\n</style>')
html = head + (R/'src/body.html').read_text()
js = ''.join((R/'src'/f).read_text() + '\n' for f in ['data.js', 'core.js', 'export-tabs.js', 'events.js'])
js = js.replace('__LOGO__', logo).replace('</script', '<\\/script')
html += '<script>\n' + js + '</script>\n</body>\n</html>\n'
(R/'dist').mkdir(exist_ok=True)
(R/'dist/index.html').write_text(html)
print('dist/index.html', len(html), 'byte')
