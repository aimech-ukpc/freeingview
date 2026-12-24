// "A mı B mi?" serisi bölümleri (23 Aralık, Utku: "Seri yapalım", Salı ve Pazar). Aynı iki karakter: A (kulaklıklı, hep limite/zahmete takılır), B (sarı bereli, Gogili'ye tek cümle yazar).
// Her bölüm aynı kurgu: kanca (A'nın derdi ilk karede) → "Aynı yer, iki kişi" (A/B balonları) → A uğraşır → B tek cümle yazar, yapay zekâ yapar → B keyfine döner → "Sen hangisisin?" → Gogili.
// Özellik kuralı: B'nin istediği şey uygulamada olmalı. otobus bölümündeki "kesişime alarm kur" Utku'nun isteğiyle duruyor; o özellik gelene kadar sıraya girmez (AB_SIRA'da yok).
export const AB = {
  otobus: { yer: 'otobus', a: 'limit', b: 'trend', relax: 'muzik', q: ['Yükselen trendi çiz,', 'kesişime alarm kur'], toast: 'Kesişim alarmı kuruldu', lines: [
    ['Bu uyarıyı tanıyor musun?', 'Bu <b>uyarıyı</b> tanıyor musun?'],
    ['Aynı otobüs, iki yolcu.', 'Aynı otobüs. <b>İki yolcu.</b>'],
    ['Biri çizerken limite takıldı. Fiyat geldi, geçti.', 'Biri çizerken <b>limite takıldı.</b>'],
    ['Öteki, tek cümle yazdı: Yükselen trendi çiz, kesişime alarm kur.', 'Öteki <b>tek cümle</b> yazdı.'],
    ['Sonra telefonu kapattı, müziğine döndü.', 'Telefonu kapattı. <b>Müziğine döndü.</b>'],
    ['Sen hangi koltuktasın?', 'Sen hangi koltuktasın? <b>A</b> mı, <b>B</b> mi?']],
    tt: 'Bu uyarıyı tanıyor musun? Aynı otobüs, iki yolcu.', ask: 'Sen hangi koltuktasın, A mı B mi? Yorumlara yaz.', tags: '#kripto #yapayzeka #trader #grafik #otobüs' },
  kafe: { yer: 'kafe', a: 'kod', b: 'rsi', relax: 'kahve', q: ['RSI ekle,', '70 ve 30\'u göster'], toast: 'RSI eklendi', lines: [
    ['Kahven soğuyana kadar formül mü yazıyorsun?', 'Kahven soğuyana kadar <b>formül</b> mü yazıyorsun?'],
    ['Aynı kafe, iki masa.', 'Aynı kafe. <b>İki masa.</b>'],
    ['Biri RSI formülüyle boğuştu. Kahvesi buz gibi oldu.', 'Biri <b>formülle</b> boğuştu.'],
    ['Öteki, tek cümle yazdı: RSI ekle, yetmiş ve otuzu göster.', 'Öteki <b>tek cümle</b> yazdı.'],
    ['Sonra telefonu bıraktı, kahvesinin tadını çıkardı.', 'Telefonu bıraktı. <b>Kahvesine döndü.</b>'],
    ['Sen hangi masadasın?', 'Sen hangi masadasın? <b>A</b> mı, <b>B</b> mi?']],
    tt: 'Kahven soğuyana kadar formül mü yazıyorsun? Aynı kafe, iki masa.', ask: 'Sen hangi masadasın, A mı B mi? Yorumlara yaz.', tags: '#kripto #yapayzeka #rsi #grafik #kafe' },
  gece: { yer: 'gece', a: 'bekle', b: 'alarm', relax: 'uyku', q: ['Bitcoin 100 bine', 'gelince haber ver'], toast: 'Alarm kuruldu: 100.000', lines: [
    ['Saat üç. Hâlâ fiyatı mı bekliyorsun?', 'Saat 3. Hâlâ <b>fiyatı</b> mı bekliyorsun?'],
    ['Aynı apartman, iki pencere.', 'Aynı apartman. <b>İki pencere.</b>'],
    ['Biri sabaha kadar ekrana baktı. Gözleri kıpkırmızı.', 'Biri sabaha kadar <b>ekrana baktı.</b>'],
    ['Öteki, tek cümle yazdı: Bitcoin yüz bine gelince haber ver.', 'Öteki <b>tek cümle</b> yazdı.'],
    ['Sonra uyudu. Fiyat gelince telefon onu uyandırır.', 'Sonra uyudu. <b>Telefon haber verir.</b>'],
    ['Sen hangi penceredesin?', 'Sen hangi penceredesin? <b>A</b> mı, <b>B</b> mi?']],
    tt: 'Saat 3. Hâlâ fiyatı mı bekliyorsun? Aynı apartman, iki pencere.', ask: 'Sen hangi penceredesin, A mı B mi? Yorumlara yaz.', tags: '#kripto #yapayzeka #bitcoin #alarm #gece' },
  ofis: { yer: 'ofis', a: 'say', b: 'hacim', relax: 'toplanti', q: ['Hacim iki katına', 'çıkınca işaretle'], toast: 'Hacim patlamaları işaretli', lines: [
    ['Toplantıda gizlice grafiğe bakan sen misin?', 'Toplantıda gizlice <b>grafiğe</b> bakan sen misin?'],
    ['Aynı toplantı, iki kişi.', 'Aynı toplantı. <b>İki kişi.</b>'],
    ['Biri hacim mumlarını tek tek saydı. Patron fark etti.', 'Biri mumları <b>tek tek saydı.</b>'],
    ['Öteki, tek cümle yazdı: Hacim iki katına çıkınca işaretle.', 'Öteki <b>tek cümle</b> yazdı.'],
    ['Sonra telefonu kapattı, toplantıya döndü.', 'Telefonu kapattı. <b>Toplantıya döndü.</b>'],
    ['Sen hangi sandalyedesin?', 'Sen hangi sandalyedesin? <b>A</b> mı, <b>B</b> mi?']],
    tt: 'Toplantıda gizlice grafiğe bakan sen misin? Aynı toplantı, iki kişi.', ask: 'Sen hangi sandalyedesin, A mı B mi? Yorumlara yaz.', tags: '#kripto #yapayzeka #hacim #grafik #ofis' },
  dugun: { yer: 'dugun', a: 'limit', b: 'destek', relax: 'halay', q: ['Destek ve', 'direnci çiz'], toast: 'Seviyeler çizildi', lines: [
    ['Düğünde bile grafiğe mi bakıyorsun?', 'Düğünde bile <b>grafiğe</b> mi bakıyorsun?'],
    ['Aynı düğün, iki misafir.', 'Aynı düğün. <b>İki misafir.</b>'],
    ['Biri köşede çizgi çekti, limite takıldı.', 'Biri köşede <b>limite takıldı.</b>'],
    ['Öteki, tek cümle yazdı: Destek ve direnci çiz.', 'Öteki <b>tek cümle</b> yazdı.'],
    ['Sonra telefonu cebine koydu, halaya kalktı.', 'Telefonu cebine koydu. <b>Halaya kalktı.</b>'],
    ['Sen hangi masadasın?', 'Sen hangi masadasın? <b>A</b> mı, <b>B</b> mi?']],
    tt: 'Düğünde bile grafiğe mi bakıyorsun? Aynı düğün, iki misafir.', ask: 'Sen hangi masadasın, A mı B mi? Yorumlara yaz.', tags: '#kripto #yapayzeka #düğün #grafik #trader' },
};
export const AB_SON = ['Gogili. Çizim sınırsız ve ücretsiz.', ''];

