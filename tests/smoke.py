"""Test di fumo con Playwright: compila un preventivo, esporta PDF e Word in tests/out/.
Prerequisiti: npm install; pip install playwright; playwright install chromium"""
import pathlib
from playwright.sync_api import sync_playwright
R = pathlib.Path(__file__).resolve().parent.parent
NM = R/'node_modules'
MAP = {'jspdf.umd.min.js': NM/'jspdf/dist/jspdf.umd.min.js',
       'jspdf.plugin.autotable.min.js': NM/'jspdf-autotable/dist/jspdf.plugin.autotable.min.js',
       'index.umd.js': NM/'docx/build/index.umd.js'}
OUT = R/'tests/out'; OUT.mkdir(exist_ok=True)
errs = []
with sync_playwright() as p:
    b = p.chromium.launch(); ctx = b.new_context(viewport={'width': 1280, 'height': 900}, accept_downloads=True); pg = ctx.new_page()
    pg.on('pageerror', lambda e: errs.append(str(e)))
    def route(r):
        for k, v in MAP.items():
            if r.request.url.endswith(k): return r.fulfill(path=str(v), content_type='application/javascript')
        r.continue_()
    ctx.route('**/cdn.jsdelivr.net/**', route)   # librerie servite da node_modules (niente rete)
    pg.goto((R/'dist/index.html').as_uri()); pg.wait_for_timeout(400)
    pg.fill('[data-c=name]', 'Marco Rossi'); pg.fill('[data-c=city]', 'Taranto')
    pg.click('[data-b=BMW]'); pg.click('[data-m="Serie 3"]'); pg.fill('[data-v=plate]', 'ab123cd')
    pg.click('details.cat summary >> nth=0'); pg.check('[data-sid=d0]'); pg.check('[data-sid=d1]')
    pg.click('[data-act=depPct][data-n="40"]')
    print(pg.inner_text('#summary').replace('\n', ' | '))
    for kind in ('pdf', 'word'):
        with pg.expect_download() as dl: pg.click(f'#summary [data-act={kind}]')
        d = dl.value; d.save_as(str(OUT/d.suggested_filename)); print('scaricato', d.suggested_filename)
    b.close()
assert not errs, errs
print('OK')
