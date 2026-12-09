"""Generate the Android launcher layers, splash mark and in-app wordmark."""
import json
from pathlib import Path

from PIL import Image, ImageChops, ImageDraw, ImageFilter, ImageFont

ASSETS = Path("assets")
SIZE = (1024, 1024)
BALL = (278, 278, 746, 746)
FONT = "/usr/share/fonts/truetype/dejavu/DejaVuSansCondensed-BoldOblique.ttf"
SILVER = [
    (0, "#666078"), (0.18, "#FFFFFF"), (0.42, "#B9B6C9"),
    (0.49, "#F4F3F9"), (0.58, "#777187"), (0.78, "#DDD9E8"), (1, "#9189A4"),
]
PURPLE = [(0, "#B291F9"), (0.25, "#784DC4"), (0.68, "#422379"), (1, "#23113F")]
LIME = [(0, "#F0FFBB"), (0.45, "#C6F85A"), (1, "#89B934")]


def gradient(size, stops):
    width, height = size
    stops = [(position, tuple(bytes.fromhex(color[1:]))) for position, color in stops]
    result = Image.new("RGB", size)
    draw = ImageDraw.Draw(result)
    for y in range(height):
        position = y / max(1, height - 1)
        for (start, first), (end, last) in zip(stops, stops[1:]):
            if start <= position <= end:
                fraction = (position - start) / (end - start)
                color = tuple(round(a + (b - a) * fraction) for a, b in zip(first, last))
                draw.line((0, y, width, y), fill=color)
                break
    return result.convert("RGBA")


def paint(base, mask, stops, bounds):
    left, top, right, bottom = bounds
    layer = gradient((right - left, bottom - top), stops)
    layer.putalpha(mask.crop(bounds))
    base.alpha_composite(layer, (left, top))


def curve(start, control_1, control_2, end):
    points = []
    for step in range(41):
        t = step / 40
        u = 1 - t
        points.append(tuple(round(u**3 * a + 3 * u**2 * t * b + 3 * u * t**2 * c + t**3 * d)
                            for a, b, c, d in zip(start, control_1, control_2, end)))
    return points


def ball_mark():
    mark = Image.new("RGBA", SIZE)
    outer = Image.new("L", SIZE)
    ImageDraw.Draw(outer).ellipse(BALL, fill=255)
    paint(mark, outer, SILVER, (278, 278, 747, 747))

    inner = Image.new("L", SIZE)
    ImageDraw.Draw(inner).ellipse((292, 292, 732, 732), fill=255)
    paint(mark, inner, PURPLE, (292, 292, 733, 733))

    # The seams end against the bowl and diagonal leg of the R.
    seam = curve((647, 320), (651, 375), (663, 443), (731, 478))
    seam += curve((731, 478), (736, 501), (734, 527), (732, 550))
    seam += curve((732, 550), (660, 532), (624, 451), (613, 331))
    panel = Image.new("L", SIZE)
    ImageDraw.Draw(panel).polygon(seam, fill=255)
    paint(mark, ImageChops.multiply(inner, panel), LIME, (292, 292, 733, 733))

    seams = Image.new("L", SIZE)
    draw = ImageDraw.Draw(seams)
    draw.line(curve((292, 538), (332, 483), (381, 477), (421, 487)), fill=240, width=13, joint="curve")
    draw.line(curve((347, 668), (424, 601), (517, 612), (589, 710)), fill=240, width=13, joint="curve")
    draw.line(curve((464, 293), (463, 326), (475, 355), (496, 380)), fill=240, width=13, joint="curve")
    shade = Image.new("RGBA", SIZE, "#221136")
    shade.putalpha(ImageChops.multiply(inner, seams))
    mark.alpha_composite(shade)

    letter = Image.new("L", SIZE)
    draw = ImageDraw.Draw(letter)
    edge = [(366, 630), (419, 372), (560, 372)]
    edge += curve((560, 372), (687, 372), (657, 520), (567, 535))
    edge += [(624, 676), (536, 676), (488, 550), (459, 550), (443, 630)]
    draw.polygon(edge, fill=255)
    counter = [(484, 433), (542, 433)]
    counter += curve((542, 433), (585, 433), (573, 491), (527, 491))
    counter += [(472, 491)]
    draw.polygon(counter, fill=0)
    shadow = Image.new("RGBA", SIZE, "#170B25")
    shadow.putalpha(letter.filter(ImageFilter.MaxFilter(15)).filter(ImageFilter.GaussianBlur(3)))
    mark.alpha_composite(shadow)
    paint(mark, letter, SILVER, (365, 372, 662, 677))
    return mark


def wordmark(mark):
    result = Image.new("RGBA", (1000, 216))
    ball = mark.crop((275, 275, 750, 750)).resize((202, 202), Image.Resampling.LANCZOS)
    result.alpha_composite(ball, (4, 7))
    for title, top, size, stops in (("RESENHA", 0, 107, SILVER), ("VÔLEI", 104, 104, LIME)):
        mask = Image.new("L", result.size)
        ImageDraw.Draw(mask).text((230, top + 55), title, fill=255, anchor="lm",
                                  font=ImageFont.truetype(FONT, size))
        paint(result, mask, stops, (230, top, 1000, top + 108))
    return result.crop(result.getbbox())


def main():
    app = json.loads(Path("app.json").read_text())["expo"]
    background = app["android"]["adaptiveIcon"]["backgroundColor"]
    mark = ball_mark()
    mark.save(ASSETS / "resenha-adaptive.png")
    launcher = Image.new("RGBA", SIZE, background)
    legacy_mark = mark.crop((272, 272, 752, 752)).resize((726, 726), Image.Resampling.LANCZOS)
    launcher.alpha_composite(legacy_mark, (149, 149))
    launcher.convert("RGB").save(ASSETS / "resenha-icon.png")
    mark.crop((196, 196, 828, 828)).save(ASSETS / "resenha-splash.png")
    wordmark(mark).save(ASSETS / "resenha-wordmark.png")


if __name__ == "__main__":
    main()
