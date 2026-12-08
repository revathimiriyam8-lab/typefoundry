"""FontTools-powered binary OpenType/TrueType/WOFF compiler & parser for TypeFoundry."""
from io import BytesIO
from typing import Any, Dict, List, Tuple

from fontTools.fontBuilder import FontBuilder
from fontTools.pens.t2CharStringPen import T2CharStringPen
from fontTools.pens.ttGlyphPen import TTGlyphPen
from fontTools.ttLib import TTFont


def draw_contours_to_pen(contours: List[Dict[str, Any]], pen: Any) -> None:
    """Draw TypeFoundry cubic Bézier contours onto any FontTools pen."""
    for contour in contours:
        pts = contour.get("points", [])
        if not pts:
            continue
        p0 = pts[0]
        pen.moveTo((round(p0["x"]), round(p0["y"])))
        closed = bool(contour.get("closed", True))
        seg_count = len(pts) if closed else len(pts) - 1
        for i in range(seg_count):
            a = pts[i]
            b = pts[(i + 1) % len(pts)]
            h_out = a.get("handleOut")
            h_in = b.get("handleIn")
            has_curve = bool(
                (h_out and (abs(h_out.get("x", 0)) > 0.01 or abs(h_out.get("y", 0)) > 0.01))
                or (h_in and (abs(h_in.get("x", 0)) > 0.01 or abs(h_in.get("y", 0)) > 0.01))
            )
            if has_curve:
                cp1 = (
                    round(a["x"] + (h_out["x"] if h_out else 0)),
                    round(a["y"] + (h_out["y"] if h_out else 0)),
                )
                cp2 = (
                    round(b["x"] + (h_in["x"] if h_in else 0)),
                    round(b["y"] + (h_in["y"] if h_in else 0)),
                )
                pen.curveTo(cp1, cp2, (round(b["x"]), round(b["y"])))
            else:
                pen.lineTo((round(b["x"]), round(b["y"])))
        if closed:
            pen.closePath()
        else:
            pen.endPath()


def compile_project_style(project: Dict[str, Any], style: Dict[str, Any], fmt: str = "otf") -> bytes:
    """Compile a TypeFoundry JSON project style into a real OTF, TTF, or WOFF binary via FontTools."""
    metrics = project.get("metrics", {})
    upm = int(metrics.get("unitsPerEm", 1000))
    ascender = int(metrics.get("ascender", 800))
    descender = int(metrics.get("descender", -200))

    glyphs_dict: Dict[str, Dict[str, Any]] = style.get("glyphs", {})
    sorted_glyphs = sorted(
        [g for g in glyphs_dict.values() if int(g.get("unicode", 0)) > 0],
        key=lambda g: int(g["unicode"]),
    )

    glyph_order = [".notdef"]
    cmap: Dict[int, str] = {}
    hmtx: Dict[str, Tuple[int, int]] = {".notdef": (600, 80)}

    for g in sorted_glyphs:
        name = g.get("name") or f"uni{int(g['unicode']):04X}"
        if name in hmtx:
            name = f"uni{int(g['unicode']):04X}"
        glyph_order.append(name)
        cmap[int(g["unicode"])] = name
        hmtx[name] = (max(0, int(g.get("advanceWidth", 500))), int(g.get("leftSideBearing", 0)))

    is_ttf = fmt == "ttf"
    fb = FontBuilder(upm, isTTF=is_ttf)
    fb.setupGlyphOrder(glyph_order)
    fb.setupCharacterMap(cmap)

    if is_ttf:
        glyf_map = {}
        notdef_pen = TTGlyphPen(None)
        notdef_pen.moveTo((80, 0))
        notdef_pen.lineTo((80, 680))
        notdef_pen.lineTo((520, 680))
        notdef_pen.lineTo((520, 0))
        notdef_pen.closePath()
        glyf_map[".notdef"] = notdef_pen.glyph()

        for g in sorted_glyphs:
            name = cmap[int(g["unicode"])]
            pen = TTGlyphPen(None)
            draw_contours_to_pen(g.get("contours", []), pen)
            glyf_map[name] = pen.glyph()
        fb.setupGlyf(glyf_map)
    else:
        charstrings = {}
        nd_pen = T2CharStringPen(600, None)
        nd_pen.moveTo((80, 0))
        nd_pen.lineTo((80, 680))
        nd_pen.lineTo((520, 680))
        nd_pen.lineTo((520, 0))
        nd_pen.closePath()
        charstrings[".notdef"] = nd_pen.getCharString()

        for g in sorted_glyphs:
            name = cmap[int(g["unicode"])]
            pen = T2CharStringPen(hmtx[name][0], None)
            draw_contours_to_pen(g.get("contours", []), pen)
            charstrings[name] = pen.getCharString()
        fb.setupCFF(
            psName=f"{project.get('slug', 'typefoundry')}-{style.get('name', 'Regular')}",
            fontInfo={"FullName": project.get("name", "Untitled")},
            charStringsDict=charstrings,
            privateDict={},
        )

    fb.setupHorizontalMetrics(hmtx)
    fb.setupHorizontalHeader(ascent=ascender, descent=descender, lineGap=int(metrics.get("lineGap", 0)))
    fb.setupNameTable(
        {
            "familyName": project.get("name", "Untitled"),
            "styleName": style.get("name", "Regular"),
            "version": f"Version {project.get('version', '1.000')}",
            "designer": project.get("designer", "TypeFoundry Designer"),
            "manufacturer": project.get("foundry", "TypeFoundry Studio"),
            "licenseDescription": project.get("license", "SIL Open Font License 1.1"),
        }
    )
    fb.setupOS2(
        sTypoAscender=ascender,
        sTypoDescender=descender,
        usWeightClass=int(style.get("weightClass", 400)),
        sxHeight=int(metrics.get("xHeight", 500)),
        sCapHeight=int(metrics.get("capHeight", 700)),
    )
    fb.setupPost(italicAngle=float(style.get("italicAngle", 0)))

    buf = BytesIO()
    if fmt == "woff":
        fb.font.flavor = "woff"
    fb.font.save(buf)
    raw = buf.getvalue()

    # Round-trip verification using FontTools TTFont
    verified = TTFont(BytesIO(raw))
    verified.close()
    return raw
