"""Check required static project pages and local links without a network."""
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import unquote, urlsplit

ROOT = Path(__file__).resolve().parent / 'site'


class Document(HTMLParser):
    def __init__(self, path):
        super().__init__()
        self.ids = set()
        self.links = []
        self.tags = set()
        self.feed(path.read_text(encoding='utf-8'))

    def handle_starttag(self, tag, attrs):
        self.tags.add(tag)
        for k, v in attrs:
            if k == 'id' and v:
                assert v not in self.ids, f'duplicate id {v}'
                self.ids.add(v)
            if k in ('href', 'src') and v:
                self.links.append(v)


def check(page_path):
    doc = Document(page_path)
    assert {'main', 'h1', 'title'} <= doc.tags, page_path
    for url in doc.links:
        link = urlsplit(url)
        if link.netloc or link.scheme:
            continue
        resolved = (page_path.parent / unquote(link.path)).resolve() if link.path else page_path
        if resolved.is_dir():
            resolved /= 'index.html'
        assert resolved.is_relative_to(ROOT) and resolved.is_file(), (page_path.name, url)
        if link.fragment and resolved.suffix == '.html':
            assert unquote(link.fragment) in Document(resolved).ids, (page_path.name, url)


for page in ('support', 'community', 'privacy', 'licenses', 'terms'):
    check(ROOT / page / 'index.html')
assert (ROOT / 'LICENSE').read_bytes() == (ROOT.parent.parent / 'LICENSE').read_bytes()
print('Required project pages and their local links are valid.')
