#!/usr/bin/env python3
"""Bandingkan computed baseline vs after Batch CSS-2 (sekali pakai)."""
import json
from pathlib import Path

BASE = Path(__file__).parent


def load(p: Path):
    d = json.loads(p.read_text())
    return json.loads(d) if isinstance(d, str) else d


def diff(a, b, path, out):
    if type(a) is not type(b):
        out.append(f"{path}: tipe {type(a).__name__} -> {type(b).__name__}")
        return
    if isinstance(a, dict):
        for k in sorted(set(a) | set(b)):
            if k not in a:
                out.append(f"{path}.{k}: hanya di after")
            elif k not in b:
                out.append(f"{path}.{k}: hanya di before")
            else:
                diff(a[k], b[k], f"{path}.{k}", out)
    elif isinstance(a, list):
        if len(a) != len(b):
            out.append(f"{path}: panjang {len(a)} -> {len(b)}")
        for i, (x, y) in enumerate(zip(a, b)):
            diff(x, y, f"{path}[{i}]", out)
    elif a != b:
        out.append(f"{path}: {a!r} -> {b!r}")


def main():
    pairs = [
        "computed-laporan-1280.json", "computed-laporan-hover.json",
        "computed-laporan-afterclick.json", "computed-laporan-390.json",
        "computed-evaluasi-1280.json", "computed-evaluasi-hover-simpan.json",
        "computed-evaluasi-hover-finalisasi.json", "computed-evaluasi-390.json",
    ]
    result = {}
    for name in pairs:
        out = []
        diff(load(BASE / "baseline" / name), load(BASE / "after" / name), name[:-5], out)
        result[name] = out
    print(json.dumps(result, indent=1, ensure_ascii=False))
    print("TOTAL DIFF:", sum(len(v) for v in result.values()))
    (BASE / "compare-result.json").write_text(json.dumps(result, indent=1, ensure_ascii=False))


if __name__ == "__main__":
    main()
