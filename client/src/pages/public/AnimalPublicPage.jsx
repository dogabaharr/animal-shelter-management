// One animal on the public site + the adoption application form
import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { api } from '../../api/client.js';
import { useApi } from '../../hooks/useApi.js';
import { displayName, facts, speciesEmoji } from '../../utils/publicText.js';
import s from './public.module.css';

export default function AnimalPublicPage() {
  const { id } = useParams();
  const { data: animal, error } = useApi(`/public/animals/${id}`);
  const [photoIndex, setPhotoIndex] = useState(0);

  if (error) {
    return (
      <section className={s.section}>
        <div className={s.emptyBox}>
          <span aria-hidden="true">🏡</span>
          <strong>{error}</strong>
          <p>Belki de yuvasını buldu! Diğer dostlarımıza göz atabilirsin.</p>
          <a href="/#yuva-arayanlar" className={s.primaryBtn}>Yuva arayanlara dön</a>
        </div>
      </section>
    );
  }
  if (!animal) return <section className={s.section}><p>Yükleniyor… 🐾</p></section>;

  const name = displayName(animal);
  return (
    <section className={s.section}>
      <a href="/#yuva-arayanlar" className={s.backLink}>‹ Tüm dostlarımız</a>
      <div className={s.detail}>
        <div>
          <div className={`${s.detailPhoto} ${s.tintYellow}`}>
            {animal.photos[photoIndex]
              ? <img src={animal.photos[photoIndex]} alt={name} />
              : <span aria-hidden="true">{speciesEmoji(animal.species)}</span>}
          </div>
          {animal.photos.length > 1 && (
            <div className={s.thumbRow}>
              {animal.photos.map((p, i) => (
                <button key={p} type="button" onClick={() => setPhotoIndex(i)} aria-label={`${i + 1}. fotoğraf`}
                  className={i === photoIndex ? s.thumbOn : s.thumbOff}>
                  <img src={p} alt="" />
                </button>
              ))}
            </div>
          )}
        </div>
        <div className={s.detailText}>
          <h1>Merhaba, ben {name}! {speciesEmoji(animal.species)}</h1>
          <div className={s.facts}>{facts(animal).map((f) => <span key={f}>{f}</span>)}</div>
          <p className={s.about}>{animal.public_description || 'Henüz kendimi tanıtamadım ama tanışınca çok seveceğine eminim! 💛'}</p>
          <ApplicationForm animal={animal} name={name} />
        </div>
      </div>
    </section>
  );
}

function ApplicationForm({ animal, name }) {
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [about, setAbout] = useState('');
  const [consent, setConsent] = useState(false);
  const [error, setError] = useState('');
  const [sent, setSent] = useState(false);
  const [busy, setBusy] = useState(false);

  async function handleSubmit(event) {
    event.preventDefault();
    setBusy(true);
    setError('');
    try {
      await api.post('/public/adoption-applications', { animalId: animal.id, fullName, phone, about, consent });
      setSent(true);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  if (sent) {
    return (
      <div className={s.sentBox} role="status">
        <span aria-hidden="true">💚</span>
        <strong>Başvurun bize ulaştı!</strong>
        <p>Gönüllülerimiz birkaç gün içinde seni telefonla arayacak. {name} adına teşekkürler!</p>
      </div>
    );
  }

  return (
    <form className={s.form} onSubmit={handleSubmit} noValidate>
      <h2>{name} ile tanışmak ister misin?</h2>
      <label>Adın soyadın
        <input value={fullName} onChange={(e) => setFullName(e.target.value)} autoComplete="name" />
      </label>
      <label>Telefonun
        <input type="tel" value={phone} onChange={(e) => setPhone(e.target.value)} autoComplete="tel" placeholder="05xx xxx xx xx" />
      </label>
      <label>Kısaca kendinden bahseder misin?
        <textarea value={about} onChange={(e) => setAbout(e.target.value)} rows={3}
          placeholder="Nerede yaşıyorsun, daha önce hayvan baktın mı?" />
      </label>
      <label className={s.check}>
        <input type="checkbox" checked={consent} onChange={(e) => setConsent(e.target.checked)} />
        <span><Link to="/aydinlatma-metni" target="_blank">Aydınlatma metnini</Link> okudum ve anladım.</span>
      </label>
      {error && <p className={s.formError} role="alert">{error}</p>}
      <button type="submit" className={s.primaryBtn} disabled={busy}>{busy ? 'Gönderiliyor…' : 'Başvuruyu gönder 🐾'}</button>
    </form>
  );
}
