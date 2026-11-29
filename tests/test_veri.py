# -*- coding: utf-8 -*-
"""Ameliyat Sabahı otomatik doğrulama testi (sıfır dış bağımlılık).

Kontroller:
1. uret.py Türkçe büyük/küçük harf duyarsız regex eşleşmesi (İ/i, I/ı, NSAİİ) ve karar sınıflaması.
2. veri.js şema bütünlüğü: 39 ilaç (lityum minör/majör ile 40 karar yolu), SPAQI DOI, tepsi ajan ve risk etiketi tutarlılığı.
3. Node.js mevcutsa app.js ve veri.js sözdizimi denetimi.
"""
import json
import re
import shutil
import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT))
import uret


def test_uret_turkce_regex():
    assert uret.kucuk('İLAÇ') == 'ilaç'
    assert uret.kucuk('ISINMA') == 'ısınma'
    assert uret.ara(r'ilaç', 'İlaç düzeyi artabilir') is not None
    assert uret.ara(r'etkisi azal', 'ETKİSİ AZALABİLİR') is not None
    assert uret.ara(r'NSAİİ', 'NSAİİ ile kanama riski artar') is not None
    assert uret.ara(r'NSAİİ', 'nsaii') is None  # NSAİİ büyük harf duyarlı
    assert uret.karar('Lityumun majör cerrahiden 72 saat önce kesilmesi önerilir.') == 'kes72'
    assert uret.karar('Operasyon günü verilmemesi önerilir.') == 'verme'
    assert uret.karar('Operasyon günü dahil devam edilmesi önerilir.') == 'ver'

    ornek = uret.eslesme([
        'Operasyon günü dahil devam edilmesi önerilir.',
        'İlaç düzeyi NSAİİ ile artabilir; tramadol ile serotonin sendromu riski vardır.'
    ])
    assert 'nsaii' in ornek and 'tramadol' in ornek
    assert 'İlaç etkisi değişir' in ornek['nsaii'][0][2]
    assert 'Serotonin sendromu' in ornek['tramadol'][0][2]
    print('[OK] uret.py Türkçe regex ve karar mantığı doğrulandı.')


def test_veri_js():
    veri_path = ROOT / 'veri.js'
    if not veri_path.exists():
        print('[ATLANDI] veri.js bu klasörde yok (yalnızca depo kökünde çalışır).')
        return

    raw = veri_path.read_text(encoding='utf-8')
    m = re.search(r'const VERI\s*=\s*(\{.*\});\s*$', raw, flags=re.S)
    assert m, 'veri.js içinde `const VERI = {...};` ayrıştırılamadı'
    veri = json.loads(m.group(1))

    assert veri['kaynak']['doi'] == '10.1016/j.mayocp.2021.11.011'
    assert veri['giris'] and veri['kapanis'] and len(veri['notlar']) >= 1

    ilaclar = veri['ilaclar']
    assert len(ilaclar) == 39, f'39 ilaç bekleniyordu, {len(ilaclar)} bulundu'
    ids = [x['id'] for x in ilaclar]
    assert len(ids) == len(set(ids)), 'Yinelenen ilaç kimliği var'

    tepsi_ids = {t['id'] for t in veri['tepsi']}
    etiket_set = set(veri['etiketler'])
    gecerli_karar = {'ver', 'verme', 'kes72'}

    karar_sayisi = 0
    for ilac in ilaclar:
        kayitlar = list(ilac['islemeGore'].values()) if 'islemeGore' in ilac else [ilac]
        for k in kayitlar:
            karar_sayisi += 1
            assert k['karar'] in gecerli_karar, f"{ilac['id']}: geçersiz karar {k['karar']}"
            assert k['madde'] and all(isinstance(s, str) and s.strip() for s in k['madde'])
            for aid, eslesmeler in k['tepsi'].items():
                assert aid in tepsi_ids, f"{ilac['id']}: bilinmeyen tepsi ajanı {aid}"
                for e in eslesmeler:
                    assert len(e) == 4
                    for et in e[2]:
                        assert et in etiket_set, f"{ilac['id']}/{aid}: bilinmeyen risk etiketi {et}"

    assert karar_sayisi == 40, f'40 karar kaydı bekleniyordu, {karar_sayisi} bulundu'
    print(f'[OK] veri.js şeması doğrulandı: {len(ilaclar)} ilaç, {karar_sayisi} karar yolu, {len(tepsi_ids)} tepsi ajanı.')


def test_js_sozdizimi():
    if not shutil.which('node'):
        print('[ATLANDI] Node.js yok.')
        return
    for name in ('app.js', 'veri.js', 'sw.js'):
        p = ROOT / name
        if p.exists():
            proc = subprocess.run(['node', '--check', str(p)], capture_output=True, text=True)
            assert proc.returncode == 0, f'{name} sözdizimi hatası:\n{proc.stderr}'
            print(f'[OK] {name} sözdizimi geçerli.')


if __name__ == '__main__':
    test_uret_turkce_regex()
    test_veri_js()
    test_js_sozdizimi()
