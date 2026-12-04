// Public rescue report (ihbar): anyone can tell the shelter about an animal that needs help.
// No distance limit: people are told where the shelter works, and a report from another city
// gets a gentle warning but can still be sent.
import { useState } from 'react';
import { Link, useOutletContext } from 'react-router-dom';
import { api } from '../../api/client.js';
import { prettyPhone, internationalPhone } from '../../utils/publicText.js';
import s from './public.module.css';

const SPECIES = ['Köpek', 'Kedi', 'Başka'];

// Compare city names the way people type them ("izmir", "İZMİR ")
const sameText = (a, b) => (a || '').trim().toLocaleLowerCase('tr') === (b || '').trim().toLocaleLowerCase('tr');

export default function RescueReportPage() {
  const site = useOutletContext();
  if (!site) return <section className={s.section}><p>Yükleniyor… 🐾</p></section>;

  if (!site.showRescueForm) {
    return (
      <section className={s.section}>
        <div className={s.emptyBox}>
          <span aria-hidden="true">📞</span>
          <strong>İhbarları telefonla alıyoruz</strong>
          {site.phone && <p>Lütfen bizi arayın: <a href={`tel:+${internationalPhone(site.phone)}`}>{prettyPhone(site.phone)}</a></p>}
        </div>
      </section>
    );
  }
  return <ReportForm site={site} />;
}

function ReportForm({ site }) {
  const [form, setForm] = useState({
    city: site.city || '', district: site.district || '', location: '', species: 'Köpek', urgent: false,
    description: '', fullName: '', phone: '', consent: false,
  });
  const [coords, setCoords] = useState(null);
  const [locating, setLocating] = useState(false);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);

  const set = (key) => (value) => { setError(''); setForm((f) => ({ ...f, [key]: value })); };
  const area = [site.district, site.city].filter(Boolean).join(', ');
  const outsideArea = site.city && form.city.trim().length > 1 && !sameText(form.city, site.city);
  const phoneLink = site.phone && <a href={`tel:+${internationalPhone(site.phone)}`}>{prettyPhone(site.phone)}</a>;

  // Optional: the browser asks the person, nothing is sent without their permission
  function addMyLocation() {
    if (!navigator.geolocation) { setError('Tarayıcınız konum paylaşmayı desteklemiyor. Adresi yazmanız yeterli.'); return; }
    setLocating(true);
    setError('');
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setCoords({ latitude: Number(pos.coords.latitude.toFixed(6)), longitude: Number(pos.coords.longitude.toFixed(6)) });
        setLocating(false);
      },
      () => { setError('Konum alınamadı. Adresi yazmanız yeterli.'); setLocating(false); },
      { enableHighAccuracy: true, timeout: 15000 },
    );
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setBusy(true);
    setError('');
    try {
      await api.post('/public/rescue-reports', {
        ...form, species: form.species === 'Başka' ? null : form.species, ...(coords || {}),
      });
      setSent(true);
      window.scrollTo(0, 0);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  if (sent) {
    return (
      <section className={s.section}>
        <div className={s.sentBox} role="status">
          <span aria-hidden="true">💚</span>
          <strong>İhbarınız bize ulaştı!</strong>
          <p>Gönüllülerimiz bakıp gerekirse sizi arayacak. Yardım ettiğiniz için teşekkürler!</p>
          {form.urgent && phoneLink && <p>Hayvanın hayati tehlikesi varsa lütfen bizi hemen arayın: {phoneLink}</p>}
        </div>
      </section>
    );
  }

  return (
    <section className={s.section}>
      <h1>Yardıma ihtiyacı olan bir hayvan mı gördünüz?</h1>
      <p className={s.sectionLead}>
        {area ? `${area} ve çevresinde çalışıyoruz. ` : ''}
        Formu doldurun, gönüllülerimiz bakıp size dönsün.
        {phoneLink && <> Çok acil durumlarda lütfen arayın: {phoneLink}</>}
      </p>

      <form className={s.form} onSubmit={handleSubmit} noValidate>
        <div className={s.twoFields}>
          <label>İl
            <input value={form.city} onChange={(e) => set('city')(e.target.value)} autoComplete="address-level1" />
          </label>
          <label>İlçe
            <input value={form.district} onChange={(e) => set('district')(e.target.value)} autoComplete="address-level2" />
          </label>
        </div>
        {outsideArea && (
          <p className={s.warnBox} role="status">
            Bu yer bizim çalıştığımız bölgenin ({site.city}) dışında. Yine de gönderebilirsiniz, ama oradaki
            belediyenin veteriner işleri müdürlüğünü ya da bir yerel derneği aramanız daha hızlı olur.
          </p>
        )}
        <label>Hayvan tam olarak nerede?
          <textarea rows={2} value={form.location} onChange={(e) => set('location')(e.target.value)}
            placeholder="Örnek: Atatürk Parkı'nın arkası, otobüs durağının yanı" />
        </label>
        <div>
          <button type="button" className={s.chipOff} onClick={addMyLocation} disabled={locating}>
            {locating ? 'Konum alınıyor…' : coords ? '✓ Konumunuz eklendi' : '📍 Konumumu ekle (isteğe bağlı)'}
          </button>
        </div>

        <div className={s.chipField}><span>Hangi hayvan?</span>
          <div className={s.chips}>
            {SPECIES.map((sp) => (
              <button key={sp} type="button" aria-pressed={form.species === sp}
                className={form.species === sp ? s.chipOn : s.chipOff} onClick={() => set('species')(sp)}>{sp}</button>
            ))}
          </div>
        </div>
        <div className={s.chipField}><span>Yaralı ya da hayati tehlikesi var mı?</span>
          <div className={s.chips}>
            {[['Evet, acil', true], ['Hayır', false]].map(([label, value]) => (
              <button key={label} type="button" aria-pressed={form.urgent === value}
                className={form.urgent === value ? s.chipOn : s.chipOff} onClick={() => set('urgent')(value)}>{label}</button>
            ))}
          </div>
        </div>
        <label>Ne gördünüz? (isteğe bağlı)
          <textarea rows={3} value={form.description} onChange={(e) => set('description')(e.target.value)}
            placeholder="Örnek: Arka bacağını kullanamıyor, iki gündür aynı yerde" />
        </label>

        <label>Adınız soyadınız
          <input value={form.fullName} onChange={(e) => set('fullName')(e.target.value)} autoComplete="name" />
        </label>
        <label>Telefonunuz
          <input type="tel" value={form.phone} onChange={(e) => set('phone')(e.target.value)} autoComplete="tel" placeholder="05xx xxx xx xx" />
        </label>
        <label className={s.check}>
          <input type="checkbox" checked={form.consent} onChange={(e) => set('consent')(e.target.checked)} />
          <span><Link to="/aydinlatma-metni" target="_blank">Aydınlatma metnini</Link> okudum ve anladım.</span>
        </label>
        {error && <p className={s.formError} role="alert">{error}</p>}
        <button type="submit" className={s.primaryBtn} disabled={busy}>{busy ? 'Gönderiliyor…' : 'İhbarı gönder 🐾'}</button>
      </form>
    </section>
  );
}
