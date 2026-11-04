
# R1 refocus: these tests exercise routes that register only when the module
# is in LABS_MODULES (knowledge). Off = skipped, never silently green.
from labs_marks import need

pytestmark = need('knowledge')
from app.services.ingestion import extract_text_from_bytes, chunk_text


def test_html_extraction_drops_script_and_style():
    html = (
        b"<html><head><style>.hide{display:none}</style>"
        b"<script>var x='SECRET_JS';</script></head>"
        b"<body><h1>Title</h1><p>Body text here.</p></body></html>"
    )
    pages = extract_text_from_bytes("html", html)
    text = pages[0]["text"]
    assert "Title" in text
    assert "Body text here." in text
    assert "SECRET_JS" not in text
    assert "display:none" not in text
    assert "<" not in text  # tags fully unwrapped


def test_html_extraction_unescapes_entities():
    html = b"<p>Buy &amp; rent &#8212; safely</p>"
    text = extract_text_from_bytes("html", html)[0]["text"]
    assert "Buy & rent" in text
    assert "\u2014" in text  # em dash decoded


def test_htm_extension_same_as_html():
    text = extract_text_from_bytes("htm", b"<div>hello</div>")[0]["text"]
    assert text == "hello"


def test_csv_extraction_header_value_pairs():
    csv_bytes = b"name,role\nAmit,agent\nPriya,owner\n"
    text = extract_text_from_bytes("csv", csv_bytes)[0]["text"]
    assert "name: Amit" in text
    assert "role: agent" in text
    # header line is preserved for context
    assert text.splitlines()[0] == "name | role"


def test_csv_extraction_skips_blank_rows():
    csv_bytes = b"a,b\n1,2\n,\n3,4\n"
    text = extract_text_from_bytes("csv", csv_bytes)[0]["text"]
    assert "a: 1" in text
    assert "a: 3" in text
    assert text.count("a:") == 2  # blank row produced no pair line


def test_csv_empty_content_yields_no_text():
    pages = extract_text_from_bytes("csv", b"")
    assert pages[0]["text"] == ""


def test_txt_and_md_are_verbatim():
    assert extract_text_from_bytes("txt", b"raw line")[0]["text"] == "raw line"
    assert extract_text_from_bytes("md", b"# head")[0]["text"] == "# head"


def test_code_like_types_decode():
    assert extract_text_from_bytes("py", b"print('hi')")[0]["text"] == "print('hi')"
    assert extract_text_from_bytes("json", b'{"k": 1}')[0]["text"] == '{"k": 1}'


def test_chunks_preserve_page_and_index():
    pages = [{"text": "one two three four five six", "page": 2}]
    chunks = chunk_text(pages, chunk_size=3, chunk_overlap=1)
    assert all(c["page"] == 2 for c in chunks)
    assert [c["chunk_index"] for c in chunks] == list(range(len(chunks)))
    assert chunks[0]["content"] == "one two three"
