"""Create the local archive from the Koch-Wiki XML export (see README)."""

import re, json, collections, html, random, sys, gzip
import xml.etree.ElementTree as ET
from pathlib import Path


def pages(path):
    for _, page in ET.iterparse(path):
        if not page.tag.endswith("}page"):
            continue
        if page.findtext("{*}ns") == "0":
            revision = page.findall("{*}revision")[-1]
            text = revision.findtext("{*}text") or ""
            yield page.findtext("{*}title"), (revision.findtext("{*}id"), text)
        page.clear()


Path("public/data").mkdir(parents=True, exist_ok=True)


def clean(s):
    s = html.unescape(s)
    s = re.sub(
        r"<!--.*?-->|<gallery.*?</gallery>|<ref\b.*?</ref>|\[\[(?:Kategorie|Datei|Bild|File):.*?\]\](?:.*?\]\])?",
        "",
        s,
        flags=re.S | re.I,
    )
    s = re.sub(
        r"\[\[([^\[\]]+)\]\]",
        lambda m: m[1].split("|")[-1].split(":")[-1].split("#")[0],
        s,
    )
    s = re.sub(r"\[https?://\S+?\s+([^\]]+)\]", r"\1", s)
    s = re.sub(
        r"\{\{[Bb]\|([0-9l]+)\|(\d+)\|?\}\}",
        lambda m: " " + m[1].replace("l", "1") + "/" + m[2],
        s,
    )
    s = re.sub(r"\{\{G(?:rad)?\s*\|([^}]+)}}", r"\1 °C", s)
    s = re.sub(r"<br\s*/?>", " · ", s, flags=re.I)
    s = re.sub(r"<[^>]+>|\'{2,}|\{\{[Aa]lkohol.*?}}", "", s)
    s = (
        s.replace("{{OberUnterhitze}}", "Ober-/Unterhitze")
        .replace("{{M}}", "Minuten")
        .replace("{{Umbruch}}", " ")
        .replace("{{Gemüsereste}}", "")
    )
    return re.sub(
        r"[ \t\xa0\u202f]+", " ", s.replace("{{", "").replace("}}", "")
    ).strip()


def field(w, key):
    m = re.search(r"\|\s*" + key + r"\s*=\s*([^\n]+)", w, re.I)
    return clean(m[1].strip("|")) if m else ""


def section(w, name):
    m = re.search(
        r"^==\s*" + name + r"\s*==\s*$(.+?)(?=^==[^=]|\Z)", w, re.S | re.M | re.I
    )
    if not m:
        return []
    s = clean(m[1])
    lines = []
    for item in s.splitlines():
        item = item.strip(" *#:;")
        if not item or item.startswith(("http", "|", "__", "Kategorie:")):
            continue
        if item.startswith("==="):
            item = "@" + item.strip(" =")
        if len(item) > 1:
            lines.append(item)
    return lines


def duration(s):
    s = s.lower().replace(",", ".")
    times = re.findall(r"(\d+(?:\.\d+)?)\s*(min|std|stund|tag|woch|h\b)", s)
    if not times or re.search("nacht|monate|[0-9]/[0-9]", s):
        return 0
    return round(
        sum(
            float(x)
            * (
                1
                if u == "min"
                else 1440 if u == "tag" else 10080 if u == "woch" else 60
            )
            for x, u in times
        )
    )


def cats(t, c, drink, ingredients):
    if drink:
        return ["Getränke"]
    text = t + " " + c
    pats = {
        "Frühstück": "Frühstück|Müsli|Pancake|Rührei|Omelett|Porridge|Granola|Konfitür|Marmelade|Brotaufstrich",
        "Pasta": "Spaghetti|Nudeln|Pasta|Tagliatelle|Lasagne|Tortellini|Penne |Rigatoni|Ravioli|Gnocchi|Fusilli|Maccheroni",
        "Salate": "salat",
        "Suppen": "suppe|eintopf|bouillon|brühe|gazpacho",
        "Fleisch": r"fleisch|rind(?:er|fleisch|\b)|steak|schwein|lamm|huhn|hühner|hähnchen|(?<!ge)braten|pute[n ]|kaninchen|kalb|gulasch|schnitzel|geflügel|entenbrust",
        "Fisch": "fisch|lachs|dorsch|forelle|hecht|hering|kabeljau|scholle|zander|dorade|thunfisch|makrele|garnelen|meeresfrüchte|sardinen",
        "Desserts": "Dessert|Nachspeise|Süßspeise|Tiramisu|Pudding|Sorbet|Speiseeis|Mousse",
        "Backen": r"backwaren|gebäck|kuchen|torte|plätzchen|muffin|brot\b|brötchen|backen",
        "Pizza": "pizza|pizzen|flammkuchen",
        "Vegetarisch": "vegetarisch|vegane",
        "Vegan": "vegane",
        "Curry": "curry",
        "Grillen": "grill",
        "Beilagen": "beilage|dips|saucen",
    }
    tags = [k for k, p in pats.items() if re.search(p, text, re.I)]
    # Category labels in the original wiki can conflict with the ingredient list.
    ingredients_text = " ".join(ingredients).lower()
    animal = re.search(
        r"fleisch|speck|schinken|lachs|fisch|wurst|gelatine|huhn|hühner|hähnchen|geflügel|rinder|schwein|kalbs|sardell|anchovi|garnele|krabbe|muscheln|schmalz|schwarte|salami|thunfisch|austern|forelle|bacon|brathendl|ente[n ]brust|entenfett",
        ingredients_text,
    )
    dairy = re.search(
        r"\b(ei|eier|honig|sahne|milch|butter|quark|joghurt|käse|rahm|obers|molke|eigelb|eiweiß|schmand|feta|parmesan|mozzarella)\b",
        ingredients_text,
    )
    if dairy and "Vegan" in tags:
        tags.remove("Vegan")
    if ("Fisch" in tags or "Fleisch" in tags or animal) and "Vegetarisch" in tags:
        tags = [k for k in tags if k not in ("Vegetarisch", "Vegan")]
    return tags


