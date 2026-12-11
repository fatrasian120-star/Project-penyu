"""Menyusun tokoh.json (koreografi 15 scene) untuk cerita 003. Jalankan: python3 stories/003-sari-penyu/susun.py
lalu: python -m engine.cli storyboard stories/003-sari-penyu  (lalu tempel durasi dari suara/batas.json)"""
import json, pathlib

def K(t, pos, target, fov=40, aper=.9, roll=0):
    return {"t": t, "pos": pos, "target": target, "fov": fov, "aper": aper, **({"roll": roll} if roll else {})}
def cam(*ks, goyang=1): return {"kunci": list(ks), "goyang": goyang}
def A(i, x, aksi="diam", **kw): return {"id": i, "x": x, "aksi": aksi, **kw}

TOKOH = json.loads((pathlib.Path(__file__).parent / "tokoh.json").read_text())["tokoh"]
NX = .5; NZ = -.3   # posisi sarang
def S(**kw): return dict({"jenis": "sarang", "x": NX, "z": NZ, "skala": 1.5}, **kw)
OMB = {"jenis": "ombak", "z0": -16, "z1": -3.6, "tinggi": .5, "redam": 0, "mulai": 0, "akhir": 1}

adegan = {
 # 1 HOOK — Sari menemukan telur; Bimo mengintip dari kanan
 "1": {"set": "pantai", "waktu": "pagi", "kamera": cam(K(0, [-.2, .9, 3.9], [.05, .3, -.3], 42, .6), K(1, [.1, .9, 3.4], [.15, .3, -.3], 40, .6)),
       "aktor": [A("hero", .36, "tunjuk", z=.1, hadap=1, yaw=.7), A("pengejek", .82, "sombong", z=-.5, hadap=-1, yaw=-.5)],
       "props": [S(gali=1)], "partikel": ["kilau"],
       "kartu": [{"jenis": "judul", "teks": "SARI & PENYU", "sub": "Cerita Anak Pesisir", "y": .105, "skala": .8, "mulai": .02, "akhir": .78, "rot": -4}]},
 # 2 SETUP — perkenalan
 "2": {"set": "pantai", "waktu": "pagi", "trans": {"jenis": "potong", "lama": 0},
       "kamera": cam(K(0, [2.4, 4.2, 8.6], [0, .8, -4], 46, .5), K(1, [.4, 1.35, 5.8], [-.1, 1.05, 0], 40, .9)),
       "aktor": [A("hero", .38, "lambai", z=0, hadap=1, yaw=.45)], "partikel": ["kilau"],
       "kartu": [{"jenis": "lokasi", "teks": "PESISIR JAWA", "mulai": .25, "akhir": 1, "y": .075}]},
 # 3 jejak lebar di pasir
 "3": {"set": "pantai", "waktu": "pagi", "trans": {"jenis": "geser-kiri", "lama": .45},
       "kamera": cam(K(0, [-.3, 1.3, 3.4], [0, 0, -1.2], 46, .8), K(1, [0, 1.1, 2.2], [0, 0, -1.8], 46, .8)),
       "aktor": [A("hero", .22, "tunjuk_laut", z=.5, hadap=1, yaw=1.1)], "props": [S(jejak=True, jejakDari=-3.0, sembunyiTelur=True), OMB],
       "kartu": [{"jenis": "chip", "teks": "JEJAK LEBAR", "warna": "kuning", "x": .5, "y": .11, "mulai": .3, "rot": -2}]},
 # 4 lubang ditimbun, Sari memperhatikan
 "4": {"set": "pantai", "waktu": "pagi", "trans": {"jenis": "fade", "lama": .4},
       "kamera": cam(K(0, [-.7, .95, 3.9], [-.1, .3, -.3], 42, .9), K(1, [-.3, 1.0, 3.5], [0, .3, -.3], 40, .9)),
       "aktor": [A("hero", .30, "pikir", z=.3, hadap=1, yaw=.6)], "props": [S(jejak=True, jejakDari=-3.0)]},
 # 5 Bimo datang ikut melihat
 "5": {"set": "pantai", "waktu": "pagi", "trans": {"jenis": "geser-kanan", "lama": .45},
       "kamera": cam(K(0, [.2, 1.0, 4.6], [.1, .4, -.3], 42, .8), K(1, [.1, 1.0, 4.0], [0, .4, -.3], 40, .9)),
       "aktor": [A("hero", .30, "pikir", z=.3, hadap=1, yaw=.6), A("pengejek", .98, "jalan", z=.2, jalan_ke=.72, mulai=.0, lama=.8, hadap=-1, aksi_akhir="diam")],
       "props": [S(jejak=True, jejakDari=-3.0)]},
 # 6 Bimo menggali dan tertawa
 "6": {"set": "pantai", "waktu": "pagi", "trans": {"jenis": "zoom", "lama": .4}, "fokus": "pengejek",
       "kamera": cam(K(0, [-.1, .95, 4.0], [0, .25, -.3], 42, .7), K(.45, [.2, .95, 3.9], [.05, .6, -.3], 42, 1.2), K(1, [.3, .95, 4.4], [.05, .82, -.3], 44, 1.5)),
       "aktor": [A("pengejek", .62, "gali_pasir", z=-.1, hadap=-1, yaw=-.7, aksi_akhir="tertawa", ganti=.5), A("hero", .16, "diam", z=.4, hadap=1, yaw=.5)],
       "props": [S(gali=[.1, 1])],
       "bubble": {"oleh": "pengejek", "teks": "Telur! Enak digoreng! Ambil saja!", "mulai": .45}, "garis": "fokus"},
 # 7 Sari menimbun lagi lalu menancapkan kayu tanda
 "7": {"set": "pantai", "waktu": "pagi", "trans": {"jenis": "fade", "lama": .5},
       "kamera": cam(K(0, [-.6, .9, 3.4], [0, .25, -.3], 42, 1.0), K(.55, [-.1, .85, 3.0], [.05, .25, -.3], 40, 1.0), K(1, [.3, .8, 2.7], [.1, .3, -.3], 40, 1.0)),
       "aktor": [A("hero", .64, "gali_pasir", z=-.1, hadap=-1, yaw=-.6, aksi_akhir="tanam", ganti=.55), A("pengejek", .14, "sombong", z=.3, hadap=1, yaw=.5)],
       "props": [S(gali=[1, 0], kayu=True, kayuT=4.6)], "partikel": ["kilau"],
       "kartu": [{"jenis": "chip", "teks": "SARANG DITANDAI", "warna": "hijau", "x": .5, "y": .12, "mulai": .72, "rot": -3}]},
 # 8 tiap sore menjaga, Bimo mengejek
 "8": {"set": "pantai", "waktu": {"dari": "siang", "ke": "senja"}, "trans": {"jenis": "tirai", "lama": .5},
       "kamera": cam(K(0, [-1.6, 1.1, 5.4], [-.1, .6, -.4], 42, .8), K(1, [1.2, 1.1, 5.0], [.1, .6, -.4], 42, .8)),
       "aktor": [A("hero", .38, "bangga", z=.3, hadap=1, yaw=.5), A("pengejek", .86, "tertawa", z=-.4, hadap=-1, yaw=-.4, mulai=.0)],
       "props": [S(kayu=True)], "kartu": [{"jenis": "chip", "teks": "TIAP SORE", "warna": "kuning", "x": .5, "y": .11, "mulai": .1, "rot": 2}]},
 # 9 dua bulan kemudian, pasir bergerak
 "9": {"set": "pantai", "waktu": {"dari": "senja", "ke": "malam"}, "trans": {"jenis": "bintang", "lama": .65, "x": .5, "y": .5},
       "kamera": cam(K(0, [-.6, 1.1, 4.6], [0, .3, -.3], 44, .7), K(.55, [-.2, .6, 2.6], [0, .1, -.3], 40, 1.2), K(1, [0, .4, 2.0], [0, .08, -.3], 36, 1.6)),
       "aktor": [A("hero", .28, "kaget", z=.4, hadap=1, yaw=.6)], "props": [S(kayu=True, bergerak=.45)], "partikel": ["kilau"],
       "kartu": [{"jenis": "waktu", "teks": "2 BULAN KEMUDIAN", "ikon": "bulan", "y": .2, "mulai": .02, "akhir": .5}]},
 # 10 ~100 telur
 "10": {"set": "pantai", "waktu": "siang", "trans": {"jenis": "potong", "lama": 0},
        "kamera": cam(K(0, [-.3, .9, 1.9], [0, .08, -.3], 44, 1.2), K(1, [.1, .6, 1.4], [0, .08, -.3], 38, 1.5)),
        "aktor": [], "props": [S(gali=1, kayu=True)],
        "kartu": [{"jenis": "stat", "angka": 100, "awalan": "±", "sub": "TELUR / SARANG", "x": .5, "y": .22, "mulai": .25, "skala": .85}]},
 # 11 60 hari
 "11": {"set": "pantai", "waktu": "siang", "trans": {"jenis": "gelembung", "lama": .55},
        "kamera": cam(K(0, [-1.2, .8, 3.8], [0, .2, -.3], 42, 1.0), K(1, [1.0, .9, 3.6], [0, .2, -.3], 42, 1.0)),
        "aktor": [A("hero", .22, "bicara", z=.4, hadap=1, yaw=.7)], "props": [S(kayu=True)], "partikel": ["kilau"],
        "kartu": [{"jenis": "waktu", "teks": "SEKITAR 60 HARI", "ikon": "matahari", "y": .2, "mulai": .1, "akhir": .8}]},
 # 12 dilindungi undang-undang
 "12": {"set": "pantai", "waktu": "cerah", "trans": {"jenis": "potong", "lama": 0},
        "kamera": cam(K(0, [-.4, 1.3, 5.0], [-.1, .8, -.5], 44, .9), K(1, [0, 1.2, 4.2], [0, .7, -.5], 40, .9)),
        "aktor": [A("hero", .3, "bicara", z=.3, hadap=1, yaw=.6)], "props": [S(kayu=True)],
        "kartu": [{"jenis": "stiker", "ikon": "hati", "x": .75, "y": .3, "ukuran": 170, "mulai": .35, "rot": 10}, {"jenis": "chip", "teks": "PENYU DILINDUNGI UU", "warna": "hijau", "x": .5, "y": .12, "mulai": .15, "rot": -2}]},
 # 13 tukik mencari laut: lereng pantai + cahaya bulan
 "13": {"set": "pantai", "waktu": "malam", "trans": {"jenis": "fade", "lama": .5},
        "kamera": cam(K(0, [0, 1.8, 3.6], [.3, 0, -3.0], 46, .8), K(1, [.3, 1.2, 2.2], [.4, .0, -3.4], 44, .8)),
        "aktor": [], "props": [S(kayu=True, gali=1, sembunyiTelur=True), OMB],
        "kartu": [{"jenis": "catatan", "judul": "Tukik Mencari Laut", "langkah": [{"ikon": "ombak", "teks": "Ikuti lereng pantai"}, {"ikon": "bulan", "teks": "Ikuti cahaya bulan di air"}], "kaki": "gelap, tanpa lampu", "mulai": .05, "durasiAnim": 3.4, "y": .3, "skala": .72}]},
 # 14 tukik berlarian ke laut
 "14": {"set": "pantai", "waktu": "malam", "trans": {"jenis": "geser-atas", "lama": .45},
        "kamera": cam(K(0, [0, 1.3, 2.8], [0, .0, -1.8], 44, .8), K(1, [0, .55, .7], [0, .0, -3.0], 42, 1.0)),
        "aktor": [], "props": [S(kayu=True, gali=1, sembunyiTelur=True), {"jenis": "tukik", "x": NX, "z0": NZ, "z1": -3.2, "skala": 3.0, "n": 16, "mulai": .05, "akhir": .95, "tunda": .4}, OMB], "partikel": ["kilau"]},
 # 15 Bimo berdiri diam, mematikan senter
 "15": {"set": "pantai", "waktu": "malam", "trans": {"jenis": "fade", "lama": .5},
        "kamera": cam(K(0, [-.3, 1.0, 5.2], [0, .6, -.3], 42, .9), K(1, [.1, 1.0, 4.4], [0, .7, -.3], 40, .9)),
        "aktor": [A("pengejek", .66, "pegang_senter", z=.3, hadap=-1, yaw=-.5, aksi_akhir="senter_mati", ganti=.55), A("hero", .34, "senang", z=.2, hadap=1, yaw=.5)],
        "props": [S(kayu=True, gali=1, sembunyiTelur=True), {"jenis": "tukik", "x": NX, "z0": NZ, "z1": -3.2, "skala": 3.0, "n": 6, "mulai": .0, "akhir": 1, "tunda": .2}, OMB]},
 # 16 Bimo berbisik minta ikut jaga
 "16": {"set": "pantai", "waktu": "malam", "trans": {"jenis": "fade", "lama": .5},
        "kamera": cam(K(0, [-.1, 1.1, 4.2], [0, 1.0, 0], 40, .9), K(1, [.1, 1.15, 3.4], [0, 1.05, 0], 36, .9)),
        "aktor": [A("pengejek", .62, "malu", z=.3, hadap=-1, yaw=-.5), A("hero", .36, "tepuk", z=.2, hadap=1, yaw=.5), A("teman1", .14, "lambai", z=.6, hadap=1, yaw=.5)],
        "props": [S(kayu=True, gali=1, sembunyiTelur=True), OMB], "partikel": ["kilau", "kelopak"], "sinar": .5,
        "kartu": [{"jenis": "stiker", "ikon": "bintang", "x": .8, "y": .24, "ukuran": 150, "mulai": .5, "rot": 12}]},
}
# Transisi aman & polos (hanya potong / fade / geser / zoom); tanpa ombak, hati, iris, bintang, tirai, gelembung.
TRANS = {"2": ("potong", 0), "3": ("geser-kiri", .45), "4": ("fade", .4), "5": ("geser-kanan", .45), "6": ("zoom", .4), "7": ("fade", .5),
         "8": ("geser-atas", .45), "9": ("geser-kiri", .45), "10": ("potong", 0), "11": ("geser-kanan", .45), "12": ("potong", 0),
         "13": ("fade", .5), "14": ("geser-atas", .45), "15": ("fade", .5), "16": ("fade", .5)}
for _k, (_j, _l) in TRANS.items(): adegan[_k]["trans"] = {"jenis": _j, "lama": _l}
cfg = {"set": "pantai", "tokoh": TOKOH, "adegan": adegan}
(pathlib.Path(__file__).parent / "tokoh.json").write_text(json.dumps(cfg, ensure_ascii=False, indent=1))
print("tokoh.json ok", len(adegan), "scene")
