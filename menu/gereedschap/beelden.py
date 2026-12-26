"""De opgenomen beelden (neem.mjs) lezen. Elk derde beeld is volledig; daartussen is enkel het raam met mensen en vuur getekend en wordt de rest (blad, gras, mist) langs zijn beweging ingevuld."""
import functools
import glob
import cv2
import numpy as np

RAAM = {'LIG': (1040, 560, 2040, 1180), 'STA': (60, 1040, 980, 1560)}  # gelijk aan scene.mjs
MENSEN = {'LIG': (1050, 780, 2030, 1140), 'STA': (110, 1270, 900, 1530)}
VUUR = {'LIG': (1430, 840, 1570, 1050), 'STA': (430, 1320, 550, 1480)}
stroom = cv2.DISOpticalFlow_create(cv2.DISOPTICAL_FLOW_PRESET_MEDIUM)


def aantal(naam):
    """hoeveel beelden op rij bruikbaar zijn, tot en met het laatste volledige beeld"""
    return (len(glob.glob(f'f-{naam}/????.jpg')) - 1) * 3 + 1


def verschuif(beeld, richting, deel):
    h, w = beeld.shape[:2]
    x, y = np.meshgrid(np.arange(w, dtype=np.float32), np.arange(h, dtype=np.float32))
    return cv2.remap(beeld, x + richting[..., 0] * deel, y + richting[..., 1] * deel, cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE)


def richtingen(a, b):
    a, b = (cv2.cvtColor(v, cv2.COLOR_BGR2GRAY) for v in (a, b))
    return stroom.calc(a, b, None), stroom.calc(b, a, None)


def tussen(a, b, t, r=None):
    """het beeld op deel t van a naar b: elk beeldpunt schuift mee, zodat niets dubbel te zien is"""
    heen, terug = r or richtingen(a, b)
    return cv2.addWeighted(verschuif(a, heen, -t), 1 - t, verschuif(b, terug, -(1 - t)), t, 0)


@functools.lru_cache(4)
def vol(naam, i):
    return cv2.imread(f'f-{naam}/{i:04d}.jpg')


@functools.lru_cache(2)
def paar(naam, i):
    return richtingen(vol(naam, i), vol(naam, i + 3))


@functools.lru_cache(2)
def masker(naam):
    x0, y0, x1, y1 = RAAM[naam]
    m = np.zeros((y1 - y0, x1 - x0, 1), np.float32)
    r = 24
    m[r:-r, r:-r] = 1
    return cv2.GaussianBlur(m, (0, 0), r / 3)[..., None]


def raam(naam, i):
    x0, y0, x1, y1 = RAAM[naam]
    return cv2.imread(f'f-{naam}/{i:04d}r.jpg') if i % 3 else vol(naam, i)[y0:y1, x0:x1]


def beeld(naam, i):
    if i % 3 == 0:
        return vol(naam, i)
    k = i - i % 3
    b = tussen(vol(naam, k), vol(naam, k + 3), (i % 3) / 3, paar(naam, k))
    x0, y0, x1, y1 = RAAM[naam]
    m = masker(naam)
    b[y0:y1, x0:x1] = (raam(naam, i) * m + b[y0:y1, x0:x1] * (1 - m) + .5).astype(np.uint8)
    return b
