import random
from engine.render3d import bagi


def _cek(fr, n):
    p = bagi(fr, n)
    assert p[0][0] == 0 and p[-1][1] == len(fr)
    assert all(a < b for a, b in p)
    assert all(p[i][1] == p[i + 1][0] for i in range(len(p) - 1))   # tanpa celah / tumpang tindih
    assert len(p) <= n
    return p


def test_bagi_dasar():
    assert _cek([10] * 6, 3) == [[0, 2], [2, 4], [4, 6]]
    assert _cek([10, 10], 5) == [[0, 1], [1, 2]]      # shard tak lebih dari jumlah scene
    assert _cek([7], 1) == [[0, 1]]


def test_bagi_acak():
    r = random.Random(1)
    for _ in range(200):
        fr = [r.randint(30, 300) for _ in range(r.randint(1, 20))]
        _cek(fr, r.randint(1, 12))
