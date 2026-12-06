"""
Photo Studio – import editable templates into an album (standard library only).

  · PowerPoint (.pptx): what Canva ("Share › Download › Microsoft PowerPoint"), Google Slides,
    PowerPoint and thousands of free templates produce. Each slide becomes a page.
  · SVG: one drawing = one page.
  · Photo Studio model (.psmodele): an album's look and pages saved by Photo Studio to share.

A page made from a template is "free": its frames, texts and decorations sit at the positions of
the template (fractions of the page), not in a layout grid. Photos of the template become empty
frames (the user's photos go there); everything else stays editable: texts keep their font, size
and colour, shapes are redrawn as vector drawings, images stay images.
"""
import base64
import json
import math
import posixpath
import re
import uuid
import zipfile
from io import BytesIO
import xml.etree.ElementTree as ET

P = "http://schemas.openxmlformats.org/presentationml/2006/main"
A = "http://schemas.openxmlformats.org/drawingml/2006/main"
R = "http://schemas.openxmlformats.org/officeDocument/2006/relationships"
PKG = "http://schemas.openxmlformats.org/package/2006/relationships"
NS = {"p": P, "a": A, "r": R}
EMU_PT = 12700
MAX_UNZIPPED = 600 * 1024 * 1024
PHOTO_EXT = {".jpg", ".jpeg"}


def uid():
    return uuid.uuid4().hex[:8]


class TemplateError(Exception):
    pass


# ── colours ───────────────────────────────────────────────────────────────────
def _hex(r, g, b):
    return "#%02x%02x%02x" % tuple(max(0, min(255, round(v))) for v in (r, g, b))


def _lum(hexc, mod=1.0, off=0.0):
    """DrawingML lumMod / lumOff, done in HLS."""
    import colorsys
    r, g, b = (int(hexc[i:i + 2], 16) / 255 for i in (1, 3, 5))
    h, l, s = colorsys.rgb_to_hls(r, g, b)
    l = max(0.0, min(1.0, l * mod + off))
    r, g, b = colorsys.hls_to_rgb(h, l, s)
    return _hex(r * 255, g * 255, b * 255)


