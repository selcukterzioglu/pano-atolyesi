#!/usr/bin/env python3
"""Masaüstü simgesini üretir: simge.svg -> simge.ico, simge-256.png ve ../rsrc_windows_amd64.syso.

Go, Windows için derlerken klasördeki .syso dosyasını kendiliğinden bağlar; böylece
"Tesisat Panosu.exe" bu simgeyle görünür. Gerekenler: python3 ve rsvg-convert.
Çalıştırma: python3 uret.py (simge.svg değişince yeniden çalıştırılır).
"""
import os
import struct
import subprocess

BURASI = os.path.dirname(os.path.abspath(__file__))
BOYUTLAR = [16, 24, 32, 48, 64, 128, 256]


def pngler():
    svg = os.path.join(BURASI, 'simge.svg')
    return [subprocess.run(['rsvg-convert', '-w', str(n), '-h', str(n), svg], capture_output=True, check=True).stdout for n in BOYUTLAR]


def ico(resimler):
    """PNG girdili .ico (Windows Vista ve sonrası)."""
    bas = struct.pack('<HHH', 0, 1, len(resimler))
    yer = 6 + 16 * len(resimler)
    girdiler = b''
    for n, p in zip(BOYUTLAR, resimler):
        girdiler += struct.pack('<BBBBHHII', n % 256, n % 256, 0, 0, 1, 32, len(p), yer)
        yer += len(p)
    return bas + girdiler + b''.join(resimler)


def hizala(b, n=8):
    return b + b'\0' * (-len(b) % n)


