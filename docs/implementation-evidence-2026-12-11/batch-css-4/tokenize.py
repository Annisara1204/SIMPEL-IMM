#!/usr/bin/env python3
"""Tokenisasi nilai-identik Batch CSS-4 (sekali pakai).

Hanya mengganti literal dengan token yang nilainya sama persis, atau token baru
yang didefinisikan dengan nilai literal lama itu. Pengecualian yang sengaja
tidak disentuh: #241a1f14 di views.css (1), border-radius: 2px titik eyebrow
di shell.css (1), dan radius 50% (lingkaran).
"""
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parents[3]
STYLES = ROOT / "app/styles"

RADIUS_MAP = {
    "4": "var(--radius-4)",
    "6": "var(--radius-sm)",
    "7": "var(--radius-7)",
    "8": "var(--radius-md)",
    "9": "var(--radius-9)",
    "10": "var(--radius-lg)",
    "12": "var(--radius-xl)",
    "14": "var(--radius-2xl)",
    "999": "var(--radius-pill)",
}


def sub_count(text, pattern, repl, label, counts):
    new, n = re.subn(pattern, repl, text)
    counts[label] = counts.get(label, 0) + n
    return new


def main():
    counts = {}

    # 1. Token baru di tokens.css
    p = STYLES / "tokens.css"
    t = p.read_text()
    def once(old, new):
        nonlocal t
        assert t.count(old) == 1, old
        t = t.replace(old, new)

    once(
        "  --color-primary-glow: #8b1e3f12;\n",
        "  --color-primary-glow: #8b1e3f12;\n"
        "  --color-on-primary: #fbe9ee;\n"
        "  --color-on-primary-muted: #e8b7c6;\n",
    )
    once(
        "  --radius-sm: 6px;\n  --radius-md: 8px;\n  --radius-lg: 10px;\n",
        "  --radius-4: 4px;\n  --radius-sm: 6px;\n  --radius-7: 7px;\n"
        "  --radius-md: 8px;\n  --radius-9: 9px;\n  --radius-lg: 10px;\n",
    )
    once(
        "  /* Bayangan dan penutup layar */",
        "  /* Ukuran teks kecil */\n  --font-size-9: 9px;\n  --font-size-10: 10px;\n\n"
        "  /* Bayangan dan penutup layar */",
    )
    p.write_text(t)

    # 2. shell.css: hex tint + rgba putih + radius 12px shell
    p = STYLES / "shell.css"
    t = p.read_text()
    t = sub_count(t, r"#ffffff\b", "var(--color-surface)", "shell #ffffff", counts)
    t = sub_count(t, r"#e8b7c6\b", "var(--color-on-primary-muted)", "shell #e8b7c6", counts)
    t = sub_count(t, r"#fbe9ee\b", "var(--color-on-primary)", "shell #fbe9ee", counts)

    def mix_repl(m):
        alpha = float(m.group(1))
        pct = alpha * 100
        pct_s = ("%g" % pct)
        return f"color-mix(in srgb, var(--color-surface) {pct_s}%, transparent)"

    t = sub_count(t, r"rgba\(\s*255,\s*255,\s*255,\s*([0-9.]+)\s*\)", mix_repl, "shell rgba-white", counts)
    p.write_text(t)

    # 3. responsive.css: #ffffff
    p = STYLES / "responsive.css"
    t = p.read_text()
    t = sub_count(t, r"#ffffff\b", "var(--color-surface)", "responsive #ffffff", counts)
    p.write_text(t)

    # 4. views.css + primitives.css + shell.css: radius & font kecil & white
    for name in ("views.css", "primitives.css", "shell.css"):
        p = STYLES / name
        t = p.read_text()

        def radius_decl(m):
            decl = m.group(0)

            def one(mm):
                v = mm.group(1)
                counts[f"{name} radius {v}px"] = counts.get(f"{name} radius {v}px", 0) + 1
                return RADIUS_MAP[v]

            return re.sub(r"\b(4|6|7|8|9|10|12|14|999)px\b", one, decl)

        t = re.sub(r"border-radius\s*:[^;]+;", radius_decl, t)
        # radius sudut bila ada
        t = re.sub(r"border-(?:top|bottom)-(?:left|right)-radius\s*:[^;]+;", radius_decl, t)

        def font_repl(m):
            v = m.group(1)
            counts[f"{name} font {v}px"] = counts.get(f"{name} font {v}px", 0) + 1
            return f"font-size: var(--font-size-{v});"

        t = sub_count(t, r"font-size\s*:\s*(9|10)px\s*;", font_repl, f"{name} font", counts)
        t = sub_count(t, r"background\s*:\s*white\s*;", "background: var(--color-surface);", f"{name} bg white", counts)
        p.write_text(t)

    for k in sorted(counts):
        print(k, counts[k])


if __name__ == "__main__":
    main()
