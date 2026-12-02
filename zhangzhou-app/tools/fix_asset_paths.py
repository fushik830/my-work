# -*- coding: utf-8 -*-
"""aapt2 在 Windows 上会把 assets 的 ZIP 路径写成反斜杠，Android AssetManager 找不到。
这里只就地修改 ZIP 中央目录和本地文件头里的文件名字节（长度不变），不重新压缩，
因此 CRC、压缩方式（resources.arsc 的 store）、对齐都不受影响。
"""
import struct
import sys


def fix(path):
    data = bytearray(open(path, "rb").read())
    eocd = data.rfind(b"PK\x05\x06")
    if eocd < 0:
        raise SystemExit("找不到 ZIP 中央目录")
    total = struct.unpack_from("<H", data, eocd + 10)[0]
    cd_off = struct.unpack_from("<I", data, eocd + 16)[0]

    p = cd_off
    fixed = 0
    seen = 0
    for _ in range(total):
        if data[p:p + 4] != b"PK\x01\x02":
            raise SystemExit("中央目录结构异常 @%d" % p)
        name_len = struct.unpack_from("<H", data, p + 28)[0]
        extra_len = struct.unpack_from("<H", data, p + 30)[0]
        comment_len = struct.unpack_from("<H", data, p + 32)[0]
        local_off = struct.unpack_from("<I", data, p + 42)[0]
        name = bytes(data[p + 46:p + 46 + name_len])
        if b"\\" in name:
            new_name = name.replace(b"\\", b"/")
            data[p + 46:p + 46 + name_len] = new_name
            # 同步本地文件头
            if data[local_off:local_off + 4] != b"PK\x03\x04":
                raise SystemExit("本地文件头结构异常 @%d" % local_off)
            l_name_len = struct.unpack_from("<H", data, local_off + 26)[0]
            l_name = bytes(data[local_off + 30:local_off + 30 + l_name_len])
            if l_name != name:
                raise SystemExit("本地/中央文件名不一致：%r vs %r" % (l_name, name))
            data[local_off + 30:local_off + 30 + l_name_len] = new_name
            fixed += 1
        seen += 1
        p += 46 + name_len + extra_len + comment_len

    open(path, "wb").write(data)
    print("zip entries:", seen, "asset names fixed:", fixed)


if __name__ == "__main__":
    if len(sys.argv) != 2:
        raise SystemExit("usage: fix_asset_paths.py <apk>")
    fix(sys.argv[1])
