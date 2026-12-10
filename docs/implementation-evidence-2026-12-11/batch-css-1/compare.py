#!/usr/bin/env python3
"""Bandingkan computed baseline vs after (sekali pakai, bukti batch-css-1)."""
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
        "computed-publik-1280.json", "computed-publik-390.json",
        "computed-login-1280.json", "computed-login-390.json",
        "computed-login-320.json", "computed-login-360.json", "computed-login-428.json",
        "computed-login-hover.json", "computed-login-focus.json",
    ]
    result = {}
    for name in pairs:
        before = load(BASE / "baseline" / name)
        after = load(BASE / "after" / name)
        out = []
        diff(before, after, name.replace(".json", ""), out)
        result[name] = out
    skip_before = load(BASE / "baseline" / "computed-skiplink-tab.json")
    skip_after = load(BASE / "after" / "computed-skiplink-tab.json")
    out = []
    diff(skip_before, skip_after, "computed-skiplink-tab", out)
    result["computed-skiplink-tab.json"] = out

    total = sum(len(v) for v in result.values())
    print(json.dumps(result, indent=1, ensure_ascii=False))
    print(f"TOTAL DIFF: {total}")
    (BASE / "compare-result.json").write_text(json.dumps(result, indent=1, ensure_ascii=False))


if __name__ == "__main__":
    main()
