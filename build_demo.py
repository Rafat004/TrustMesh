"""Bundle the public walkthrough as one offline HTML file, using only Python."""

from base64 import b64encode
from pathlib import Path

ROOT = Path(__file__).resolve().parent
WEB = ROOT / "TrustMesh" / "web"


def read(name):
    return (WEB / name).read_text(encoding="utf-8")


def data(name, mime):
    return f"data:{mime};base64," + b64encode((WEB / name).read_bytes()).decode("ascii")


def bundle():
    html = read("demo.html").replace('<base href="/static/" />', "")
    html = html.replace('href="/"', 'href="https://trustmesh-rafat004.onrender.com/"')
    html = html.replace('"mesh.svg"', '"' + data("mesh.svg", "image/svg+xml") + '"')
    css = read("demo.css").replace("nunito.woff2", data("nunito.woff2", "font/woff2"))
    html = html.replace(
        '<link rel="stylesheet" href="demo.css" />', "<style>" + css + "</style>"
    )
    shared = read("network.js").split("function avatar(")[0]
    animation = read("demo.js").replace(
        '"sky.svg"', '"' + data("sky.svg", "image/svg+xml") + '"'
    )
    for name in ("network.js", "demo.js"):
        html = html.replace(f'<script defer src="{name}"></script>', "")
    script = "<script>\n" + shared + "\n" + animation + "\n</script>"
    html = html.replace("</body>", script + "\n</body>")
    return html + "\n<!-- Nunito license\n" + read("Nunito-LICENSE.txt") + "\n-->"


if __name__ == "__main__":
    dest = ROOT / "output" / "TrustMesh-Demo.html"
    dest.parent.mkdir(exist_ok=True)
    dest.write_text(bundle(), encoding="utf-8")
    print(dest)
