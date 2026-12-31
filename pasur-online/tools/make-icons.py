"""Draws the icon of the site in all sizes: public/icons/*.png
Needs Python with Playwright and Chrome. Run it only to change the icon:  python3 tools/make-icons.py [folder]"""
import math, sys, pathlib
from playwright.sync_api import sync_playwright
out = pathlib.Path(sys.argv[1]) if len(sys.argv) > 1 else pathlib.Path(__file__).parent.parent / 'public/icons'
out.mkdir(parents=True, exist_ok=True)

def lobe(r, n, fill):
    q = 1.28 * r * math.sin(math.pi / n); p = ''
    for i in range(n + 1):
        a = i * 2 * math.pi / n; x, y = 256 + r * math.cos(a), 256 + r * math.sin(a)
        p += f'A{q:.1f} {q:.1f} 0 0 1 {x:.1f} {y:.1f}' if i else f'M{x:.1f} {y:.1f}'
    return f'<path d="{p}z" fill="{fill}"/>'

# the same picture as the symbol "dice" in public/index.html: two cards and two dice
ART = '''<g transform="translate(256 256) scale(2.7) translate(-76 -62)"><g transform="rotate(-15 56 46)"><rect x="33" y="12" width="46" height="66" rx="6" fill="#fffaf0" stroke="#7c1524" stroke-width="2.500"/><g transform="translate(43 24) scale(1.3)" fill="#24130f"><path d="M10 1C8 5 1.500 8 1.500 12.500c0 4 5 5 7.300 2.200C8.700 16.500 8 18 6.500 19h7c-1.500-1-2.200-2.500-2.300-4.300 2.300 2.800 7.300 1.800 7.300-2.200C18.500 8 12 5 10 1z"/></g></g><g transform="rotate(13 96 46)"><rect x="73" y="12" width="46" height="66" rx="6" fill="#fffaf0" stroke="#7c1524" stroke-width="2.500"/><g transform="translate(84 24) scale(1.3)" fill="#b3202f"><path d="M10 19C7 14.500 1 11 1 6.200 1 1.500 7.500.5 10 5c2.500-4.500 9-3.500 9 1.200C19 11 13 14.500 10 19z"/></g></g><g transform="rotate(-13 54 92)"><rect x="33" y="71" width="42" height="42" rx="9" fill="#fbf0d9" stroke="#7c1524" stroke-width="2.500"/><g fill="#9c1f2e"><circle cx="44" cy="82" r="4.300"/><circle cx="64" cy="82" r="4.300"/><circle cx="54" cy="92" r="4.300"/><circle cx="44" cy="102" r="4.300"/><circle cx="64" cy="102" r="4.300"/></g></g><g transform="rotate(16 97 90)"><rect x="77.500" y="70.500" width="39" height="39" rx="8" fill="#ffc83d" stroke="#7c1524" stroke-width="2.500"/><g fill="#7c1524"><circle cx="87" cy="80" r="4.200"/><circle cx="97" cy="90" r="4.200"/><circle cx="107" cy="100" r="4.200"/></g></g></g>'''
gems = ''.join(f'<path d="M{x} {y-13}l13 13-13 13-13-13z" fill="#b53644"/>' for x, y in [(256, 34), (82, 82), (430, 82), (34, 256), (478, 256), (82, 430), (430, 430), (256, 478)])
def svg(rx, k):   # k: how large the picture is. Android can cut the edge of the "maskable" icon
    mid = lobe(208, 16, '#1d2553') + lobe(191, 16, '#fbf0d9') + lobe(181, 16, '#7c1524') + ART
    return f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512"><rect width="512" height="512" rx="{rx}" fill="#9c1f2e"/>{gems}<g transform="translate(256 256) scale({k}) translate(-256 -256)">{mid}</g></svg>'

with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/usr/bin/google-chrome') if pathlib.Path('/usr/bin/google-chrome').exists() else p.chromium.launch()
    for name, size, rx, k in [('icon-512', 512, 92, 1), ('icon-192', 192, 92, 1), ('apple-180', 180, 0, 1), ('maskable-512', 512, 0, .84)]:
        g = b.new_page(viewport={'width': size, 'height': size}); g.set_content(f'<style>body{{margin:0}}svg{{display:block;width:{size}px}}</style>' + svg(rx, k)); g.screenshot(path=str(out / f'{name}.png'), omit_background=True)
    b.close()
