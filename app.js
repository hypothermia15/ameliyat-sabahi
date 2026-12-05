'use strict';
/* app.js — Ameliyat Sabahı v3. Dört bölüm: karar oyunu + görsel anestezi tepsisi, 72 saat şeması & 39 ilaç referansı, hızlı tur, not üretici.
   Bütün klinik metin veri.js'ten değiştirilmeden gelir. Dış istek yok, hasta verisi saklanmaz. */
(function () {
  const $ = id => document.getElementById(id);
  const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
  const dugme = (cls, text, fn) => { const b = el('button', cls, text); b.type = 'button'; b.addEventListener('click', fn); return b; };
  const trKucuk = s => String(s || '').toLocaleLowerCase('tr');
  const ILAC = {}; VERI.ilaclar.forEach(x => ILAC[x.id] = x);
  const TEPSI_AD = {}; VERI.tepsi.forEach(a => TEPSI_AD[a.id] = a.ad);
  const KARAR = { ver: 'Bu sabah ver', verme: 'Bu sabah verme', kes72: '72 saat önce kes' };
  const KARAR_KISA = { ver: 'Sürdür', verme: 'O sabah verme', kes72: '72 saat önce kes' };
  const govde = $('govde');

  // ── Tema ve Yazı Boyutu ──
  function temaUygula(t) {
    document.documentElement.dataset.tema = t;
    document.querySelectorAll('.tema-sec button').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.tema === t)));
    try { localStorage.setItem('ameliyat_tema', t); } catch (e) {}
  }
  function yaziUygula(y) {
    document.documentElement.dataset.yazi = y;
    document.querySelectorAll('.yazi-sec button').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.yazi === y)));
    try { localStorage.setItem('ameliyat_yazi', y); } catch (e) {}
  }
  (function initPrefs() {
    let savedTema = null, savedYazi = 'orta';
    try { savedTema = localStorage.getItem('ameliyat_tema'); savedYazi = localStorage.getItem('ameliyat_yazi') || 'orta'; } catch (e) {}
    if (!savedTema) savedTema = window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
    temaUygula(savedTema);
    yaziUygula(savedYazi);
    document.querySelectorAll('.tema-sec button').forEach(b => b.addEventListener('click', () => temaUygula(b.dataset.tema)));
    document.querySelectorAll('.yazi-sec button').forEach(b => b.addEventListener('click', () => yaziUygula(b.dataset.yazi)));
  })();

  // Kriptografik, yansız Fisher-Yates karıştırma
  function rastgele(n) {
    if (window.crypto && crypto.getRandomValues) {
      const a = new Uint32Array(1), sinir = Math.floor(4294967296 / n) * n;
      do { crypto.getRandomValues(a); } while (a[0] >= sinir);
      return a[0] % n;
    }
    return Math.floor(Math.random() * n);
  }
  function karistir(dizi) {
    const a = dizi.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = rastgele(i + 1);
      const t = a[i]; a[i] = a[j]; a[j] = t;
    }
    return a;
  }

  // işlem türüne göre ilacın kaydı (yalnızca lityumda fark eder)
  const kayit = (id, tur) => { const x = ILAC[id]; return x.islemeGore ? x.islemeGore[tur] : x; };

  // Tüm 40 karar yolu listesi (39 ilaç; lityum minör ve majör ayrı)
  const TUM_YOLLAR = [];
  VERI.ilaclar.forEach(x => {
    if (x.islemeGore) {
      ['minor', 'major'].forEach(t => {
        const k = x.islemeGore[t];
        TUM_YOLLAR.push({
          uid: x.id + ':' + t, id: x.id, tur: t,
          ad: `${x.ad} (${t === 'minor' ? 'Minör işlem' : 'Majör cerrahi'})`,
          grup: x.grup, karar: k.karar, madde: k.madde, tepsi: k.tepsi
        });
      });
    } else {
      TUM_YOLLAR.push({
        uid: x.id, id: x.id, tur: null,
        ad: x.ad, grup: x.grup, karar: x.karar, madde: x.madde, tepsi: x.tepsi
      });
    }
  });
  TUM_YOLLAR.forEach(y => {
    const etSet = new Set(), ajanList = [];
    Object.keys(y.tepsi).forEach(aid => {
      const es = y.tepsi[aid];
      let hasRisk = false, hasTercih = false;
      es.forEach(e => {
        if (e[3]) hasTercih = true;
        else { hasRisk = true; e[2].forEach(t => etSet.add(t)); }
      });
      if (hasRisk || hasTercih) ajanList.push({ aid, ad: TEPSI_AD[aid] || aid, tercih: !hasRisk && hasTercih });
    });
    y.etiketSet = etSet;
    y.ajanlar = ajanList;
    y.araMetin = trKucuk([y.ad, y.grup, KARAR_KISA[y.karar], ...y.madde, ...etSet, ...ajanList.map(a => a.ad)].join(' '));
  });

  const SAYI_KARAR = {
    kes72: TUM_YOLLAR.filter(y => y.karar === 'kes72').length,
    verme: TUM_YOLLAR.filter(y => y.karar === 'verme').length,
    ver: TUM_YOLLAR.filter(y => y.karar === 'ver').length
  };

  const VAKA = [
    { id: 'v1', yas: 16, islem: 'Laparoskopik apendektomi', tur: 'minor', ilac: ['metilfenidat', 'sertralin'] },
    { id: 'v2', yas: 34, islem: 'Majör karın cerrahisi', tur: 'major', ilac: ['lityum', 'ketiapin'] },
    { id: 'v3', yas: 45, islem: 'Total diz protezi', tur: 'major', ilac: ['paroksetin', 'alprazolam'] },
    { id: 'v4', yas: 28, islem: 'Günübirlik endoskopi', tur: 'minor', ilac: ['lityum', 'lamotrijin'] },
    { id: 'v5', yas: 52, islem: 'Laparoskopik kolesistektomi', tur: 'minor', ilac: ['klozapin', 'valproat'] },
    { id: 'v6', yas: 15, islem: 'Tonsillektomi', tur: 'minor', ilac: ['atomoksetin', 'guanfasin', 'risperidon'] }
  ];
  const TUR_AD = { minor: 'minör işlem (günübirlik, ayaktan, endoskopi vb.)', major: 'majör cerrahi (sıvı kayması, kan kaybı, akut böbrek hasarı riski)' };

  // Paylaşılan Not Üretici durumu (72 saat şemasıyla senkron)
  const N = { tur: 'minor', ilac: new Set() };
  function notSayacGuncelle() {
    const sp = $('not-sayac');
    if (!sp) return;
    sp.textContent = String(N.ilac.size);
    sp.hidden = N.ilac.size === 0;
  }

  // ── konsültasyon notu ──
  function notVerisi(ids, tur) {
    if (!ids.length) return { metin: '', maddeSayisi: 0 };
    const liste = ids.map(id => `${ILAC[id].ad.toLocaleLowerCase('tr')} – [doz] – [uygulama saati]`).join('; ');
    const giris = VERI.giris.replace('Kliniği,[', 'Kliniği,\n\n[').replace('].Yapılan', ']. Yapılan').replace('[ilaç – doz – uygulama saati]', liste);
    const gorulen = new Set(), satir = []; let n = 0;
    ids.forEach(id => kayit(id, tur).madde.forEach(m => { if (gorulen.has(m)) return; gorulen.add(m); satir.push(`${++n}. ${m}`); }));
    return { metin: `${giris}\n\nÖneriler:\n${satir.join('\n')}\n\n${VERI.kapanis}`, maddeSayisi: n };
  }
  function notKutusu(ids, tur) {
    const kap = el('div', 'not-kap');
    const ozetSerit = el('div', 'not-ozet-serit');
    ids.forEach(id => {
      const k = kayit(id, tur);
      ozetSerit.append(el('span', 'rozet ' + k.karar, `${ILAC[id].ad}: ${KARAR_KISA[k.karar]}`));
    });
    const nv = notVerisi(ids, tur);
    const ta = el('textarea', 'not'); ta.readOnly = true; ta.value = nv.metin; ta.rows = Math.min(28, ta.value.split('\n').length + 4);
    ta.setAttribute('aria-label', 'Konsültasyon notu');
    const durum = el('span', 'kopya-durum'); durum.setAttribute('role', 'status');
    const kopya = dugme('ana', 'Notu kopyala', () => {
      const tamam = () => { durum.textContent = 'Kopyalandı.'; };
      if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(ta.value).then(tamam, () => { ta.select(); durum.textContent = 'Metin seçildi, Ctrl+C ile kopyalayın.'; });
      else { ta.select(); durum.textContent = 'Metin seçildi, Ctrl+C ile kopyalayın.'; }
    });
    const yazdir = dugme('ana ikinci', 'Yazdır / PDF', () => window.print());
    const bilgi = el('span', 'kucuk', `${ids.length} ilaç · ${nv.maddeSayisi} öneri maddesi`);
    const ust = el('div', 'not-ust'); ust.append(kopya, yazdir, bilgi, durum);
    kap.append(ozetSerit, ust, ta, el('p', 'kucuk', 'Köşeli ayraçları kendi kayıt sisteminizde doldurun. Aynı cümle birden çok ilaçta geçiyorsa bir kez yazılır. Not, hastayı değerlendiren hekimin sorumluluğundadır.'));
    return kap;
  }

  // ── 1. Ameliyat sabahı ──
  const O = { vaka: null, adim: 0, karar: {}, kontrol: false, tepsi: new Set(), ipucu: false, ozel: { tur: 'minor', ilac: new Set() } };

  function ilacSecici(secili, degisti) {
    const kap = el('div', 'secici');
    const ara = el('input', 'ilac-ara');
    ara.type = 'search';
    ara.placeholder = 'İlaç veya grup ara (ör. lityum, sertralin, SSRI)…';
    ara.setAttribute('aria-label', 'İlaç ara');
    const bosMesaj = el('p', 'bos');
    bosMesaj.textContent = 'Eşleşen ilaç bulunamadı.';
    bosMesaj.hidden = true;
    kap.append(ara);

    const gruplar = [];
    VERI.ilaclar.forEach(x => { if (!gruplar.includes(x.grup)) gruplar.push(x.grup); });
    const grupKayit = [];
    gruplar.forEach(g => {
      const ilaclarGrup = VERI.ilaclar.filter(x => x.grup === g);
      const kutu = el('div', 'grup');
      const h3 = el('h3', null, g); h3.append(el('span', 'grup-sayi', String(ilaclarGrup.length)));
      kutu.append(h3);
      const sira = el('div', 'grup-sira');
      const dugmeler = [];
      ilaclarGrup.forEach(x => {
        const b = dugme('hap', x.ad, () => {
          secili.has(x.id) ? secili.delete(x.id) : secili.add(x.id);
          b.setAttribute('aria-pressed', String(secili.has(x.id)));
          degisti();
        });
        b.setAttribute('aria-pressed', String(secili.has(x.id)));
        sira.append(b);
        dugmeler.push({ btn: b, metin: trKucuk(x.ad + ' ' + x.grup) });
      });
      kutu.append(sira); kap.append(kutu);
      grupKayit.push({ kutu, dugmeler });
    });
    kap.append(bosMesaj);

    ara.addEventListener('input', () => {
      const q = trKucuk(ara.value.trim());
      let gorunen = 0;
      grupKayit.forEach(({ kutu, dugmeler }) => {
        let gSayi = 0;
        dugmeler.forEach(({ btn, metin }) => {
          const esles = !q || metin.includes(q);
          btn.hidden = !esles;
          if (esles) gSayi++;
        });
        kutu.hidden = gSayi === 0;
        gorunen += gSayi;
      });
      bosMesaj.hidden = gorunen > 0;
    });
    return kap;
  }
  function turSecici(deger, degisti) {
    const kap = el('div', 'tur-sec'); kap.append(el('span', 'tur-ad', 'İşlem türü:'));
    ['minor', 'major'].forEach(t => { const b = dugme('hap', t === 'minor' ? 'Minör işlem' : 'Majör cerrahi', () => degisti(t)); b.setAttribute('aria-pressed', String(deger === t)); kap.append(b); });
    return kap;
  }

  function oyunBasla(v) { O.vaka = v; O.adim = 1; O.karar = {}; O.kontrol = false; O.tepsi = new Set(); O.ipucu = false; ciz(); govde.scrollIntoView({ block: 'start' }); }

  function hastaKarti(v, kararGoster) {
    const k = el('div', 'hasta');
    k.append(el('p', 'tur', 'Kurgusal hasta'), el('h2', null, `${v.yas ? v.yas + ' yaş · ' : ''}${v.islem}`));
    k.append(el('p', 'kucuk', 'İşlem türü: ' + TUR_AD[v.tur]));
    const ul = el('ul', 'hasta-ilac');
    v.ilac.forEach(id => { const li = el('li', null, ILAC[id].ad); if (kararGoster) li.append(el('span', 'rozet ' + kayit(id, v.tur).karar, KARAR_KISA[kayit(id, v.tur).karar])); ul.append(li); });
    k.append(ul); return k;
  }

  function cizOyun() {
    govde.textContent = '';
    if (O.adim === 0) {
      const kap = el('section', 'kutu');
      kap.append(el('h2', null, 'Bir hasta seçin'), el('p', null, 'Üç adım: sabah kararı, anestezi tepsisi etkileşimleri ve konsültasyon notu. Vakalar kurgusaldır.'));
      const izg = el('div', 'vakalar');
      VAKA.forEach(v => {
        const b = dugme('vaka', null, () => oyunBasla(v));
        b.append(
          el('span', 'vaka-etiket' + (v.tur === 'major' ? ' major' : ''), v.tur === 'major' ? 'Majör cerrahi' : 'Minör işlem'),
          el('strong', null, `${v.yas} yaş · ${v.islem}`),
          el('span', null, v.ilac.map(id => ILAC[id].ad).join(', '))
        );
        izg.append(b);
      });
      const rast = dugme('vaka', null, () => { const hav = karistir(VERI.ilaclar.map(x => x.id)).slice(0, 2 + rastgele(2)); const tur = rastgele(2) === 0 ? 'minor' : 'major'; oyunBasla({ id: 'r', islem: tur === 'minor' ? 'Günübirlik işlem' : 'Majör cerrahi', tur, ilac: hav }); });
      rast.append(el('span', 'vaka-etiket', 'Rastgele'), el('strong', null, 'Rastgele hasta'), el('span', null, 'İki ya da üç ilaç, rastgele işlem'));
      izg.append(rast);
      kap.append(izg);
      const oz = el('details', 'ozel'); oz.append(el('summary', null, 'Kendi ilaç listemi kurayım'));
      const turKap = el('div'); const yenile = () => { turKap.textContent = ''; turKap.append(turSecici(O.ozel.tur, t => { O.ozel.tur = t; yenile(); })); }; yenile();
      const basla = dugme('ana', 'Bu listeyle başla', () => { if (O.ozel.ilac.size) oyunBasla({ id: 'o', islem: O.ozel.tur === 'minor' ? 'Minör işlem' : 'Majör cerrahi', tur: O.ozel.tur, ilac: [...O.ozel.ilac] }); });
      basla.disabled = !O.ozel.ilac.size;
      oz.append(turKap, ilacSecici(O.ozel.ilac, () => { basla.disabled = !O.ozel.ilac.size; }), basla); kap.append(oz);
      govde.append(kap); return;
    }
    const v = O.vaka;
    const adimlar = el('ol', 'adimlar'); ['Sabah kararı', 'Anestezi tepsisi', 'Konsültasyon notu'].forEach((a, i) => { const li = el('li', O.adim === i + 1 ? 'simdi' : O.adim > i + 1 ? 'gecti' : '', a); adimlar.append(li); });
    const bas = el('div', 'oyun-bas'); bas.append(adimlar, dugme('bag', 'Başka hasta', () => { O.adim = 0; ciz(); })); govde.append(bas);
    const alan = el('div', 'iki'); govde.append(alan);

    if (O.adim === 1) {
      alan.append(hastaKarti(v, O.kontrol));
      const sag = el('section', 'kutu'); sag.append(el('h2', null, 'Ameliyat sabahı hangi ilaç ne olacak?'));
      let dogru = 0;
      const kontrolBtn = !O.kontrol ? dugme('ana', 'Kontrol et', () => { O.kontrol = true; ciz(); }) : null;
      v.ilac.forEach(id => {
        const k = kayit(id, v.tur), satir = el('div', 'karar-satir'); satir.append(el('h3', null, ILAC[id].ad));
        const sec = el('div', 'karar-sec');
        const satDugme = [];
        Object.keys(KARAR).forEach(c => {
          const b = dugme('hap', KARAR[c], () => {
            if (O.kontrol) return;
            O.karar[id] = c;
            satDugme.forEach(({ btn, kod }) => btn.setAttribute('aria-pressed', String(kod === c)));
            if (kontrolBtn) kontrolBtn.disabled = v.ilac.some(x => !O.karar[x]);
          });
          b.setAttribute('aria-pressed', String(O.karar[id] === c));
          if (O.kontrol) b.disabled = true;
          sec.append(b);
          satDugme.push({ btn: b, kod: c });
        });
        satir.append(sec);
        if (O.kontrol) { const ok = O.karar[id] === k.karar; if (ok) dogru++; const g = el('p', 'geri ' + (ok ? 'ok' : 'hata')); g.append(el('strong', null, ok ? 'Doğru. ' : `Belgedeki öneri: ${KARAR[k.karar]}. `), k.madde[0]); satir.append(g); }
        sag.append(satir);
      });
      if (!O.kontrol) { kontrolBtn.disabled = v.ilac.some(id => !O.karar[id]); sag.append(kontrolBtn); }
      else { sag.append(el('p', 'sonuc-bas', `${dogru} / ${v.ilac.length} doğru`), dugme('ana', 'Anestezi tepsisine geç', () => { O.adim = 2; ciz(); })); }
      alan.append(sag);
    }

    if (O.adim === 2) {
      const sol = el('div', 'sol'); sol.append(hastaKarti(v, true));
      const esle = aid => { const out = []; v.ilac.forEach(id => (kayit(id, v.tur).tepsi[aid] || []).forEach(e => out.push({ ilac: ILAC[id].ad, tumce: e[1], etiket: e[2], tercih: e[3] }))); return out; };
      const riskliSet = new Set(VERI.tepsi.filter(a => esle(a.id).some(e => !e.tercih)).map(a => a.id));

      const rk = el('div', 'riskler');
      const riskUst = el('div', 'risk-ust');
      const halkaKap = el('div', 'risk-halka-kap');
      const R = 24, C = 2 * Math.PI * R;
      halkaKap.innerHTML = `<svg viewBox="0 0 62 62" aria-hidden="true"><circle class="risk-halka-zemin" cx="31" cy="31" r="${R}"/><circle class="risk-halka-dolgu" id="risk-dolgu" cx="31" cy="31" r="${R}" stroke-dasharray="${C.toFixed(1)}" stroke-dashoffset="${C.toFixed(1)}"/></svg>`;
      const halkaSayi = el('span', 'risk-halka-sayi', `0/${riskliSet.size}`);
      halkaKap.append(halkaSayi);
      const riskBas = el('div');
      const riskSayac = el('p', 'kucuk');
      riskBas.append(el('h3', null, 'Tepside yanan riskler'), riskSayac);
      riskUst.append(halkaKap, riskBas);
      rk.append(riskUst);

      const rs = el('div', 'risk-sira');
      const riskSpan = {};
      VERI.etiketler.forEach(t => { const sp = el('span', 'risk', t); rs.append(sp); riskSpan[t] = sp; });
      rk.append(rs);

      const ipucuBtn = dugme('ipucu-btn', '💡 Riskli ajanları vurgula (öğrenme ipucu)', () => {
        O.ipucu = !O.ipucu;
        ipucuBtn.setAttribute('aria-pressed', String(O.ipucu));
        ipucuBtn.textContent = O.ipucu ? '💡 İpucu açık (kesik çizgili ajanlar)' : '💡 Riskli ajanları vurgula (öğrenme ipucu)';
        tepsiGuncelle();
      });
      ipucuBtn.setAttribute('aria-pressed', String(O.ipucu));
      if (riskliSet.size > 0) rk.append(ipucuBtn);
      sol.append(rk);
      alan.append(sol);

      const sag = el('section', 'kutu'); sag.append(el('h2', null, 'Anestezi tepsisi'), el('p', null, 'Tepsiye ilaç ekleyin. Hastanın psikotropuyla ilgili belgedeki uyarı varsa altta görünür.'));
      const tepsiDugme = {};
      const uy = el('div', 'uyarilar'); uy.setAttribute('aria-live', 'polite');

      function tepsiGuncelle() {
        const etiketler = new Set(); let bulunan = 0;
        O.tepsi.forEach(aid => { const es = esle(aid); if (es.some(e => !e.tercih)) bulunan++; es.forEach(e => { if (!e.tercih) e.etiket.forEach(t => etiketler.add(t)); }); });
        VERI.etiketler.forEach(t => riskSpan[t].classList.toggle('yanik', etiketler.has(t)));
        riskSayac.textContent = `Uyarısı olan ajan: ${bulunan} / ${riskliSet.size} bulundu.`;
        halkaSayi.textContent = `${bulunan}/${riskliSet.size}`;
        const dolgu = document.getElementById('risk-dolgu');
        if (dolgu) {
          const oran = riskliSet.size ? bulunan / riskliSet.size : 1;
          dolgu.style.strokeDashoffset = (C * (1 - oran)).toFixed(1);
        }
        Object.keys(tepsiDugme).forEach(aid => {
          const b = tepsiDugme[aid];
          b.setAttribute('aria-pressed', String(O.tepsi.has(aid)));
          b.classList.toggle('ipucu-risk', O.ipucu && riskliSet.has(aid) && !O.tepsi.has(aid));
        });

        uy.textContent = '';
        if (!O.tepsi.size) uy.append(el('p', 'bos', 'Tepsi boş. Yukarıdan ajan seçerek etkileşimleri görün.'));
        VERI.tepsi.filter(a => O.tepsi.has(a.id)).forEach(a => {
          const es = esle(a.id), blok = el('div', 'uyari-blok'); blok.append(el('h3', null, a.ad));
          if (!es.length) blok.append(el('p', 'bos', 'Bu hastanın ilaçları için belgede bu ajanla ilgili bir uyarı yok.'));
          es.forEach(e => {
            const p = el('p', 'uyari-satir' + (e.tercih ? ' tercih' : '')); p.append(el('strong', null, e.ilac + ': '), e.tumce);
            if (e.tercih) p.append(el('span', 'cip iyi', 'belgenin önerdiği seçenek'));
            e.etiket.forEach(t => { if (!e.tercih) p.append(el('span', 'cip', t)); });
            blok.append(p);
          });
          uy.append(blok);
        });
      }

      const gruplar = []; VERI.tepsi.forEach(a => { if (!gruplar.includes(a.grup)) gruplar.push(a.grup); });
      gruplar.forEach(g => {
        const grupAjan = VERI.tepsi.filter(a => a.grup === g);
        const kutu = el('div', 'grup');
        const h3 = el('h3', null, g); h3.append(el('span', 'grup-sayi', String(grupAjan.length)));
        kutu.append(h3);
        const sira = el('div', 'grup-sira');
        grupAjan.forEach(a => {
          const b = dugme('hap', a.ad, () => {
            O.tepsi.has(a.id) ? O.tepsi.delete(a.id) : O.tepsi.add(a.id);
            tepsiGuncelle();
          });
          tepsiDugme[a.id] = b;
          sira.append(b);
        });
        kutu.append(sira); sag.append(kutu);
      });
      sag.append(uy, dugme('ana', 'Konsültasyon notunu oluştur', () => { O.adim = 3; ciz(); }), dugme('bag', 'Tepsiyi boşalt', () => { O.tepsi.clear(); tepsiGuncelle(); }));
      alan.append(sag);
      tepsiGuncelle();
    }

    if (O.adim === 3) {
      alan.append(hastaKarti(v, true));
      const sag = el('section', 'kutu'); sag.append(el('h2', null, 'Konsültasyon notu'), notKutusu(v.ilac, v.tur), dugme('bag', 'Tepsiye dön', () => { O.adim = 2; ciz(); }), dugme('ana ikinci', 'Yeni hasta', () => { O.adim = 0; ciz(); }));
      alan.append(sag);
    }
  }

  // ── 2. 72 Saat Şeması & 39 İlaç Referansı ──
  const S = { karar: 'hepsi', risk: 'hepsi', ara: '' };
  let semaAraInput = null;

  function cizSema() {
    govde.textContent = '';
    const kap = el('section', 'sema-panel');

    // Etkileşimli 3 Zaman Dilimi Şeridi
    const zaman = el('div', 'zaman-seridi');
    const kutular = [
      { k: 'kes72', saat: 'T − 72 SAAT ÖNCE', baslik: '72 saat önce kes', sayi: `${SAYI_KARAR.kes72} yol · Majör cerrahide Lityum` },
      { k: 'verme', saat: 'OPERASYON SABAHI', baslik: 'O sabah verme', sayi: `${SAYI_KARAR.verme} ilaç · Metilfenidat, Atomoksetin` },
      { k: 'ver', saat: 'OPERASYON GÜNÜ', baslik: 'Ameliyat sabahı sürdür', sayi: `${SAYI_KARAR.ver} yol · Çoğu psikotrop + minörde Lityum` }
    ];
    kutular.forEach(item => {
      const b = dugme('zaman-kart ' + item.k, null, () => {
        S.karar = S.karar === item.k ? 'hepsi' : item.k;
        cizSema();
      });
      b.setAttribute('aria-pressed', String(S.karar === item.k));
      b.append(el('span', 'zaman-saat', item.saat), el('strong', 'zaman-baslik', item.baslik), el('span', 'zaman-sayi', item.sayi));
      zaman.append(b);
    });
    kap.append(zaman);

    // Arama & Karar / Risk Etiketi Süzgeci
    const fk = el('div', 'filtre-kutu');
    const ust = el('div', 'filtre-ust');
    const ara = el('input', 'ilac-ara');
    ara.type = 'search';
    ara.id = 'sema-ara';
    ara.value = S.ara;
    ara.placeholder = 'İlaç, grup, anestezi ajanı veya risk ara (ör. lityum, tramadol, QT)…';
    ara.setAttribute('aria-label', '72 saat şemasında ara');
    semaAraInput = ara;
    const sayac = el('span', 'sonuc-sayac');
    ust.append(ara, sayac);
    fk.append(ust);

    const kararSerit = el('div', 'etiket-serit');
    [
      { k: 'hepsi', ad: `Tümü (${TUM_YOLLAR.length})` },
      { k: 'kes72', ad: `72 saat önce kes (${SAYI_KARAR.kes72})` },
      { k: 'verme', ad: `O sabah verme (${SAYI_KARAR.verme})` },
      { k: 'ver', ad: `Sürdür (${SAYI_KARAR.ver})` }
    ].forEach(f => {
      const b = dugme('filtre-hap', f.ad, () => { S.karar = f.k; cizSema(); });
      b.setAttribute('aria-pressed', String(S.karar === f.k));
      kararSerit.append(b);
    });
    fk.append(kararSerit);

    const riskSerit = el('div', 'etiket-serit');
    const tumRisk = dugme('filtre-hap risk-filtre', 'Tüm risk etiketleri', () => { S.risk = 'hepsi'; cizSema(); });
    tumRisk.setAttribute('aria-pressed', String(S.risk === 'hepsi'));
    riskSerit.append(tumRisk);
    VERI.etiketler.forEach(et => {
      const n = TUM_YOLLAR.filter(y => y.etiketSet.has(et)).length;
      if (!n) return;
      const b = dugme('filtre-hap risk-filtre', `${et} (${n})`, () => { S.risk = S.risk === et ? 'hepsi' : et; cizSema(); });
      b.setAttribute('aria-pressed', String(S.risk === et));
      riskSerit.append(b);
    });
    fk.append(riskSerit);
    kap.append(fk);

    // Nota eklenenler şeridi
    const cagri = el('div', 'not-cagri');
    const cagriYazi = el('strong');
    const cagriGit = dugme('ana', 'Not üreticide aç →', () => sekmeAc('not'));
    cagri.append(cagriYazi, cagriGit);
    const cagriGuncelle = () => {
      cagri.hidden = N.ilac.size === 0;
      if (N.ilac.size) cagriYazi.textContent = `Not üreticide ${N.ilac.size} ilaç seçili: ${[...N.ilac].map(id => ILAC[id].ad).join(', ')}`;
    };
    cagriGuncelle();
    kap.append(cagri);

    const izg = el('div', 'ref-izgara');
    kap.append(izg);
    govde.append(kap);

    function listeYaz() {
      const q = trKucuk(S.ara.trim());
      const sirali = TUM_YOLLAR.filter(y => {
        if (S.karar !== 'hepsi' && y.karar !== S.karar) return false;
        if (S.risk !== 'hepsi' && !y.etiketSet.has(S.risk)) return false;
        if (q && !y.araMetin.includes(q)) return false;
        return true;
      }).sort((a, b) => {
        const oncelik = { kes72: 0, verme: 1, ver: 2 };
        return (oncelik[a.karar] - oncelik[b.karar]) || a.ad.localeCompare(b.ad, 'tr');
      });

      sayac.textContent = `${sirali.length} / ${TUM_YOLLAR.length} kayıt`;
      izg.textContent = '';
      if (!sirali.length) {
        izg.append(el('p', 'bos', 'Bu süzgeçle eşleşen ilaç bulunamadı.'));
        return;
      }

      sirali.forEach(y => {
        const kart = el('article', 'ref-kart ' + y.karar);
        const u = el('div', 'ref-ust');
        const bas = el('div');
        bas.append(el('div', 'ref-ad', y.ad), el('div', 'ref-grup', y.grup));
        u.append(bas, el('span', 'rozet ' + y.karar, KARAR_KISA[y.karar]));
        kart.append(u, el('p', 'ref-ozet', y.madde[0]));

        if (y.etiketSet.size) {
          const ets = el('div', 'ref-etiketler');
          y.etiketSet.forEach(t => ets.append(el('span', 'ref-risk-cip', t)));
          kart.append(ets);
        }

        const det = el('details', 'ref-detay');
        det.append(el('summary', null, `Tam öneri metni (${y.madde.length} madde)${y.ajanlar.length ? ' · ' + y.ajanlar.length + ' tepsi ajanı' : ''}`));
        const ul = el('ul');
        y.madde.forEach(m => ul.append(el('li', null, m)));
        det.append(ul);
        if (y.ajanlar.length) {
          const aj = el('div', 'ref-tepsi-satir');
          y.ajanlar.forEach(a => aj.append(el('span', 'ref-ajan' + (a.tercih ? ' tercih' : ''), (a.tercih ? '✓ ' : '⚠ ') + a.ad)));
          det.append(aj);
        }
        kart.append(det);

        const alt = el('div', 'ref-alt');
        const ekleBtn = dugme('nota-ekle', N.ilac.has(y.id) ? '✓ Not üreticide' : '+ Not üreticiye ekle', () => {
          if (N.ilac.has(y.id)) N.ilac.delete(y.id);
          else {
            N.ilac.add(y.id);
            if (y.tur) N.tur = y.tur;
          }
          notSayacGuncelle();
          cagriGuncelle();
          // aynı ilacın tüm kartlarını güncelle (lityum minör/majör)
          document.querySelectorAll('.nota-ekle').forEach(btn => {
            const on = N.ilac.has(btn.dataset.ilacId);
            btn.setAttribute('aria-pressed', String(on));
            btn.textContent = on ? '✓ Not üreticide' : '+ Not üreticiye ekle';
          });
        });
        ekleBtn.dataset.ilacId = y.id;
        ekleBtn.setAttribute('aria-pressed', String(N.ilac.has(y.id)));
        const farmaBag = el('a', 'farma-bag', 'Farmakoloji ↗');
        farmaBag.href = 'https://hypothermia15.github.io/psikofarmarehber/#/ilac/' + encodeURIComponent(y.id);
        farmaBag.target = '_blank';
        farmaBag.rel = 'noopener';
        farmaBag.title = y.ad + ' — Psikofarmakoloji Rehberi monografisi (yarı ömür, CYP450, pediatrik onay)';
        alt.append(ekleBtn, farmaBag);
        kart.append(alt);
        izg.append(kart);
      });
    }

    ara.addEventListener('input', () => { S.ara = ara.value; listeYaz(); });
    listeYaz();
  }

  // ── 3. Hızlı tur ──
  const H = { kart: [], i: 0, dogru: 0, seri: 0, enIyiSeri: 0, yanlis: [], cevap: null, t0: 0, sure: 0, bitti: false, ileriBtn: null };
  function hizliBasla() {
    const kartlar = [];
    VERI.ilaclar.forEach(x => { if (x.islemeGore) ['minor', 'major'].forEach(t => kartlar.push({ ad: `${x.ad} (${t === 'minor' ? 'minör işlem' : 'majör cerrahi'})`, k: x.islemeGore[t] })); else kartlar.push({ ad: x.ad, k: x }); });
    H.kart = karistir(kartlar); H.i = 0; H.dogru = 0; H.seri = 0; H.enIyiSeri = 0; H.yanlis = []; H.cevap = null; H.t0 = Date.now(); H.bitti = false; H.ileriBtn = null; ciz();
  }
  function hizliCevap(c) {
    if (H.cevap || H.bitti) return;
    const k = H.kart[H.i]; H.cevap = c;
    if (c === k.k.karar) { H.dogru++; H.seri++; if (H.seri > H.enIyiSeri) H.enIyiSeri = H.seri; }
    else { H.seri = 0; H.yanlis.push(k); }
    ciz();
  }
  function hizliIleri() { if (!H.cevap) return; H.i++; H.cevap = null; H.ileriBtn = null; if (H.i >= H.kart.length) { H.bitti = true; H.sure = Math.round((Date.now() - H.t0) / 1000); } ciz(); }
  function cizHizli() {
    govde.textContent = ''; H.ileriBtn = null; const kap = el('section', 'kutu hizli');
    if (!H.kart.length) { kap.append(el('h2', null, 'Sürdür mü, kes mi?'), el('p', null, `${VERI.ilaclar.length + 1} kart. Her ilaç için ameliyat sabahı kararını verin. Klavye: 1, 2, 3 ve Enter.`), dugme('ana', 'Başla', hizliBasla)); govde.append(kap); return; }
    if (H.bitti) {
      kap.append(el('p', 'tur', 'Bitti'), el('h2', null, `${H.dogru} / ${H.kart.length} doğru · ${H.sure} sn`), el('p', 'kucuk', `En uzun doğru seri: ${H.enIyiSeri}`));
      if (H.yanlis.length) { kap.append(el('h3', null, 'Yeniden bakılacaklar')); const ul = el('ul', 'yanlislar'); H.yanlis.forEach(k => { const li = el('li'); li.append(el('strong', null, `${k.ad}: ${KARAR_KISA[k.k.karar]}. `), k.k.madde[0]); ul.append(li); }); kap.append(ul); }
      else kap.append(el('p', null, 'Hepsi doğru.'));
      kap.append(el('p', 'ders', 'Ana ilke: psikotrop ilaçların büyük çoğunluğu operasyon günü dahil sürdürülür. Belgedeki istisnalar: majör cerrahide lityum, operasyon günü metilfenidat ve atomoksetin.'), dugme('ana', 'Yeniden oyna', hizliBasla));
      govde.append(kap); return;
    }
    const k = H.kart[H.i];
    const ray = el('div', 'hizli-ray'); const dolgu = el('div', 'hizli-dolgu');
    dolgu.style.width = (((H.i + (H.cevap ? 1 : 0)) / H.kart.length) * 100).toFixed(1) + '%';
    ray.append(dolgu); kap.append(ray);

    const meta = el('div', 'hizli-meta');
    meta.append(el('p', 'tur', `Kart ${H.i + 1} / ${H.kart.length} · ${H.dogru} doğru`));
    if (H.seri >= 2) meta.append(el('span', 'seri-hap', `Seri: ${H.seri}`));
    kap.append(meta, el('h2', 'kart-ad', k.ad));

    const sec = el('div', 'karar-sec buyuk');
    Object.keys(KARAR_KISA).forEach((c, n) => { const b = dugme('hap', `${n + 1} · ${KARAR_KISA[c]}`, () => hizliCevap(c)); if (H.cevap) { b.disabled = true; if (c === k.k.karar) b.classList.add('dogru'); else if (c === H.cevap) b.classList.add('yanlis'); } sec.append(b); });
    kap.append(sec);
    if (H.cevap) { const ok = H.cevap === k.k.karar, g = el('p', 'geri ' + (ok ? 'ok' : 'hata')); g.append(el('strong', null, ok ? 'Doğru. ' : 'Yanlış. '), k.k.madde[0]); const ileri = dugme('ana', H.i + 1 < H.kart.length ? 'Sonraki' : 'Sonucu gör', hizliIleri); H.ileriBtn = ileri; kap.append(g, ileri); govde.append(kap); ileri.focus(); return; }
    govde.append(kap);
  }

  // ── 4. Not üretici ──
  const HIZLI_SABLONLAR = [
    { ad: 'Pediatrik DEHB + SSRI', ilaclar: ['metilfenidat', 'sertralin'], tur: 'minor' },
    { ad: 'Bipolar Majör Cerrahi', ilaclar: ['lityum', 'ketiapin'], tur: 'major' },
    { ad: 'Dirençli Psikoz', ilaclar: ['klozapin', 'valproat'], tur: 'major' },
    { ad: 'DEHB Polifarmasi', ilaclar: ['atomoksetin', 'guanfasin', 'risperidon'], tur: 'minor' }
  ];
  function cizNot() {
    govde.textContent = ''; const alan = el('div', 'iki'); govde.append(alan);
    const sol = el('section', 'kutu'); sol.append(el('h2', null, 'İlaçları seçin'));
    const sablonBar = el('div', 'sablon-serit');
    sablonBar.append(el('span', 'sablon-etiket', 'Hızlı şablonlar:'));
    HIZLI_SABLONLAR.forEach(s => {
      const sb = dugme('filtre-hap', s.ad, () => {
        N.ilac.clear();
        s.ilaclar.forEach(id => N.ilac.add(id));
        if (s.tur) N.tur = s.tur;
        cizNot();
      });
      sablonBar.append(sb);
    });
    const turKap = el('div'), sag = el('section', 'kutu');
    const yaz = () => {
      notSayacGuncelle();
      turKap.textContent = ''; turKap.append(turSecici(N.tur, t => { N.tur = t; yaz(); }));
      sag.textContent = ''; sag.append(el('h2', null, 'Konsültasyon notu'));
      if (!N.ilac.size) sag.append(el('p', 'bos', 'Not, ilaç seçtikçe burada oluşur. Üstteki hızlı şablonlardan birini seçebilir veya 72 saat şeması sekmesinden ilaç ekleyebilirsiniz.'));
      else sag.append(notKutusu([...N.ilac], N.tur));
    };
    sol.append(sablonBar, turKap, el('p', 'kucuk', 'İşlem türü yalnızca lityum önerisini değiştirir.'), ilacSecici(N.ilac, yaz), dugme('bag', 'Seçimi temizle', () => { N.ilac.clear(); cizNot(); }));
    alan.append(sol, sag); yaz();
  }

  // ── Sekmeler ve Klavye Kısayolları ──
  let sekme = 'oyun';
  function ciz() {
    if (sekme === 'oyun') cizOyun();
    else if (sekme === 'sema') cizSema();
    else if (sekme === 'hizli') cizHizli();
    else cizNot();
  }
  function sekmeAc(hedef, odakAra) {
    sekme = hedef;
    document.querySelectorAll('.sekme button').forEach(x => x.setAttribute('aria-pressed', String(x.dataset.sekme === hedef)));
    try { history.replaceState(null, '', '#' + sekme); } catch (e) {}
    ciz();
    if (odakAra && semaAraInput) {
      requestAnimationFrame(() => { semaAraInput.focus(); semaAraInput.select(); });
    }
  }

  // Hero özet hapları (tıklayınca 72 saat şemasına ilgili süzgeçle atlar)
  (function heroOzetKur() {
    const kap = $('hero-ozet');
    if (!kap) return;
    [
      { k: 'ver', yazi: `${SAYI_KARAR.ver} yol · Ameliyat sabahı sürdür` },
      { k: 'verme', yazi: `${SAYI_KARAR.verme} ilaç · O sabah verme` },
      { k: 'kes72', yazi: `${SAYI_KARAR.kes72} yol · 72 saat önce kes (Lityum majör)` }
    ].forEach(item => {
      const b = dugme('hero-hap ' + item.k, item.yazi, () => {
        S.karar = item.k; S.risk = 'hepsi'; S.ara = '';
        sekmeAc('sema');
        govde.scrollIntoView({ behavior: 'smooth', block: 'start' });
      });
      kap.append(b);
    });
  })();

  const hizliAraBtn = $('hizli-ara-btn');
  if (hizliAraBtn) hizliAraBtn.addEventListener('click', () => sekmeAc('sema', true));

  document.querySelectorAll('.sekme button').forEach(b => b.addEventListener('click', () => sekmeAc(b.dataset.sekme)));

  document.addEventListener('keydown', e => {
    const tag = (e.target && e.target.tagName) || '';
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
      e.preventDefault();
      sekmeAc('sema', true);
      return;
    }
    if (e.key === '/' && !e.ctrlKey && !e.metaKey && !e.altKey && tag !== 'INPUT' && tag !== 'TEXTAREA' && tag !== 'SELECT') {
      e.preventDefault();
      sekmeAc('sema', true);
      return;
    }
    if (sekme !== 'hizli' || !H.kart.length || H.bitti) return;
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
    if (!H.cevap) {
      const c = { 1: 'ver', 2: 'verme', 3: 'kes72' }[e.key];
      if (c) { e.preventDefault(); hizliCevap(c); }
    } else if (e.key === 'Enter' && document.activeElement !== H.ileriBtn) {
      e.preventDefault(); hizliIleri();
    }
  });

  VERI.notlar.forEach(n => $('notlar').append(el('li', null, n)));
  {
    const p = $('kaynak'), a = el('a', null, 'doi:' + VERI.kaynak.doi);
    a.href = 'https://doi.org/' + VERI.kaynak.doi; a.target = '_blank'; a.rel = 'noopener';
    p.append(VERI.kaynak.tam + ' ', a);
    const eko = el('div', 'eko-serit');
    const e1 = el('a', 'eko-bag', '🧠 ÇRS Soru Bankası · K-L & Perioperatif Panosu ↗');
    e1.href = 'https://hypothermia15.github.io/crs-soru-bankasi/#pano/kl_uyku-8'; e1.target = '_blank'; e1.rel = 'noopener';
    const e2 = el('a', 'eko-bag', '💊 Psikofarmakoloji Rehberi (Yarı Ömür & CYP450) ↗');
    e2.href = 'https://hypothermia15.github.io/psikofarmarehber/'; e2.target = '_blank'; e2.rel = 'noopener';
    eko.append(e1, e2);
    p.insertAdjacentElement('afterend', eko);
  }
  const ilk = (location.hash || '').slice(1);
  if (['oyun', 'sema', 'hizli', 'not'].includes(ilk)) {
    sekme = ilk;
    document.querySelectorAll('.sekme button').forEach(x => x.setAttribute('aria-pressed', String(x.dataset.sekme === ilk)));
  }
  window.addEventListener('hashchange', () => {
    const h = (location.hash || '').slice(1);
    if (['oyun', 'sema', 'hizli', 'not'].includes(h) && h !== sekme) {
      sekme = h;
      document.querySelectorAll('.sekme button').forEach(x => x.setAttribute('aria-pressed', String(x.dataset.sekme === h)));
      ciz();
    }
  });
  notSayacGuncelle();
  ciz();
})();

/* 12 Aralık 2026 lansmanına dek GitHub Pages üzerinde ← Rehberler bağlantısını GitHub giriş vitrinine yönlendir */
(function(){if(typeof location==="undefined"||!location.hostname.endsWith("github.io"))return;if(Date.now()>=Date.parse("2026-12-12T00:00:00+03:00"))return;var fn=function(){document.querySelectorAll('a[href*="miracbarisusta.com/rehberler"]').forEach(function(a){a.href="https://github.com/hypothermia15#rehberler";});};if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",fn);else fn();})();