/* "Grafikle konuş" karakterli (23 Aralık, Utku: "Diğer konular için de tasarım dili bu olsun", ilk tür "Grafikle konuş").
   Tek karakter (B, sarı bereli) gündelik bir yerde; kurgu: kanca → grafiğe tek cümle yazar → yapay zekâ yapar → hayatına döner (sonuç gelir) → "Sen grafiğe ne yazardın?" → Gogili.
   Kimlik konus sırasındaki içerikle aynı (kalarm...), böylece günlük akışta o gün bu üretici çalışır. */
export const KONUS = {
  kalarm: { solo: true, yer: 'mutfak', b: 'alarmEth', q: ['ETH 4.000\'e gelince', 'haber ver'], toast: 'Alarm kuruldu: 4.000', notif: 'ETH 4.000 seviyesine geldi', lines: [
    ['Tava yanıyor, sen hâlâ grafiğe mi bakıyorsun?', 'Tava yanıyor, sen hâlâ <b>grafiğe</b> mi bakıyorsun?'],
    ['Grafiğe tek cümle yazdı: Ethereum dört bine gelince haber ver.', 'Grafiğe <b>tek cümle</b> yazdı.'],
    ['Yapay zekâ seviyeyi grafiğe çizdi, alarmı kurdu.', 'Yapay zekâ <b>çizdi, alarmı kurdu.</b>'],
    ['O yemeğine döndü. Fiyat gelince telefon haber verdi.', 'O yemeğine döndü. <b>Telefon haber verdi.</b>'],
    ['Sen grafiğe ne yazardın?', 'Sen grafiğe <b>ne yazardın?</b>']],
    son: ['Grafikle konuş. Gogili. Çizim sınırsız ve ücretsiz.', ''],
    tt: 'Tava yanıyor, sen hâlâ grafiğe mi bakıyorsun? Grafikle konuş: tek cümle yaz, yapay zekâ alarmı kursun.', ask: 'Sen grafiğe ne yazardın? Yorumlara yaz.', tags: '#yapayzeka #kripto #alarm #grafik #mutfak' },
};
