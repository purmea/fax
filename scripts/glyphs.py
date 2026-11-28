"""Turn the letters of the site name into fixed SVG outlines (Archivo Black, 125 % width).

Safari draws <text> inside SVG masks badly (wrong width, letters out of place),
so the window letters use these paths instead. Rerun after changing the name:

    pip install fonttools
    python3 scripts/glyphs.py path/to/Archivo[wdth,wght].ttf

Archivo: https://github.com/google/fonts/tree/main/ofl/archivo (OFL).
"""
import json, sys
from fontTools.ttLib import TTFont
from fontTools.varLib.instancer import instantiateVariableFont
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen

font = instantiateVariableFont(TTFont(sys.argv[1]), {"wdth": 125, "wght": 900})
gs, cmap = font.getGlyphSet(), font.getBestCmap()
upm = font["head"].unitsPerEm
out = {"upm": upm, "glyphs": {}}
for code in range(32, 127):
    name = cmap.get(code)
    if not name:
        continue
    pen = SVGPathPen(gs, lambda v: f"{v:.0f}")
    gs[name].draw(TransformPen(pen, (1, 0, 0, -1, 0, 0)))  # y down, baseline at 0
    out["glyphs"][chr(code)] = {"d": pen.getCommands(), "adv": gs[name].width}
json.dump(out, open("src/data/glyphs.json", "w"), separators=(",", ":"))
print(len(out["glyphs"]), "glyphs saved, upm", upm)