class Pptx:
    def __init__(self, data: bytes, save_asset):
        try:
            self.z = zipfile.ZipFile(BytesIO(data))
        except zipfile.BadZipFile:
            raise TemplateError("Ce fichier PowerPoint est illisible.")
        if sum(i.file_size for i in self.z.infolist()) > MAX_UNZIPPED:
            raise TemplateError("Fichier trop volumineux.")
        self.save_asset = save_asset
        self.media = {}                                   # zip path -> asset name
        pres = self.xml("ppt/presentation.xml")
        sz = pres.find("p:sldSz", NS)
        self.W, self.H = int(sz.get("cx")), int(sz.get("cy"))
        prels = self.rels("ppt/presentation.xml")
        self.slides = [prels[s.get(f"{{{R}}}id")][0] for s in pres.findall("p:sldIdLst/p:sldId", NS)]
        self.colors, self.fonts, self._photo = {}, {}, {}
        self.embedded = self._fonts(pres, prels)
        theme = next((t for t, typ in prels.values() if typ.endswith("/theme")), None)
        if theme:
            self._theme(self.xml(theme))

    def _fonts(self, pres, prels):
        """Fonts the file carries (Canva embeds the ones its template uses): saved so the album shows them."""
        out = []
        for ef in pres.findall("p:embeddedFontLst/p:embeddedFont", NS):
            fam = (ef.find("p:font", NS).get("typeface") or "").strip()
            for kind, weight, style in (("regular", 400, "normal"), ("bold", 700, "normal"), ("italic", 400, "italic"), ("boldItalic", 700, "italic")):
                e = ef.find(f"p:{kind}", NS)
                t = prels.get(e.get(f"{{{R}}}id")) if e is not None else None
                if not fam or not t:
                    continue
                try:
                    ttf = eot_to_font(self.z.read(t[0]))
                except KeyError:
                    ttf = None
                if ttf:
                    out.append({"family": fam, "weight": weight, "style": style, "src": self.save_asset(ttf, ".ttf")})
        return out

    # ── package helpers ──
    def xml(self, path):
        try:
            return ET.fromstring(self.z.read(path))
        except KeyError:
            raise TemplateError(f"Partie manquante dans le fichier : {path}")

    def rels(self, part):
        d, b = posixpath.split(part)
        path = posixpath.join(d, "_rels", b + ".rels")
        out = {}
        if path not in self.z.namelist():
            return out
        for r in ET.fromstring(self.z.read(path)).findall(f"{{{PKG}}}Relationship"):
            if r.get("TargetMode") == "External":
                continue
            out[r.get("Id")] = (posixpath.normpath(posixpath.join(d, r.get("Target"))), r.get("Type", ""))
        return out

    def _theme(self, t):
        cs = t.find(".//a:clrScheme", NS)
        if cs is not None:
            for c in cs:
                name = c.tag.split("}")[1]
                v = c.find("a:srgbClr", NS)
                if v is None:
                    v = c.find("a:sysClr", NS)
                    val = v.get("lastClr") if v is not None else None
                else:
                    val = v.get("val")
                if val:
                    self.colors[name] = "#" + val.lower()
        for k, tag in (("+mj-lt", "a:majorFont/a:latin"), ("+mn-lt", "a:minorFont/a:latin")):
            f = t.find(f".//a:fontScheme/{tag}", NS)
            if f is not None and f.get("typeface"):
                self.fonts[k] = f.get("typeface")

    def color(self, el):
        """(hex, alpha) of the first colour inside el, or (None, 1)."""
        if el is None:
            return None, 1.0
        for c in el:
            tag = c.tag.split("}")[1]
            val = None
            if tag == "srgbClr":
                val = "#" + c.get("val", "000000").lower()
            elif tag == "schemeClr":
                k = {"bg1": "lt1", "tx1": "dk1", "bg2": "lt2", "tx2": "dk2"}.get(c.get("val"), c.get("val"))
                val = self.colors.get(k, "#000000")
            elif tag == "sysClr":
                val = "#" + (c.get("lastClr") or "000000").lower()
            elif tag == "prstClr":
                val = {"white": "#ffffff", "black": "#000000", "red": "#ff0000", "blue": "#0000ff"}.get(c.get("val"), "#000000")
            if val is None:
                continue
            mod = off = None
            alpha = 1.0
            for m in c:
                mt, mv = m.tag.split("}")[1], int(m.get("val", "100000")) / 100000
                if mt == "lumMod":
                    mod = mv
                elif mt == "lumOff":
                    off = mv
                elif mt == "alpha":
                    alpha = mv
                elif mt == "shade":
                    mod = (mod or 1) * mv
                elif mt == "tint":                       # towards white
                    off = (off or 0) + (1 - mv)
            if mod is not None or off is not None:
                val = _lum(val, mod if mod is not None else 1, off or 0)
            return val, alpha
        return None, 1.0

    def asset(self, zpath):
        if zpath not in self.media:
            ext = posixpath.splitext(zpath)[1].lower()
            if ext in (".emf", ".wmf", ".tif", ".tiff"):
                self.media[zpath] = None                  # not shown by a browser
            else:
                data = self.z.read(zpath)
                if ext == ".svg":                       # PowerPoint stretches pictures to their box: so must the SVG
                    txt = data.decode("utf-8", "replace")
                    txt = re.sub(r'(<svg\b[^>]*?)\s+preserveAspectRatio="[^"]*"', r"\1", txt, count=1)
                    data = re.sub(r"<svg\b", '<svg preserveAspectRatio="none"', txt, count=1).encode("utf-8")
                self.media[zpath] = self.save_asset(data, ext)
        return self.media[zpath]

    # ── geometry ──
    # A transform maps a box given in a group's own coordinates (centre, size, rotation in degrees)
    # to the slide: groups scale their children, move them and turn them around the group's centre.
    @staticmethod
    def xfrm(spPr):
        x = spPr.find("a:xfrm", NS) if spPr is not None else None
        if x is None:
            return None
        off, ext = x.find("a:off", NS), x.find("a:ext", NS)
        if off is None or ext is None:
            return None
        return {"x": int(off.get("x")), "y": int(off.get("y")), "w": int(ext.get("cx")), "h": int(ext.get("cy")),
                "rot": int(x.get("rot", "0")) / 60000, "flipH": x.get("flipH") in ("1", "true"), "flipV": x.get("flipV") in ("1", "true")}

    @staticmethod
    def IDENT(cx, cy, w, h, rot):
        return cx, cy, w, h, rot

    @staticmethod
    def group_transform(x, parent):
        off, ext = x.find("a:off", NS), x.find("a:ext", NS)
        choff, chext = x.find("a:chOff", NS), x.find("a:chExt", NS)
        ox, oy, ew, eh = int(off.get("x")), int(off.get("y")), int(ext.get("cx")), int(ext.get("cy"))
        cx0 = int(choff.get("x")) if choff is not None else 0
        cy0 = int(choff.get("y")) if choff is not None else 0
        cw = int(chext.get("cx")) if chext is not None and int(chext.get("cx")) else ew or 1
        ch = int(chext.get("cy")) if chext is not None and int(chext.get("cy")) else eh or 1
        sx, sy = (ew / cw if cw else 1), (eh / ch if ch else 1)
        grot = int(x.get("rot", "0")) / 60000
        gcx, gcy = ox + ew / 2, oy + eh / 2
        c, s = math.cos(math.radians(grot)), math.sin(math.radians(grot))

        def T(cx, cy, w, h, rot):
            px, py = ox + (cx - cx0) * sx, oy + (cy - cy0) * sy        # into the parent's coordinates
            dx, dy = px - gcx, py - gcy                               # turned around the group's centre
            return parent(gcx + dx * c - dy * s, gcy + dx * s + dy * c, w * sx, h * sy, rot + grot)
        return T

    def place(self, g, T):
        """element box -> ([x, y, w, h] fractions of the slide, rotation)"""
        cx, cy, w, h, rot = T(g["x"] + g["w"] / 2, g["y"] + g["h"] / 2, g["w"], g["h"], g["rot"])
        rot = (rot + 180) % 360 - 180
        return [(cx - w / 2) / self.W, (cy - h / 2) / self.H, w / self.W, h / self.H], round(rot, 2)

    @staticmethod
    def image_rect(blip_fill):
        """Where the picture sits inside its box (fractions of the box): a:srcRect crops the picture,
        a:stretch/a:fillRect places it – negative insets make it larger than the box (Canva crops that way)."""
        if blip_fill is None:
            return None
        def ltrb(el):
            return [int(el.get(k, "0")) / 100000 for k in ("l", "t", "r", "b")] if el is not None else [0, 0, 0, 0]
        fl, ft, fr, fb = ltrb(blip_fill.find("a:stretch/a:fillRect", NS))
        sl, st, sr, sb = ltrb(blip_fill.find("a:srcRect", NS))
        fx, fy, fw, fh = fl, ft, 1 - fl - fr, 1 - ft - fb
        iw, ih = fw / max(1e-6, 1 - sl - sr), fh / max(1e-6, 1 - st - sb)
        ir = [fx - sl * iw, fy - st * ih, iw, ih]
        return [round(v, 5) for v in ir]

    # ── slides ──
    def pages(self):
        out = []
        for i, path in enumerate(self.slides):
            s = self.xml(path)
            self.rel = self.rels(path)
            page = {"id": uid(), "type": "cover" if i == 0 else "photos", "free": True, "layout": "1",
                    "geom": {"slots": [], "texts": [], "bleed": True}, "items": [], "notes": [], "extras": [], "nodecor": True}
            bg = self.background(s, path)
            if bg:
                page["bg"] = bg
            self.first = True
            self.walk(s.find("p:cSld/p:spTree", NS), self.IDENT, page, path)
            self.layer(page)
            out.append(page)
        return out

    def background(self, s, path):
        """Slide background, else its layout's, else its master's."""
        chain, cur = [s], path
        for _ in range(2):
            nxt = next((t for t, typ in self.rels(cur).values() if typ.endswith(("/slideLayout", "/slideMaster"))), None)
            if not nxt:
                break
            chain.append(self.xml(nxt)); cur = nxt
        for doc, docpath in zip(chain, [path] + [None] * 2):
            bg = doc.find("p:cSld/p:bg", NS)
            if bg is None:
                continue
            pr = bg.find("p:bgPr", NS)
            if pr is not None:
                c, _ = self.color(pr.find("a:solidFill", NS))
                if c:
                    return {"color": c}
                gf = pr.find("a:gradFill", NS)
                if gf is not None:
                    stops = [self.color(gs)[0] for gs in gf.findall("a:gsLst/a:gs", NS)]
                    lin = gf.find("a:lin", NS)
                    if len(stops) >= 2:
                        return {"color": stops[0], "grad": {"type": "linear", "c2": stops[-1],
                                                            "angle": (int(lin.get("ang", "5400000")) / 60000 + 90) % 360 if lin is not None else 180}}
                bf = pr.find("a:blipFill/a:blip", NS)
                if bf is not None and docpath:
                    t = self.rel.get(bf.get(f"{{{R}}}embed"))
                    name = self.asset(t[0]) if t else None
                    if name:
                        return {"src": name, "opacity": 1, "fit": "cover"}
            ref = bg.find("p:bgRef", NS)
            if ref is not None:
                c, _ = self.color(ref)
                if c:
                    return {"color": c}
        return None

    def walk(self, tree, T, page, path):
        if tree is None:
            return
        for el in tree:
            tag = el.tag.split("}")[1]
            if tag == "grpSp":
                x = el.find("p:grpSpPr/a:xfrm", NS)
                self.walk(el, self.group_transform(x, T) if x is not None and x.find("a:off", NS) is not None else T, page, path)
            elif tag == "pic":
                self.picture(el, T, page)
            elif tag in ("sp", "cxnSp"):
                self.shape(el, T, page, line=tag == "cxnSp")
            elif tag == "AlternateContent":
                ch = el.find("{http://schemas.openxmlformats.org/markup-compatibility/2006}Fallback")
                if ch is not None:
                    self.walk(ch, T, page, path)

    def media_of(self, blip):
        """(zip path of the picture, is it a photo?) – the SVG version of vector graphics is preferred"""
        svg = next((e for e in blip.iter() if e.tag.endswith("}svgBlip")), None)
        t = self.rel.get((svg if svg is not None else blip).get(f"{{{R}}}embed"))
        if not t:
            return None, False
        ext = posixpath.splitext(t[0])[1].lower()
        if svg is None and ext == ".png" and self.opaque(t[0]):
            return t[0], True                            # a photo saved as PNG (no transparency)
        return t[0], ext in PHOTO_EXT and svg is None

    def opaque(self, zpath):
        try:
            from PIL import Image
            im = Image.open(BytesIO(self.z.read(zpath)))
            if im.mode in ("RGB", "L", "CMYK", "YCbCr"):
                return True
            a = im.convert("RGBA").getchannel("A")
            a.thumbnail((64, 64))
            return min(a.getdata()) > 250
        except Exception:
            return False

    def image(self, page, el_fill, blip, g, T, prst):
        """A picture of the template: the page background, an empty photo frame, or a decoration."""
        zpath, photo = self.media_of(blip)
        if not zpath:
            return
        photo = photo and self.photo_like(zpath)
        r, rot = self.place(g, T)
        first, self.first = self.first, False
        # the bottom-most picture covering the whole page is the page's background (paper, texture…)
        full = r[0] <= .02 and r[1] <= .02 and r[0] + r[2] >= .98 and r[1] + r[3] >= .98
        if first and full and not photo:          # paper, texture, grid: the page background
            name = self.asset(zpath)
            if name:
                page["bg"] = {**(page.get("bg") or {}), "src": name, "opacity": 1, "fit": "cover"}
                return
        if photo and r[2] * r[3] >= 0.02:              # a sample photo: a frame for the user's photo (shown until replaced)
            self.frame(page, r, rot, prst, sample=self.asset(zpath), sir=self.image_rect(el_fill))
            return
        name = self.asset(zpath)
        if not name:
            return
        alpha = blip.find("a:alphaModFix", NS)
        x = {"id": uid(), "kind": "image", "src": name, "r": r, "rot": rot, "flip": g["flipH"], "flipV": g["flipV"],
             "opacity": int(alpha.get("amt")) / 100000 if alpha is not None else 1}
        ir = self.image_rect(el_fill)
        if ir:
            x["ir"] = ir
        if prst == "ellipse":
            x["clip"] = "ellipse"
        self.add(page, x)

    def picture(self, el, T, page):
        g = self.xfrm(el.find("p:spPr", NS))
        bf = el.find("p:blipFill", NS)
        blip = bf.find("a:blip", NS) if bf is not None else None
        if g is None or blip is None:
            return
        geom = el.find("p:spPr/a:prstGeom", NS)
        self.image(page, bf, blip, g, T, geom.get("prst") if geom is not None else "rect")

    @staticmethod
    def add(page, x):
        """a decoration, remembering its stacking order (see layer)"""
        page["extras"].append(x)
        page.setdefault("_z", []).append(("extra", len(page["extras"]) - 1))

    def photo_like(self, zpath):
        """A real photo, or a paper / texture picture? Textures are flat: little contrast, few edges."""
        if zpath not in self._photo:
            try:
                import numpy as np
                from PIL import Image
                im = Image.open(BytesIO(self.z.read(zpath))).convert("RGB")
                im.thumbnail((64, 64))
                a = np.asarray(im, np.float32) / 255
                lum = a @ np.array([.299, .587, .114], np.float32)
                edges = np.abs(np.diff(lum, axis=1)).mean() + np.abs(np.diff(lum, axis=0)).mean()
                self._photo[zpath] = bool(lum.std() > .08 or edges > .05)
            except Exception:
                self._photo[zpath] = True
        return self._photo[zpath]

    def frame(self, page, r, rot, prst, geom=None, sample=None, sir=None):
        shape = {"ellipse": "circle", "hexagon": "hexagon", "octagon": "octagon", "diamond": "diamond", "triangle": "triangle",
                 "star5": "star", "heart": "heart", "parallelogram": "para"}.get(prst)
        page["geom"]["slots"].append(r)
        it = {"sample": sample} if sample else {}
        if sample and sir and any(abs(a - b) > 1e-3 for a, b in zip(sir, [0, 0, 1, 1])):
            it["sir"] = sir                             # the sample photo's crop in the template
        if shape:
            it["shape"] = shape
        if prst == "roundRect":
            it["round"] = 12
        if rot:
            it["rot"] = rot
        page["items"].append(it or None)
        page.setdefault("_z", []).append(("slot", len(page["geom"]["slots"]) - 1))

    def shape(self, el, T, page, line=False):
        spPr = el.find("p:spPr", NS)
        g = self.xfrm(spPr)
        if g is None:
            return
        geom = spPr.find("a:prstGeom", NS)
        prst = geom.get("prst") if geom is not None else ("custom" if spPr.find("a:custGeom", NS) is not None else "rect")
        bf = spPr.find("a:blipFill", NS)
        blip = bf.find("a:blip", NS) if bf is not None else None
        if blip is not None:                            # a picture inside a shape (how Canva exports every image)
            self.image(page, bf, blip, g, T, prst if prst != "custom" else self.cust_kind(spPr))
        else:
            svg = self.shape_svg(spPr, g, prst, line)
            if svg:
                r, rot = self.place(g, T)
                self.first = False
                self.add(page, {"id": uid(), "kind": "icon", "svg": svg, "r": r, "rot": rot, "flip": g["flipH"], "flipV": g["flipV"], "opacity": 1, "name": "forme"})
        body = el.find("p:txBody", NS)
        if body is not None:
            r, rot = self.place(g, T)
            self.text(body, r, rot, page)

    @staticmethod
    def cust_kind(spPr):
        """A custom outline that is just the box (Canva writes rectangles that way) counts as a rectangle."""
        paths = spPr.findall("a:custGeom/a:pathLst/a:path", NS)
        if len(paths) == 1 and len(paths[0].findall("a:moveTo", NS)) == 1 and not paths[0].findall("a:cubicBezTo", NS):
            return "rect"
        return "custom"

    def shape_svg(self, spPr, g, prst, line):
        fill, fa = self.color(spPr.find("a:solidFill", NS))
        grad = spPr.find("a:gradFill", NS)
        ln = spPr.find("a:ln", NS)
        stroke, sa, sw = None, 1, 0
        if ln is not None and ln.find("a:noFill", NS) is None:
            stroke, sa = self.color(ln.find("a:solidFill", NS))
            sw = int(ln.get("w", "12700")) / EMU_PT
        if spPr.find("a:noFill", NS) is not None:
            fill = None
        defs = ""
        if grad is not None:
            stops = [(int(gs.get("pos", "0")) / 1000, *self.color(gs)) for gs in grad.findall("a:gsLst/a:gs", NS)]
            lin = grad.find("a:lin", NS)
            ang = int(lin.get("ang", "0")) / 60000 if lin is not None else 90
            x2, y2 = .5 + .5 * math.cos(math.radians(ang)), .5 + .5 * math.sin(math.radians(ang))
            defs = (f'<defs><linearGradient id="g" x1="{1 - x2:.3f}" y1="{1 - y2:.3f}" x2="{x2:.3f}" y2="{y2:.3f}">' +
                    "".join(f'<stop offset="{p:.1f}%" stop-color="{c}" stop-opacity="{a:.2f}"/>' for p, c, a in stops if c) +
                    "</linearGradient></defs>")
            fill, fa = "url(#g)", 1
        if not fill and not stroke:
            return None
        w, h = max(g["w"], 1) / EMU_PT, max(g["h"], 1) / EMU_PT     # in points
        paint = f'fill="{fill or "none"}" fill-opacity="{fa:.3f}"' + (f' stroke="{stroke}" stroke-opacity="{sa:.3f}" stroke-width="{sw:.2f}"' if stroke else "")
        pad = sw / 2
        if line or prst in ("line", "straightConnector1"):
            body = f'<line x1="0" y1="0" x2="{w:.2f}" y2="{h:.2f}" stroke="{stroke or fill or "#000"}" stroke-width="{max(sw, 1):.2f}"/>'
        elif prst == "ellipse":
            body = f'<ellipse cx="{w / 2:.2f}" cy="{h / 2:.2f}" rx="{max(w / 2 - pad, .1):.2f}" ry="{max(h / 2 - pad, .1):.2f}" {paint}/>'
        elif prst == "roundRect":
            av = spPr.find("a:prstGeom/a:avLst/a:gd", NS)
            k = int(re.sub(r"\D", "", av.get("fmla", "16667"))) / 100000 if av is not None else .16667
            rr = min(w, h) * k
            body = f'<rect x="{pad:.2f}" y="{pad:.2f}" width="{max(w - sw, .1):.2f}" height="{max(h - sw, .1):.2f}" rx="{rr:.2f}" {paint}/>'
        elif prst == "custom":
            body = self.cust_path(spPr.find("a:custGeom", NS), w, h, paint)
        else:
            pts = {"triangle": [(.5, 0), (1, 1), (0, 1)], "rtTriangle": [(0, 0), (1, 1), (0, 1)], "diamond": [(.5, 0), (1, .5), (.5, 1), (0, .5)],
                   "hexagon": [(.25, 0), (.75, 0), (1, .5), (.75, 1), (.25, 1), (0, .5)], "parallelogram": [(.25, 0), (1, 0), (.75, 1), (0, 1)],
                   "star5": [(.5 + .5 * math.cos(math.radians(-90 + i * 36)) * (1 if i % 2 == 0 else .4),
                              .5 + .5 * math.sin(math.radians(-90 + i * 36)) * (1 if i % 2 == 0 else .4)) for i in range(10)]}.get(prst)
            if pts:
                body = f'<polygon points="{" ".join(f"{x * w:.2f},{y * h:.2f}" for x, y in pts)}" {paint}/>'
            else:
                body = f'<rect x="{pad:.2f}" y="{pad:.2f}" width="{max(w - sw, .1):.2f}" height="{max(h - sw, .1):.2f}" {paint}/>'
        if not body:
            return None
        return f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {w:.2f} {h:.2f}" preserveAspectRatio="none" overflow="visible">{defs}{body}</svg>'

    @staticmethod
    def cust_path(cg, w, h, paint):
        out = []
        for p in cg.findall("a:pathLst/a:path", NS):
            pw, ph = int(p.get("w", "0")) or 1, int(p.get("h", "0")) or 1
            sx, sy = w / pw, h / ph
            d = []
            for c in p:
                t = c.tag.split("}")[1]
                pts = [(int(pt.get("x")) * sx, int(pt.get("y")) * sy) for pt in c.findall("a:pt", NS)]
                if t == "moveTo" and pts:
                    d.append("M%.2f %.2f" % pts[0])
                elif t == "lnTo" and pts:
                    d.append("L%.2f %.2f" % pts[0])
                elif t == "cubicBezTo" and len(pts) == 3:
                    d.append("C" + " ".join("%.2f %.2f" % q for q in pts))
                elif t == "quadBezTo" and len(pts) == 2:
                    d.append("Q" + " ".join("%.2f %.2f" % q for q in pts))
                elif t == "close":
                    d.append("Z")
            if d:
                out.append(f'<path fill-rule="evenodd" d="{" ".join(d)}" {paint}/>')
        return "".join(out)

    def text(self, body, r, rot, page):
        if body is None:
            return
        fscale = 1.0
        na = body.find("a:bodyPr/a:normAutofit", NS)
        if na is not None and na.get("fontScale"):
            fscale = int(na.get("fontScale")) / 100000
        wpt = self.W / EMU_PT
        bp = body.find("a:bodyPr", NS)
        anchor = {"t": "top", "ctr": "middle", "b": "bottom"}.get(bp.get("anchor", "t") if bp is not None else "t", "top")
        paras = []
        for p in body.findall("a:p", NS):
            runs = [x for x in p if x.tag.split("}")[1] in ("r", "fld")]
            text = "".join((x.findtext("a:t", "", NS) or "") for x in runs)
            br = len(p.findall("a:br", NS))
            rp = runs[0].find("a:rPr", NS) if runs else p.find("a:endParaRPr", NS)
            ppr = p.find("a:pPr", NS)
            st = self.run_style(rp, fscale, wpt)
            st["align"] = {"l": "left", "ctr": "center", "r": "right", "just": "left"}.get(ppr.get("algn") if ppr is not None else None, "left")
            st["va"] = anchor
            ls = ppr.find("a:lnSpc", NS) if ppr is not None else None
            if ls is not None:
                pts, pct = ls.find("a:spcPts", NS), ls.find("a:spcPct", NS)
                sz_pt = st["size"] * wpt / 100 / max(fscale, .01)
                if pts is not None:
                    st["lh"] = round(int(pts.get("val")) / 100 / max(sz_pt, 1), 3)
                elif pct is not None:
                    st["lh"] = round(int(pct.get("val")) / 100000 * 1.2, 3)
            paras.append((text + "\n" * br, st))
        if not any(t.strip() for t, _ in paras):
            return
        # consecutive paragraphs with the same look become one text; the box is shared by height
        groups = []
        for t, st in paras:
            key = json.dumps(st, sort_keys=True)
            if groups and groups[-1][0] == key:
                groups[-1][1].append(t)
            else:
                groups.append([key, [t], st])
        weights = [max(1, len(g[1])) * g[2]["size"] * min(2.5, max(.6, g[2].get("lh", 1.2))) for g in groups]
        y = r[1]
        for (key, lines, st), wgt in zip(groups, weights):
            h = r[3] * wgt / sum(weights)
            text = "\n".join(lines).strip("\n")
            if text.strip():
                page["extras"].append({"id": uid(), "kind": "text", "text": text, "r": [r[0], y, r[2], h], "rot": rot, **st})
            y += h

    def run_style(self, rp, fscale, wpt):
        sz = int(rp.get("sz")) / 100 if rp is not None and rp.get("sz") else 18
        st = {"size": round(sz * fscale / wpt * 100, 2), "font": "text"}
        if rp is not None:
            if rp.get("b") == "1":
                st["bold"] = True
            if rp.get("i") == "1":
                st["italic"] = True
            if rp.get("cap") == "all":
                st["upper"] = True
            if rp.get("spc"):
                st["ls"] = round(int(rp.get("spc")) / 100 / max(sz, 1), 3)
            c, _ = self.color(rp.find("a:solidFill", NS))
            if c:
                st["color"] = c
            lat = rp.find("a:latin", NS)
            if lat is not None and lat.get("typeface"):
                tf = self.fonts.get(lat.get("typeface"), lat.get("typeface"))
                st["ff"] = re.sub(r"\s+(Bold|Italic|Regular|Light|Medium|SemiBold|Black)\b.*$", "", tf).strip()
        if "color" not in st:
            st["color"] = self.colors.get("dk1", "#000000")
        return st

    @staticmethod
    def layer(page):
        """Decorations under a photo of the template (coloured blocks, frames behind photos) must stay under it."""
        z = page.pop("_z", [])
        slots = page["geom"]["slots"]
        order = {}
        for k, (kind, i) in enumerate(z):
            order[(kind, i)] = k
        for i, x in enumerate(page["extras"]):
            if x["kind"] == "text" or ("extra", i) not in order:
                continue
            zi = order[("extra", i)]
            for j, s in enumerate(slots):
                if order.get(("slot", j), -1) > zi and _overlap(x["r"], s) > 0.15 * min(x["r"][2] * x["r"][3], s[2] * s[3]):
                    x["under"] = True
                    break
        page["items"] = page["items"] or []