def blok(anahtar, deger=b'', cocuklar=(), metin=False):
    """VS_VERSIONINFO yapı taşı: uzunluk, değer uzunluğu, tür, UTF-16 anahtar, değer, alt bloklar."""
    b = hizala(b'\0' * 6 + (anahtar + '\0').encode('utf-16le'), 4) + deger
    for c in cocuklar:
        b = hizala(b, 4) + c
    return struct.pack('<HHH', len(b), len(deger) // 2 if metin else len(deger), 1 if metin else 0) + b[6:]


def surum_bilgisi(surum):
    """Dosya özelliklerinde görünen ad, sürüm ve yayıncı."""
    a, b, c = (int(x) for x in surum.split('.'))
    ms, ls = a << 16 | b, c << 16
    sabit = struct.pack('<13I', 0xFEEF04BD, 0x10000, ms, ls, ms, ls, 0x3F, 0, 0x40004, 1, 0, 0, 0)
    alanlar = {
        'CompanyName': 'Selçuk TERZİOĞLU',
        'FileDescription': 'Tesisat Panosu - elektrik tesisatı uygulama panosu',
        'FileVersion': surum,
        'InternalName': 'tesisat-panosu',
        'LegalCopyright': '© 2026 Selçuk TERZİOĞLU. MIT lisansı.',
        'OriginalFilename': 'Tesisat Panosu.exe',
        'ProductName': 'Tesisat Panosu',
        'ProductVersion': surum,
    }
    metinler = [blok(k, (v + '\0').encode('utf-16le'), metin=True) for k, v in alanlar.items()]
    return blok('VS_VERSION_INFO', sabit, [
        blok('StringFileInfo', cocuklar=[blok('040904B0', cocuklar=metinler, metin=True)], metin=True),
        blok('VarFileInfo', cocuklar=[blok('Translation', struct.pack('<HH', 0x0409, 1200))], metin=True),
    ])


# Yönetici izni istemez; desteklenen Windows sürümleri 7, 8, 8.1 ve 10/11.
BILDIRIM = b"""<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<assembly xmlns="urn:schemas-microsoft-com:asm.v1" manifestVersion="1.0">
  <trustInfo xmlns="urn:schemas-microsoft-com:asm.v3"><security><requestedPrivileges>
    <requestedExecutionLevel level="asInvoker" uiAccess="false"/>
  </requestedPrivileges></security></trustInfo>
  <compatibility xmlns="urn:schemas-microsoft-com:compatibility.v1"><application>
    <supportedOS Id="{35138b9a-5d96-4fbd-8e2d-a2440225f93a}"/>
    <supportedOS Id="{4a2f28e3-53b9-4441-ba9c-d69d4a4a6e38}"/>
    <supportedOS Id="{1f676c76-80e1-4239-95bb-83d0f6d0da78}"/>
    <supportedOS Id="{8e0f7a12-bfb3-4fe8-b9a5-48fd50a15a9a}"/>
  </application></compatibility>
</assembly>
"""


def syso(resimler, surum, makine, duzeltme_turu):
    """Tek .rsrc bölümlü COFF nesnesi: simgeler, simge grubu, sürüm bilgisi ve uygulama bildirimi."""
    RT_ICON, RT_GROUP_ICON, RT_VERSION, RT_MANIFEST, DIL = 3, 14, 16, 24, 0x0409
    grup = struct.pack('<HHH', 0, 1, len(resimler)) + b''.join(
        struct.pack('<BBBBHHIH', n % 256, n % 256, 0, 0, 1, 32, len(p), i + 1) for i, (n, p) in enumerate(zip(BOYUTLAR, resimler)))
    # Kaynaklar tür kimliğine göre sıralı olmalı: (tür, [(kimlik, veri)])
    turler = [(RT_ICON, [(i + 1, p) for i, p in enumerate(resimler)]), (RT_GROUP_ICON, [(1, grup)]),
              (RT_VERSION, [(1, surum_bilgisi(surum))]), (RT_MANIFEST, [(1, BILDIRIM)])]
    veriler = [v for _, kayitlar in turler for _, v in kayitlar]

    def dizin(adet):
        return struct.pack('<IIHHHH', 0, 0, 0, 0, 0, adet)

    # Yerleşim: kök, ad dizinleri, dil dizinleri, veri girdileri, veriler
    tur_yerleri, yer = [], 16 + 8 * len(turler)
    for _, kayitlar in turler:
        tur_yerleri.append(yer)
        yer += 16 + 8 * len(kayitlar)
    dil_bas, dil_boyu = yer, 16 + 8
    girdi_bas = dil_bas + dil_boyu * len(veriler)
    veri_bas = girdi_bas + 16 * len(veriler)
    yerler, yer = [], veri_bas
    for v in veriler:
        yerler.append(yer)
        yer += len(hizala(v))

    b = dizin(len(turler))
    for (tur, _), konum in zip(turler, tur_yerleri):
        b += struct.pack('<II', tur, 0x80000000 | konum)
    sira = 0
    for _, kayitlar in turler:
        b += dizin(len(kayitlar))
        for kimlik, _ in kayitlar:
            b += struct.pack('<II', kimlik, 0x80000000 | (dil_bas + dil_boyu * sira))
            sira += 1
    for i in range(len(veriler)):
        b += dizin(1) + struct.pack('<II', DIL, girdi_bas + 16 * i)
    yer_duzeltmeleri = []
    for i, v in enumerate(veriler):
        # OffsetToData bağlayıcıda bölümün adresiyle düzeltilir (ADDR32NB)
        yer_duzeltmeleri.append(len(b))
        b += struct.pack('<IIII', yerler[i], len(v), 0, 0)
    assert len(b) == veri_bas
    for v in veriler:
        b += hizala(v)

    bolum_yeri = 20 + 40
    duzeltme_yeri = bolum_yeri + len(b)
    sembol_yeri = duzeltme_yeri + 10 * len(yer_duzeltmeleri)
    baslik = struct.pack('<HHIIIHH', makine, 1, 0, sembol_yeri, 1, 0, 0)
    bolum = struct.pack('<8sIIIIIIHHI', b'.rsrc', 0, 0, len(b), bolum_yeri, duzeltme_yeri, 0, len(yer_duzeltmeleri), 0, 0x40000040)
    duzeltmeler = b''.join(struct.pack('<IIH', d, 0, duzeltme_turu) for d in yer_duzeltmeleri)
    sembol = struct.pack('<8sIhHBB', b'.rsrc', 0, 1, 0, 3, 0)
    return baslik + bolum + b + duzeltmeler + sembol + struct.pack('<I', 4)


if __name__ == '__main__':
    r = pngler()
    with open(os.path.join(BURASI, 'simge.ico'), 'wb') as f:
        f.write(ico(r))
    # Linux'ta başlatıcı pencerenin simgesi olarak kullanıcının klasörüne yazar (linux_simge.go)
    with open(os.path.join(BURASI, 'simge-256.png'), 'wb') as f:
        f.write(r[-1])
    with open(os.path.join(BURASI, '..', '..', 'VERSION'), encoding='utf-8') as f:
        surum = f.read().strip()
    for mimari, makine, tur in (('amd64', 0x8664, 3), ('386', 0x014c, 7)):
        with open(os.path.join(BURASI, '..', f'rsrc_windows_{mimari}.syso'), 'wb') as f:
            f.write(syso(r, surum, makine, tur))
    print('simge.ico, simge-256.png ve rsrc_windows_*.syso üretildi')
