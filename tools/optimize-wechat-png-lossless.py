"""Recompress generated PNG IDAT streams without changing pixels or metadata.

Optional post-step after optimize-wechat-textures.cjs. Requires Python zopfli.
Only a generated directory under this project's build/ is accepted.
"""
import argparse
import hashlib
import json
from pathlib import Path
import struct
import zlib

import zopfli.zlib


def recompress(data):
    if data[:8] != b"\x89PNG\r\n\x1a\n":
        raise ValueError("Invalid PNG signature")
    chunks = []
    offset = 8
    while offset < len(data):
        size = struct.unpack_from(">I", data, offset)[0]
        end = offset + size + 12
        chunk = data[offset:end]
        kind, payload = chunk[4:8], chunk[8:-4]
        if len(chunk) != size + 12 or zlib.crc32(kind + payload) != struct.unpack(">I", chunk[-4:])[0]:
            raise ValueError("Invalid PNG chunk")
        chunks.append((kind, payload, chunk))
        offset = end
    original_stream = zlib.decompress(b"".join(payload for kind, payload, _ in chunks if kind == b"IDAT"))
    compressed = zopfli.zlib.compress(original_stream, numiterations=3)
    if zlib.decompress(compressed) != original_stream:
        raise ValueError("PNG filtered pixel stream changed")
    replacement = struct.pack(">I", len(compressed)) + b"IDAT" + compressed + struct.pack(">I", zlib.crc32(b"IDAT" + compressed))
    result = [data[:8]]
    inserted = False
    for kind, _, chunk in chunks:
        if kind != b"IDAT":
            result.append(chunk)
        elif not inserted:
            result.append(replacement)
            inserted = True
    return b"".join(result), hashlib.sha256(original_stream).hexdigest()


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("output", type=Path)
    parser.add_argument("report", type=Path)
    parser.add_argument("--target-mib", type=float, default=29.9)
    args = parser.parse_args()
    project = Path(__file__).resolve().parent.parent
    output = args.output.resolve()
    if not output.is_relative_to(project / "build") or not (output / "game.json").is_file():
        parser.error("Output must be an existing generated WeChat game inside build/")
    files = [p for p in output.rglob("*") if p.is_file()]
    before = total = sum(p.stat().st_size for p in files)
    candidates = sorted((p for p in files if p.suffix.lower() == ".png" and p.stat().st_size >= 10000), key=lambda p: p.stat().st_size, reverse=True)
    rows = []
    for path in candidates:
        if total <= args.target_mib * 1024 * 1024:
            break
        original = path.read_bytes()
        encoded, pixel_stream_hash = recompress(original)
        if len(encoded) >= len(original):
            continue
        # Every non-IDAT chunk is byte-identical; decompressed IDAT data is too.
        path.write_bytes(encoded)
        saved = len(original) - len(encoded)
        total -= saved
        rows.append({"native": path.relative_to(output).as_posix(), "beforeBytes": len(original), "afterBytes": len(encoded), "filteredPixelStreamSha256": pixel_stream_hash})
        print(f"{path.name}: saved {saved:,} bytes; total {total / 1024 / 1024:.3f} MiB", flush=True)
    args.report.parent.mkdir(parents=True, exist_ok=True)
    args.report.write_text(json.dumps({"output": str(output), "method": "Zopfli 3 iterations; identical filtered pixels and non-IDAT chunks", "beforeBytes": before, "afterBytes": total, "savedBytes": before - total, "textures": rows}, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(f"Lossless PNG optimization: saved {before - total:,} bytes; package {total / 1024 / 1024:.3f} MiB.")


if __name__ == "__main__":
    main()