def _overlap(a, b):
    w = min(a[0] + a[2], b[0] + b[2]) - max(a[0], b[0])
    h = min(a[1] + a[3], b[1] + b[3]) - max(a[1], b[1])
    return max(0, w) * max(0, h)


def eot_to_font(d: bytes):
    """PowerPoint stores embedded fonts as Embedded OpenType: unwrap the TrueType/OpenType data."""
    import struct
    if d[:4] in (b"\x00\x01\x00\x00", b"OTTO", b"true"):
        return d
    if len(d) < 40 or d[34:36] != b"LP":
        return None
    size, fsize = struct.unpack_from("<II", d, 0)
    flags = struct.unpack_from("<I", d, 12)[0]
    if flags & 0x4:                                   # MicroType Express compression: not supported
        return None
    size = min(size, len(d))
    data = d[size - fsize:size]
    if flags & 0x10000000:                            # XOR-obfuscated
        data = bytes(b ^ 0x50 for b in data)
    return data if data[:4] in (b"\x00\x01\x00\x00", b"OTTO", b"true") else None


def parse_pptx(data: bytes, save_asset):
    p = Pptx(data, save_asset)
    pages = p.pages()
    if not pages:
        raise TemplateError("Aucune diapositive dans ce fichier.")
    return {"pages": pages, "aspect": p.W / p.H, "source": "PowerPoint", "fonts": p.embedded}


