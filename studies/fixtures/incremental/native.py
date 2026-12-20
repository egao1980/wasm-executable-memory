"""Make independent LZ4 block fixtures and cross-decode Wasm compression outputs."""
import ctypes as c
from ctypes.util import find_library
import os, sys, struct, random
from pathlib import Path

here = Path(__file__).resolve().parent
lib = c.CDLL(os.environ.get('LZ4_LIB') or find_library('lz4') or '/opt/homebrew/lib/liblz4.dylib')
for fn in (lib.LZ4_compress_default,lib.LZ4_decompress_safe):
    fn.argtypes = [c.c_char_p, c.c_void_p, c.c_int, c.c_int]
    fn.restype = c.c_int
def u32(n):
    return struct.pack('<I',n)
def cases():
    rng = random.Random(174)
    for size in [0,1,3,4,7,8,12,13,15,16,31,32,64,244,245,255,256,257,511,1024,4095,4096,4097,16384,32768,65535,65536,65537,131072,262145]:
        text = 'Common patterns in images and text. Привет, мир. '.encode()
        block = rng.randbytes(1024)
        for pattern in [b'Z',text,block,rng.randbytes(size+1)]:
            yield (pattern*(size//len(pattern)+1))[:size]
def pack(x):
    capacity = lib.LZ4_compressBound(len(x))
    out = c.create_string_buffer(capacity)
    n = lib.LZ4_compress_default(x,out,len(x),capacity)
    assert n > 0
    return u32(len(x))+out.raw[:n]
def verify(x,blob):
    out=c.create_string_buffer(max(len(x),1))
    assert blob[:4]==u32(len(x))
    n=lib.LZ4_decompress_safe(blob[4:],out,len(blob)-4,len(x))
    assert n==len(x) and out.raw[:n]==x
def records(f):
    while (size:=f.read(4)):
        n,=struct.unpack('<I',size)
        data=f.read(n)
        assert len(data)==n
        yield data
if __name__=='__main__':
    print('Native liblz4 version',lib.LZ4_versionNumber())
    if '--generate' in sys.argv:
        with (here/'fixtures.bin').open('wb') as f:
            for x in cases():
                ref=pack(x)
                verify(x,ref)
                f.write(u32(len(x))+x+u32(len(ref))+ref)
    with (here/'fixtures.bin').open('rb') as f:
        rows=list(records(f))
    assert len(rows)==240
    for x,ref in zip(rows[::2],rows[1::2]):
        verify(x,ref)
    print('Native reference blocks validated',len(rows)//2)
    if '--generate' not in sys.argv:
        with (here/'encoded.bin').open('rb') as f:
            actual=list(records(f))
        assert len(actual)==len(rows)//2
        for x,blob in zip(rows[::2],actual):
            verify(x,blob)
        print('Native decoding of Wasm outputs passed',len(actual))
