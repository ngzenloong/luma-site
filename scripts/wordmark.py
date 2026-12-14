from pathlib import Path
from fontTools.ttLib import TTFont
from fontTools.pens.svgPathPen import SVGPathPen

public = Path(__file__).resolve().parent.parent / 'public'
assets = public / 'brand'

def outline(label, weight, color, icon=False):
    font = TTFont(public / 'fonts' / f'rationalist-{weight}.woff2')
    glyphs = font.getGlyphSet()
    cmap = font.getBestCmap()
    em = font['head'].unitsPerEm
    paths = ''
    x = 0
    for c in label:
        glyph = glyphs[cmap[ord(c)]]
        pen = SVGPathPen(glyphs)
        glyph.draw(pen)
        paths += f'<path transform="translate({x} 0)" d="{pen.getCommands()}"/>'
        x += round(glyph.width - .035 * em)
    height = int(em * .78)
    width = height if icon else int(x + .05 * em)
    offset = (width - x) // 2 if icon else int(.008 * em)
    baseline = int(em * .735)
    font.close()
    return f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {width} {height}" aria-label="{label}" role="img"><g transform="translate({offset} {baseline}) scale(1 -1)" fill="{color}">{paths}</g></svg>'

svgs = {
    "white": outline('luma.', 400, '#fafafa'),
    "micro": outline('l.', 500, '#050505', True),
}
for name, svg in svgs.items():
    (assets / f'luma-{name}.svg').write_text(svg + '\n')