# ── SVG: one drawing = one page ──────────────────────────────────────────────
SVGNS = "http://www.w3.org/2000/svg"
XLINK = "http://www.w3.org/1999/xlink"


def _num(v, default=0.0):
    m = re.match(r"\s*(-?[\d.]+)", str(v or ""))
    return float(m.group(1)) if m else default


def _style(el, prop):
    """an SVG presentation attribute, or the same property in its style attribute"""
    if el.get(prop):
        return el.get(prop)
    m = re.search(rf"(?:^|;)\s*{prop}\s*:\s*([^;]+)", el.get("style", "") or "")
    return m.group(1).strip() if m else None


def parse_svg(data: bytes, save_asset):
    if len(data) > 60 * 1024 * 1024:
        raise TemplateError("Fichier trop volumineux.")
    text = data.decode("utf-8", "replace")
    if re.search(r"<script|<!ENTITY|<foreignObject", text, re.I):
        raise TemplateError("Ce SVG contient des éléments non pris en charge.")
    try:
        root = ET.fromstring(text)
    except ET.ParseError:
        raise TemplateError("Ce fichier SVG est illisible.")
    vb = [float(v) for v in re.split(r"[\s,]+", root.get("viewBox", "").strip())] if root.get("viewBox") else None
    W, H = (vb[2], vb[3]) if vb and len(vb) == 4 else (_num(root.get("width"), 1000), _num(root.get("height"), 1000))
    X0, Y0 = (vb[0], vb[1]) if vb and len(vb) == 4 else (0, 0)
    page = {"id": uid(), "type": "photos", "free": True, "layout": "1", "geom": {"slots": [], "texts": [], "bleed": True},
            "items": [], "notes": [], "extras": [], "nodecor": True}
    pulled = []

    def tr(t):
        """translate / scale only; anything else keeps the element inside the drawing"""
        tx = ty = 0.0
        sx = sy = 1.0
        for name, args in re.findall(r"(\w+)\s*\(([^)]*)\)", t or ""):
            v = [float(a) for a in re.split(r"[\s,]+", args.strip()) if a]
            if name == "translate":
                tx += v[0] * sx; ty += (v[1] if len(v) > 1 else 0) * sy
            elif name == "scale":
                sx *= v[0]; sy *= v[1] if len(v) > 1 else v[0]
            elif name == "matrix" and len(v) == 6 and abs(v[1]) < 1e-6 and abs(v[2]) < 1e-6:
                tx += v[4] * sx; ty += v[5] * sy; sx *= v[0]; sy *= v[3]
            else:
                return None
        return tx, ty, sx, sy

    def walk(el, T, parent):
        for ch in list(el):
            tag = ch.tag.split("}")[1] if "}" in ch.tag else ch.tag
            t = tr(ch.get("transform"))
            if t is None:
                continue
            a, b, c, d = T
            CT = (a + c * t[0], b + d * t[1], c * t[2], d * t[3])
            if tag == "g":
                walk(ch, CT, ch)
            elif tag == "image":
                href = ch.get(f"{{{XLINK}}}href") or ch.get("href") or ""
                m = re.match(r"data:image/(png|jpe?g|webp|gif|svg\+xml);base64,(.*)", href, re.S)
                if not m:
                    continue
                x, y = CT[0] + CT[2] * _num(ch.get("x")), CT[1] + CT[3] * _num(ch.get("y"))
                w, h = CT[2] * _num(ch.get("width")), CT[3] * _num(ch.get("height"))
                r = [(x - X0) / W, (y - Y0) / H, w / W, h / H]
                kind = m.group(1)
                if kind in ("jpeg", "jpg") and r[2] * r[3] >= 0.02:
                    page["geom"]["slots"].append(r); page["items"].append(None)
                else:
                    ext = {"svg+xml": ".svg", "jpeg": ".jpg"}.get(kind, "." + kind)
                    name = save_asset(base64.b64decode(m.group(2)), ext)
                    page["extras"].append({"id": uid(), "kind": "image", "src": name, "r": r, "rot": 0, "opacity": 1})
                pulled.append((parent, ch))
            elif tag == "text" and "".join(ch.itertext()).strip():
                size = CT[3] * _num(_style(ch, "font-size"), 16)
                x, y = CT[0] + CT[2] * _num(ch.get("x")), CT[1] + CT[3] * _num(ch.get("y"))
                anchor = ch.get("text-anchor", "start")
                txt = "".join(ch.itertext()).strip()
                w = max(len(txt) * size * .62, size * 2)
                left = x - (w / 2 if anchor == "middle" else w if anchor == "end" else 0)
                st = {"size": round(size / W * 100, 2), "font": "text", "align": {"middle": "center", "end": "right"}.get(anchor, "left")}
                fill = _style(ch, "fill")
                if fill and fill.startswith("#"):
                    st["color"] = fill
                ff = _style(ch, "font-family")
                if ff:
                    st["ff"] = ff.split(",")[0].strip(" '\"")
                if (_style(ch, "font-weight") or "") in ("bold", "700", "800", "900"):
                    st["bold"] = True
                page["extras"].append({"id": uid(), "kind": "text", "text": txt, "r": [(left - X0) / W, (y - size * .95 - Y0) / H, w / W, size * 1.25 / H], "rot": 0, **st})
                pulled.append((parent, ch))

    walk(root, (0.0, 0.0, 1.0, 1.0), root)
    for parent, ch in pulled:
        parent.remove(ch)
    # what is left (shapes, text drawn as outlines…) stays a drawing under the photos and texts
    ET.register_namespace("", SVGNS)
    ET.register_namespace("xlink", XLINK)
    rest = ET.tostring(root, encoding="unicode")
    if re.search(r"<(\w+:)?(path|rect|circle|ellipse|polygon|polyline|line|use)\b", rest):
        root.set("preserveAspectRatio", "none")
        page["extras"].insert(0, {"id": uid(), "kind": "icon", "svg": ET.tostring(root, encoding="unicode"), "r": [0, 0, 1, 1],
                                  "rot": 0, "opacity": 1, "under": True, "name": "dessin du modèle"})
    return {"pages": [page], "aspect": W / H, "source": "SVG"}


# ── Photo Studio model ───────────────────────────────────────────────────────
def parse_model(data: bytes, save_asset):
    try:
        m = json.loads(data.decode("utf-8"))
    except Exception:
        raise TemplateError("Ce modèle Photo Studio est illisible.")
    if m.get("kind") != "photostudio-model":
        raise TemplateError("Ce fichier n'est pas un modèle Photo Studio.")
    names = {}
    for old, b64 in (m.get("assets") or {}).items():
        names[old] = save_asset(base64.b64decode(b64), posixpath.splitext(old)[1].lower() or ".png")

    def fix(o):
        if isinstance(o, dict):
            return {k: (names.get(v, v) if k in ("src", "sample") and isinstance(v, str) else fix(v)) for k, v in o.items()}
        if isinstance(o, list):
            return [fix(v) for v in o]
        return o
    pages = fix(m.get("pages") or [])
    for p in pages:
        p["id"] = uid()
    return {"pages": pages, "aspect": m.get("aspect"), "source": "Photo Studio", "theme": m.get("theme"), "fonts": fix(m.get("fonts") or []),
            "style": fix(m.get("style") or {}), "bg": fix(m.get("bg") or {}), "format": m.get("format")}
