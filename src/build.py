#!/usr/bin/env python3
"""Build the static Oto Space site into ../cargo-rebuild.

Every route gets its own folder with an index.html, so GitHub Pages
serves clean URLs like /cargo-rebuild/vintage/.
"""
import json, os, re, shutil

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(HERE, '..')

SITE_TITLE = 'Oto Space'
FAVICON = 'https://freight.cargo.site/t/original/i/X2070361089808665988234511462464/WechatIMG132.ico'
WALLPAPER = 'Y3221309648009128043460121951696'

NAV = 'U0582956901'
MENU = 'I1440537129'
HOME_DESKTOP = 'T3057851291'
HOME_MOBILE = 'V1972798419'

# route -> (page title, [page ids stacked in order])
ROUTES = {
    '':                ('Oto Space', [HOME_DESKTOP, HOME_MOBILE]),
    'vintage':         ('Vintage', ['O1744897589']),
    'collaboration-1': ('Collaboration', ['V0333247324']),
    'oto-dotto':       ('Oto Dotto', ['M2864604344']),
    'oto-original':    ('Oto Original', ['M2864604344']),
    'archive-1':       ('Archive', ['V0283187074', 'D3104596046']),
    'information':     ('Information', ['B3857979630', 'N1823741361', 'T1911240664']),
    'about':           ('About', ['B3857979630']),
    'store-policy':    ('Store Policy', ['N1823741361']),
    'store-location':  ('Store Location', ['T1911240664']),
}
# Cargo page links that point at something we map elsewhere
ALIASES = {'desktop-home': '', 'store': 'vintage'}
CONTACT = 'mailto:shengyuxia0610@gmail.com'


def read(p):
    with open(os.path.join(HERE, p), encoding='utf-8') as f:
        return f.read()


def media_js():
    m = {}
    for line in read('media.tsv').strip().splitlines():
        h, name, w, hgt = line.split('\t')
        m[h] = [name, int(w), int(hgt)]
    return 'window.OTO_MEDIA = ' + json.dumps(m, ensure_ascii=False, separators=(',', ':')) + ';\n'


def rewrite_links(html, prefix):
    def fix(m):
        attrs = m.group(0)
        href = m.group(2)
        if href.startswith(('http:', 'https:', 'mailto:')):
            return attrs
        if href == 'menu-overlay':
            return attrs.replace('href="menu-overlay"', 'href="#menu" data-overlay')
        if href == 'contact-form':
            return attrs.replace('href="contact-form"', 'href="%s"' % CONTACT)
        slug = href.lstrip('#')
        slug = ALIASES.get(slug, slug)
        if href == '#' or slug == '':
            target = prefix or './'
        elif slug in ROUTES:
            target = prefix + slug + '/'
        else:
            return attrs
        return attrs[:m.start(2) - m.start(0)] + target + attrs[m.end(2) - m.start(0):]
    return re.sub(r'<(?:a|media-item)\b[^>]*?\shref=(")([^"]*)"[^>]*>', fix, html)


def page_html(pid, prefix, classes='', extra=''):
    body = rewrite_links(read('pages/%s.html' % pid), prefix)
    # Cargo stores runs of spaces as " &nbsp; &nbsp;" so they don't collapse
    body = re.sub(r'(?<=\S) {2,}(?=\S)', lambda m: ' ' + '&nbsp; ' * ((len(m.group(0)) - 1) // 2) + ('&nbsp;' if len(m.group(0)) % 2 == 0 else ''), body)
    return ('<div class="page%s" id="%s">%s<div class="page-layout"><div class="page-content">'
            '<bodycopy>%s</bodycopy></div></div></div>' % (classes, pid, extra, body.strip()))


def build_route(route, title, ids):
    depth = 0 if route == '' else 1
    prefix = '../' * depth
    parts = [page_html(NAV, prefix, ' pinned pinned-top fixed desktop-only')]
    for i, pid in enumerate(ids):
        cls = ''
        extra = ''
        if pid == HOME_DESKTOP:
            cls = ' home-page desktop-only'
            extra = ('<div class="backdrop" style="opacity:0.8"><img alt="" src="https://freight.cargo.site/w/2000/q/75/i/%s/.png"></div>' % WALLPAPER)
        elif pid == HOME_MOBILE:
            cls = ' mobile-only'
        elif len(ids) > 1:
            cls = ' stacked-page'
        parts.append(page_html(pid, prefix, cls, extra))
    menu = page_html(MENU, prefix, ' overlay')
    full_title = SITE_TITLE if route == '' else '%s — %s' % (title, SITE_TITLE)
    return TEMPLATE.format(title=full_title, prefix=prefix, favicon=FAVICON,
                           pages='\n'.join(parts), menu=menu)


TEMPLATE = '''<!DOCTYPE html>
<html lang="zh">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, shrink-to-fit=no">
<meta name="robots" content="noindex">
<title>{title}</title>
<link rel="icon" href="{favicon}">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Inter:wght@300..700&display=swap">
<link rel="stylesheet" href="{prefix}assets/base.css">
<link rel="stylesheet" href="{prefix}assets/site.css">
<link rel="stylesheet" href="{prefix}assets/pages.css">
<script src="{prefix}assets/media.js"></script>
<script src="{prefix}assets/site.js" defer></script>
</head>
<body>
<div class="content">
{pages}
</div>
<div class="overlay-content">
{menu}
</div>
</body>
</html>
'''


def main():
    # clean old build output (keep .git and README)
    for name in os.listdir(OUT):
        if name in ('.git', 'README.md', 'src'):
            continue
        p = os.path.join(OUT, name)
        shutil.rmtree(p) if os.path.isdir(p) else os.remove(p)
    os.makedirs(os.path.join(OUT, 'assets'))
    for f in ('base.css', 'site.css', 'pages.css', 'site.js'):
        shutil.copy(os.path.join(HERE, f), os.path.join(OUT, 'assets', f))
    with open(os.path.join(OUT, 'assets', 'media.js'), 'w', encoding='utf-8') as f:
        f.write(media_js())
    for route, (title, ids) in ROUTES.items():
        d = os.path.join(OUT, route)
        os.makedirs(d, exist_ok=True)
        with open(os.path.join(d, 'index.html'), 'w', encoding='utf-8') as f:
            f.write(build_route(route, title, ids))
    # 404 → home
    with open(os.path.join(OUT, '404.html'), 'w', encoding='utf-8') as f:
        f.write(build_route('', 'Oto Space', ROUTES[''][1]).replace('href="assets/', 'href="/cargo-rebuild/assets/').replace('src="assets/', 'src="/cargo-rebuild/assets/'))
    open(os.path.join(OUT, '.nojekyll'), 'w').close()
    print('built', len(ROUTES), 'routes')


if __name__ == '__main__':
    main()
