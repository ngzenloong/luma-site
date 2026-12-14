from pathlib import Path
from sys import argv
from fontTools.ttLib import TTFont, woff2

display, body = map(Path, argv[1:3])
output = Path(__file__).resolve().parent.parent / 'public' / 'fonts'
cuts = [
    ('TT Rationalist', display, 'TT Rationalist Trial ', 'rationalist', ['ExtraLight', 'Light', 'Regular', 'Medium', 'DemiBold', 'Bold', 'ExtraBold', 'Black']),
    ('TT Norms Pro', body, 'TTNormsPro-', 'norms', ['Regular', 'Medium', 'DemiBold', 'Bold']),
    ('TT Norms Pro Mono', body, 'TTNormsProMono-', 'norms-mono', ['Regular', 'Medium'])
]
faces = []
for family, folder, prefix, tag, styles in cuts:
    for weight, style in enumerate(styles, 2 if tag == 'rationalist' else 4):
        path = folder / (prefix + style + '.ttf')
        target = output / f'{tag}-{weight}00.woff2'
        woff2.compress(path, target)
        with TTFont(path) as source, TTFont(target) as saved:
            assert source.getBestCmap() == saved.getBestCmap()
            assert source.getGlyphOrder() == saved.getGlyphOrder()
            assert source['hmtx'].metrics == saved['hmtx'].metrics
            print(target.name, len(saved.getGlyphOrder()), target.stat().st_size)
        faces.append(f'@font-face {{ font-family: "{family}"; font-weight: {weight}00; font-display: swap; src: url("./{target.name}") format("woff2"); }}')
(output / 'primary.css').write_text('\n'.join(faces)+'\n')
