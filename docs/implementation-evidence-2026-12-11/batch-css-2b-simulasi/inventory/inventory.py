#!/usr/bin/env python3
"""Inventaris silang kelas TSX vs selector CSS (sekali pakai, bukti batch-css-1).

Metode:
- CSS: buang komentar (baris dijaga), ekstrak kelas dari selector per berkas.
- className TSX: string literal, bagian statis template literal, cabang ternary/&&.
  Argumen fungsi bukan kelas, kecuali joiner cx/clsx (tidak ada di repo).
- Hidup-dinamis: token yang muncul sebagai string literal di file .ts/.tsx mana pun
  (app/, components/, lib/) dianggap hidup. Ini menangkap statusBadgeClass
  (lib/badge-class.ts), heatClass (phase7-report-workspace.tsx), nilai schedule color.
  Nilai dari data/variabel (${category.id}, ${item.color}) dipetakan manual di
  DYNAMIC_SOURCES di bawah dengan sitasi sumber nilai.
- Kandidat mati = kelas CSS yang tidak ada di himpunan hidup. Setiap kandidat
  diverifikasi manual dengan grep -rnw sebelum masuk daftar hapus.
"""
import json
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parents[4]
CSS_FILES = ["tokens.css", "base.css", "primitives.css", "shell.css", "views.css", "responsive.css"]
CLASS_RE = re.compile(r"\.(-?[A-Za-z_][A-Za-z0-9_-]*)")

# Nilai dinamis dari data: nama kelas <- sumber nilai (dibaca dari kode)
DYNAMIC_SOURCES = {
    "development": "lib/scoring.ts category id", "adequate": "lib/scoring.ts category id",
    "good": "lib/scoring.ts category id", "excellent": "lib/scoring.ts category id",
    "done": "components/simulated-panels.tsx schedule color", "live": "components/simulated-panels.tsx schedule color",
    "next": "components/simulated-panels.tsx schedule color",
}


def strip_comments(text: str) -> str:
    return re.sub(r"/\*.*?\*/", lambda m: "\n" * m.group(0).count("\n"), text, flags=re.S)


def css_classes(path: Path):
    out = {}
    lines = strip_comments(path.read_text()).splitlines()
    buf, start = [], None
    for i, line in enumerate(lines, 1):
        if "{" in line:
            head = line.split("{")[0]
            sel_lines = buf + [head]
            sel = "\n".join(sel_lines)
            first = start if start is not None else i
            for cls in CLASS_RE.findall(sel):
                out.setdefault(cls, []).append(first)
            buf, start = [], None
        elif "}" in line:
            buf, start = [], None
        else:
            if not buf and line.strip():
                start = i
            buf.append(line)
    return out


def scan_braced_expr(text: str, start: int) -> str:
    """Ambil isi {...} mulai sesudah '{', abaikan kurung di dalam '...' dan \"...\"."""
    depth, j, out = 1, start, []
    quote = None
    while j < len(text) and depth:
        ch = text[j]
        if quote:
            out.append(ch)
            if ch == "\\" and j + 1 < len(text):
                j += 1
                out.append(text[j])
            elif ch == quote:
                quote = None
        elif ch in "\"'":
            quote = ch
            out.append(ch)
        elif ch == "{":
            depth += 1
            out.append(ch)
        elif ch == "}":
            depth -= 1
            if depth:
                out.append(ch)
        else:
            out.append(ch)
        j += 1
    return "".join(out)


def tsx_class_tokens(path: Path):
    text = path.read_text()
    tokens = []
    for m in re.finditer(r"className\s*=\s*(\{)?", text):
        if m.group(1):
            expr = scan_braced_expr(text, m.end())
        else:
            j = m.end()
            while j < len(text) and text[j] not in "\"'":
                j += 1
            q = text[j]
            k = text.find(q, j + 1)
            expr, j = text[j : k + 1], k + 1
        # Operand perbandingan (=== "pass") bukan kelas
        expr = re.sub(r"(?:===|!==|==|!=)\s*(\"[^\"]*\"|'[^']*')", " ", expr)
        expr = re.sub(r"(\"[^\"]*\"|'[^']*')\s*(?:===|!==|==|!=)", " ", expr)
        # Argumen fungsi bukan kelas, kecuali joiner cx/clsx
        expr = re.sub(
            r"([A-Za-z_][\w]*)\(([^()]*)\)",
            lambda mm: mm.group(0) if mm.group(1) in ("cx", "clsx") else " ",
            expr,
        )
        toks = []
        for s in re.findall(r'"([^"]*)"|\'([^\']*)\'|`([^`]*)`', expr):
            val = next((g for g in s if g), "")
            val = re.sub(r"\$\{[^}]*\}", " ", val)
            toks += [t for t in val.split() if re.fullmatch(r"-?[A-Za-z_][A-Za-z0-9_-]*", t)]
        tokens += toks
    return tokens


def string_literal_tokens(path: Path):
    toks = set()
    for s in re.findall(r'"([^"\n]*)"|\'([^\'\n]*)\'|`([^`\n]*)`', path.read_text()):
        val = next((g for g in s if g), "")
        for t in re.split(r"[^A-Za-z0-9_-]+", val):
            if re.fullmatch(r"-?[A-Za-z_][A-Za-z0-9_-]*", t or ""):
                toks.add(t)
    return toks


def main():
    defined = {}
    for name in CSS_FILES:
        p = ROOT / "app/styles" / name
        defined[name] = css_classes(p)

    class_tokens, literal_tokens = [], set()
    tsx_files = sorted((ROOT / "app").rglob("*.tsx")) + sorted((ROOT / "components").rglob("*.tsx"))
    for f in tsx_files:
        class_tokens += tsx_class_tokens(f)
    for base in ("app", "components", "lib"):
        for f in sorted((ROOT / base).rglob("*.ts")) + sorted((ROOT / base).rglob("*.tsx")):
            literal_tokens |= string_literal_tokens(f)

    alive = set(class_tokens) | literal_tokens | set(DYNAMIC_SOURCES)
    all_defined = sorted({c for per in defined.values() for c in per})
    dead = [c for c in all_defined if c not in alive]
    undefined = sorted({t for t in class_tokens if t not in all_defined})

    report = {
        "css_files": {k: {"classes_defined": len(v)} for k, v in defined.items()},
        "total_defined_unique": len(all_defined),
        "class_tokens_total": len(class_tokens),
        "class_tokens_unique": len(set(class_tokens)),
        "dead_candidates": {c: {fn: ln for fn, per in defined.items() if c in per for ln in [per[c]]} for c in dead},
        "dead_dynamic_alive_note": DYNAMIC_SOURCES,
        "undefined_in_tsx": undefined,
    }
    print(json.dumps(report, indent=1, ensure_ascii=False))
    (ROOT / "docs/implementation-evidence-2026-12-11/batch-css-2b-simulasi/inventory/inventory-result.json").write_text(
        json.dumps(report, indent=1, ensure_ascii=False)
    )


if __name__ == "__main__":
    main()
