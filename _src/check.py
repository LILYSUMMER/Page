"""Validate the generated site without a browser, network, or package installs."""
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import unquote, urljoin, urlsplit
from xml.etree import ElementTree
import json
import re


class Page(HTMLParser):
    def __init__(self, file):
        super().__init__()
        self.file = file
        self.tags = {}
        self.ids = set()
        self.feed(file.read_text(encoding="utf-8"))
        self.close()

    def handle_starttag(self, tag, attrs):
        attrs = dict(attrs)
        self.tags.setdefault(tag, []).append(attrs)
        if "id" in attrs:
            assert attrs["id"] not in self.ids, (self.file, attrs["id"])
            self.ids.add(attrs["id"])

    def urls(self):
        for tags in self.tags.values():
            for attrs in tags:
                if "src" in attrs or "href" in attrs:
                    yield attrs.get("src", attrs.get("href"))


root = Path.cwd()
site = {}
origin = "https://lilysummer.github.io/Page/"
namespaces = {"s": "http://www.sitemaps.org/schemas/sitemap/0.9",
              "i": "http://www.google.com/schemas/sitemap-image/1.1"}
for entry in ElementTree.parse("sitemap.xml").iterfind("s:url", namespaces):
    url = entry.findtext("s:loc", namespaces=namespaces)
    assert url.startswith(origin) and not url.endswith("index.html"), url
    path = url.removeprefix(origin)
    if not path or path.endswith("/"):
        path += "index.html"
    file = root / path
    assert file not in site, f"Duplicate sitemap record: {path}"
    page = site[file] = Page(file)
    links = page.tags["link"]
    assert [a["href"] for a in links if a["rel"] == "canonical"] == [url], file
    alternatives = {a["hreflang"]: a["href"] for a in links if a["rel"] == "alternate"}
    slug = path.removeprefix("ko/").removesuffix("index.html")
    assert alternatives == {"en": origin + slug, "ko": origin + "ko/" + slug, "x-default": origin + slug}, file
    photos = [el.text for el in entry.iterfind("i:image/i:loc", namespaces)]
    assert len(photos) == len(set(photos)), file
    assert set(photos) == {urljoin(url, img["src"]) for img in page.tags.get("img", [])}, file
    text = file.read_text(encoding="utf-8")
    graph = json.loads(re.search(r'<script type="application/ld\+json">(.*?)</script>', text).group(1))["@graph"]
    nodes = {node["@id"]: node for node in graph}
    assert nodes[origin + "#artist"]["name"] == "Sooryun Yoon", file
    assert nodes[url + "#page"]["url"] == url, file
    if file.name.startswith("work") and file.name != "works.html":
        work = nodes[nodes[url + "#page"]["mainEntity"]["@id"]]
        assert work["creator"]["@id"] == origin + "#artist", file
        assert work.get("image", []) == photos, file
        assert all(img["alt"] for img in page.tags.get("img", [])), file

assert site and all((root / "ko" / f.name in site and root / f.name in site) for f in site), "Missing translations"

for file, page in site.items():
    lang = "ko" if file.parent.name == "ko" else "en"
    assert page.tags["html"] == [{"lang": lang}], file
    for tag in ("title", "h1", "main", "body"):
        assert len(page.tags[tag]) == 1, (file, tag)
    assert any(t.get("name") == "description" and t.get("content") for t in page.tags["meta"]), file
    assert {a.get("hreflang") for a in page.tags["a"]} >= {"en", "ko"}, file
    assert "mailto:sooryunca@gmail.com" in page.urls(), file
    if file.name == "contact.html":
        assert ">sooryunca@gmail.com " in file.read_text(encoding="utf-8"), file
    for img in page.tags.get("img", []):
        assert {"alt", "width", "height"} <= img.keys(), (file, img)
    for url in page.urls():
        assert "unreflected" not in url, (file, url)
        parts = urlsplit(url)
        if parts.scheme:
            assert parts.scheme in ("https", "mailto"), (file, url)
            if parts.scheme == "mailto":
                assert parts.path == "sooryunca@gmail.com", file
            continue
        target = (file.parent / unquote(parts.path)).resolve() if parts.path else file
        if target.is_dir():
            target /= "index.html"
        assert target.is_file() and target.is_relative_to(root), (file, url)
        if target.suffix == ".html":
            assert target in site, (file, url)
        if parts.fragment:
            assert parts.fragment in site[target].ids, (file, url)
    if file.name == "index.html":
        links = [a["href"] for a in page.tags["a"]]
        start = links.index("#sculpture")
        story = ["#sculpture", "#xr", "#film", "work6.html", "work_mirror.html", "work_woongdee.html"]
        assert links[start:start + len(story)] == story, file
        assert all(b.get("aria-label") for b in page.tags["button"]), file
    if file.name == "work_gitxsan.html":
        assert len(page.tags["img"]) == 1 and "gitxsan-thumb" in page.tags["img"][0]["src"]
        assert "iframe" not in page.tags
    if file.name in ("works.html", "contact.html", "work_epispace.html", "work_reflections.html"):
        company = "https://epispace.kr/" + ("en/" if lang == "en" else "")
        home = "https://epispace.kr/" + ("ko/" if lang == "ko" else "")
        assert {home, company + "campaigns.html", company + "virtual-ooh-ar.html"} <= set(page.urls())
    if file.name == "CV.html":
        for label in ("2024.11", "2024.07", "2024.02", "Vancouver Salon" if lang == "en" else "밴쿠버 살롱"):
            assert label in file.read_text(encoding="utf-8"), (file, label)

for src, _, _ in json.loads(Path("_src/images.json").read_text()).values():
    assert Path(src).is_file(), src
for font in re.findall(r'url\("([^"]+)"\)', Path("assets/site.css").read_text()):
    assert (root / "assets" / font).is_file(), font
print(f"Checked {len(site)} public pages, translations, internal links, fragments, media and fonts.")