result = []
for title, (id, w) in pages(sys.argv[1]):
    if (
        not id
        or not re.search(r"\{\{(Rezept|Getränk)\s*\|", w)
        or re.search(r"\{\{(?:unvollständig|Löschen|überarbeiten)|Giftpilz", w, re.I)
    ):
        continue
    w = re.sub(r"<!--.*?-->", "", w, flags=re.S)
    ing = section(w, "Zutaten")
    steps = section(w, "Vorbereitung") + section(w, "Zubereitung")
    if (
        sum(not x.startswith("@") for x in ing) < 2
        or len(" ".join(s for s in steps if not s.startswith("@"))) < 50
    ):
        continue
    if re.search(
        r"\[\[|\]\]|[{}|<>]|http:|https:|Zutat:|\.jpg", str(steps + ing), re.I
    ):
        continue
    c = [s.strip().replace("_", " ") for s in re.findall(r"\[\[Kategorie:([^\]|]+)", w)]
    kitchen = [
        x.replace(" und Pakistanische", " und pakistanische")
        for x in c
        if x.endswith("Küche")
        and " aus " not in x
        and not re.search(
            "Festliche|Halloween|Diät|Moderne|Schnelle|Historische|Kalte|DDR|Frühlings|Camping",
            x,
        )
    ]
    kitchen = list(dict.fromkeys(x[0].upper() + x[1:] for x in kitchen))
    preview = " · ".join(x.split("(")[0].strip() for x in ing if not x.startswith("@"))
    preview = preview[:95].rsplit(" ", 1)[0] if len(preview) > 95 else preview
    tags = cats(title, " ".join(c), "{{Getränk" in w, ing)
    time = field(w, "Zeit")
    level = field(w, "Schwierigkeit")
    level = (
        "Einfach"
        if level == "leicht"
        else "Mittel" if level in ["leicht bis mittel", "mittel"] else "Schwer"
    )
    amount = field(w, "Menge")
    if re.search(r"[{}|\[\]]", amount + time):
        continue
    warning = re.findall(r"Gesundheitshinweis\|Hinweis=([^}]+)", w)
    keywords = " ".join(
        dict.fromkeys(re.findall(r"[a-zäöüß]{3,}", " ".join(ing).lower()))
    )
    result.append(
        (
            [int(id), title, duration(time), level, tags, kitchen, keywords, preview],
            [ing, steps, amount, time, clean(" ".join(warning)).strip("|")],
        )
    )
random.Random(300).shuffle(result)
result.sort(key=lambda i: (("Getränke" in i[0][4]), not i[0][5], not i[0][2]))


def save(name, data):
    with open("public/data/" + name + ".json", "w") as f:
        json.dump(data, f, ensure_ascii=False, separators=(",", ":"))


# Modern browsers decode the compressed search index locally.
# Keep JSON available for clients without DecompressionStream.
save("index", [i for i, d in result])
index = Path("public/data/index.json")
index.with_suffix(".bin").write_bytes(gzip.compress(index.read_bytes(), mtime=0))
for n in range(0, len(result), 80):
    save(str(n // 80), {i[0]: d for i, d in result[n : n + 80]})
print(
    len(result),
    len({x[0][0] for x in result}),
    collections.Counter(k for i, d in result for k in i[4]),
    collections.Counter(k for i, d in result for k in i[5]).most_common(30),
)
