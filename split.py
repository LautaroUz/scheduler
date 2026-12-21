import re, pathlib
root = pathlib.Path(".")
src = (root / "index.html").read_text(encoding="utf-8")
css_m = re.search(r"<style>\n?(.*?)</style>", src, re.S)
js_m = re.search(r"<script>\n?(.*?)</script>", src, re.S)
css, js = css_m.group(1), js_m.group(1)

parts = [("core", None), ("sync", "/* ---- merge"), ("stats", "/* ---- classification"),
         ("views", "/* ---- views"), ("dialogs", "/* ---- dialogs"), ("main", "/* ---- events")]
pos = [0] + [js.index(m) for _, m in parts[1:]] + [len(js)]

(root / "css").mkdir(exist_ok=True)
(root / "js").mkdir(exist_ok=True)
(root / "css/styles.css").write_text(css.strip() + "\n", encoding="utf-8")
for i, (name, _) in enumerate(parts):
    (root / f"js/{name}.js").write_text(js[pos[i]:pos[i + 1]].strip() + "\n", encoding="utf-8")

order = ["core", "sync", "stats", "recurrence", "filters", "views", "dialogs", "export", "main"]
tags = "\n".join(f'<script src="js/{n}.js"></script>' for n in order)
src = src.replace(css_m.group(0), '<link rel="stylesheet" href="css/styles.css">')
src = src.replace(js_m.group(0), tags)
(root / "index.html").write_text(src, encoding="utf-8")
print("Done. Check the page, then delete split.py.")