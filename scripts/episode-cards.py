"""Draw the logo intro and title card for scripts/post-episode.mjs: python3 episode-cards.py <outdir> <spec json> <coin.png>"""
import json, os, sys
from PIL import Image, ImageDraw, ImageFont, ImageFilter

out, spec, coin_path = sys.argv[1], json.loads(sys.argv[2]), sys.argv[3]
W, H = 1920, 1080
LIME, WHITE, MU, DIM = (196, 242, 51), (236, 236, 238), (150, 150, 158), (110, 110, 118)

def find(*names):
    dirs = ["/usr/share/fonts", "/usr/local/share/fonts", os.path.expanduser("~/.fonts"), "/Library/Fonts", "/System/Library/Fonts", os.path.expanduser("~/Library/Fonts"), "C:/Windows/Fonts"]
    found = {}
    for d in dirs:
        for r, _, fs in os.walk(d):
            for n in names:
                if n in fs and n not in found: found[n] = os.path.join(r, n)
    return next((found[n] for n in names if n in found), None)

CJK = find("NotoSansCJK-Black.ttc", "NotoSansCJKjp-Black.otf", "NotoSansJP-Black.otf", "NotoSansJP-Bold.otf", "ヒラギノ角ゴシック W8.ttc", "YuGothB.ttc", "msgothic.ttc")
BOLD = find("InterDisplay-Bold.otf", "Inter-Bold.otf", "Inter-Bold.ttf", "Arial Bold.ttf", "arialbd.ttf", "DejaVuSans-Bold.ttf") or CJK
MED = find("InterDisplay-Medium.otf", "Inter-Medium.otf", "Inter-Medium.ttf", "Arial.ttf", "arial.ttf", "DejaVuSans.ttf") or BOLD
if not CJK: sys.exit("Need a Japanese font (Noto Sans CJK / Noto Sans JP) for the title card.")

def F(p, s): return ImageFont.truetype(p, s)
def ctext(d, y, t, f, fill, sp=0):
    w = d.textlength(t, font=f) + sp * (len(t) - 1)
    x = (W - w) / 2
    for ch in (t if sp else [t]):
        d.text((x, y), ch, font=f, fill=fill)
        x += d.textlength(ch, font=f) + sp

# Logo intro: the 夢 coin with a soft lime glow over the wordmark.
im = Image.new("RGB", (W, H))
glow = Image.new("RGB", (W, H)); ImageDraw.Draw(glow).ellipse((W / 2 - 200, 220, W / 2 + 200, 620), fill=(60, 80, 10))
im = glow.filter(ImageFilter.GaussianBlur(120)); d = ImageDraw.Draw(im)
coin = Image.open(coin_path).convert("RGB"); s = coin.size[0]
m = Image.new("L", coin.size); ImageDraw.Draw(m).ellipse((s * .113, s * .113, s * .887, s * .887), fill=255)
box = (int(s * .113), int(s * .113), int(s * .887), int(s * .887))
im.paste(coin.crop(box).resize((230, 230), Image.LANCZOS), (int(W / 2 - 115), 300), m.crop(box).resize((230, 230), Image.LANCZOS))
ctext(d, 580, "YUMORI", F(BOLD, 96), WHITE, 18)
ctext(d, 700, "ユ モ リ   ス タ ジ オ", F(CJK, 34), LIME)
ctext(d, 770, "STUDIOS", F(MED, 26), MU, 14)
im.save(os.path.join(out, "logo.png"))

# Title card: season line, Japanese title, English title, who it's between.
im = Image.new("RGB", (W, H)); d = ImageDraw.Draw(im)
ctext(d, 300, (spec.get("kicker") or "New episode").upper().replace(" · ", "  ·  "), F(BOLD, 34), LIME, 10)
d.rectangle((W / 2 - 60, 365, W / 2 + 60, 369), fill=LIME)
jp, en = spec["title"].get("jp", ""), spec["title"].get("en", "")
size = 112
while size > 60 and d.textlength(jp, font=F(CJK, size)) > W - 240: size -= 6
ctext(d, 410, jp, F(CJK, size), WHITE)
ctext(d, 585, en.upper(), F(BOLD, 54), WHITE, 8)
if spec.get("versus"): ctext(d, 720, spec["versus"].upper().replace(" VS ", "   vs   "), F(MED, 30), MU, 6)
ctext(d, 775, (f"${spec['ticker']}  ·  " if spec.get("ticker") else "") + "夢森", F(CJK, 26), DIM)
im.save(os.path.join(out, "title.png"))
