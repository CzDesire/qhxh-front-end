#!/usr/bin/env python3
import struct
import zlib
import os

def create_png(width, height, color):
    r, g, b = color
    # PNG signature
    signature = b'\x89PNG\r\n\x1a\n'

    # IHDR chunk
    ihdr_data = struct.pack('>IIBBBBB', width, height, 8, 2, 0, 0, 0)
    ihdr = make_chunk(b'IHDR', ihdr_data)

    # IDAT chunk
    raw = bytearray()
    for _ in range(height):
        raw.append(0)  # filter type: None
        for _ in range(width):
            raw.extend([r, g, b])
    compressed = zlib.compress(bytes(raw), 9)
    idat = make_chunk(b'IDAT', compressed)

    # IEND chunk
    iend = make_chunk(b'IEND', b'')

    return signature + ihdr + idat + iend

def make_chunk(chunk_type, data):
    chunk = chunk_type + data
    crc = zlib.crc32(chunk) & 0xffffffff
    return struct.pack('>I', len(data)) + chunk + struct.pack('>I', crc)

if __name__ == '__main__':
    base = os.path.dirname(os.path.abspath(__file__))
    color = (0x17, 0x17, 0x17)  # #171717
    with open(os.path.join(base, 'icon-192x192.png'), 'wb') as f:
        f.write(create_png(192, 192, color))
    with open(os.path.join(base, 'icon-512x512.png'), 'wb') as f:
        f.write(create_png(512, 512, color))
    print('Icons generated')
