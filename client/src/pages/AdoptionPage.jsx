// Adoption: applications to answer, and which animals are looking for a home
import EmptyState from '../components/EmptyState.jsx';
import AdoptionProfile from '../components/AdoptionProfile.jsx';
import AnimalSuggestions from '../components/AnimalSuggestions.jsx';
import { findAnimals, pickAnimal } from '../utils/findAnimals.js';
import { PRESENT_STATUSES } from '../utils/labels.js';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api/client.js';
import { useApi } from '../hooks/useApi.js';
import { useAnimals } from '../context/AnimalsContext.jsx';
import { animalLabel, formatDate } from '../utils/animal.js';
import { prettyPhone } from '../utils/publicText.js';
import ui from '../styles/ui.module.css';

const STATUS = {
  pending: { text: 'Bekliyor', tone: ui.badgeWarn },
  reviewing: { text: 'İnceleniyor', tone: ui.badgeWarn },
  on_hold: { text: 'Beklemede', tone: ui.badgeWarn },
  approved: { text: 'Sahiplendirildi', tone: ui.badgeGood },
  rejected: { text: 'Reddedildi', tone: '' },
  cancelled: { text: 'Kapandı', tone: '' },
};
const OPEN = ['pending', 'reviewing', 'on_hold'];

export default function AdoptionPage() {
  const { data, error, reload } = useApi('/adoption-applications');
  const { reloadAnimals } = useAnimals();
  const [showForm, setShowForm] = useState(false);
  const [message, setMessage] = useState('');
  const [confirming, setConfirming] = useState(null); // { id, decision } waiting for "Evet"
  const [actionError, setActionError] = useState('');

  async function decide(id, decision) {
    setActionError('');
    try {
      await api.post(`/adoption-applications/${id}/decision`, { decision });
      setMessage(decision === 'approve' ? 'Sahiplendirme kaydedildi. Hayvan artık "Sahiplendirildi" görünüyor.' : 'Başvuru reddedildi.');
      setConfirming(null);
      reload();
      reloadAnimals();
    } catch (err) {
      setActionError(err.message);
    }
  }

  const open = data?.filter((a) => OPEN.includes(a.status)) || [];
  const closed = data?.filter((a) => !OPEN.includes(a.status)) || [];

  return (
    <div className={ui.page}>
      <div className={ui.header}>
        <div>
          <h1>Sahiplendirme</h1>
          <p className={ui.muted}>Telefonla ya da yüz yüze gelen başvuruları da buraya yazabilirsiniz.</p>
        </div>
        {!showForm && (
          <button type="button" className={ui.primaryButton} onClick={() => { setShowForm(true); setMessage(''); }}>
            + Başvuru ekle
          </button>
        )}
      </div>

      {message && <p className={ui.success} role="status">{message}</p>}
      {showForm && (
        <ApplicationForm
          onCancel={() => setShowForm(false)}
          onSaved={(text) => { setShowForm(false); setMessage(text); reload(); }}
        />
      )}
      {(error || actionError) && <p className={ui.error} role="alert">{error || actionError}</p>}

      <section className={ui.card}>
        <h2>Cevap bekleyen başvurular ({open.length})</h2>
        {data && open.length === 0 && (
          <EmptyState icon="💌" title="Bekleyen başvuru yok"
            text="Telefonla ya da yüz yüze biri bir hayvanımızı sahiplenmek isterse &quot;Başvuru ekle&quot; ile buraya yazın." />
        )}
        <ul className={ui.list}>
          {open.map((a) => (
            <li key={a.id} className={ui.item}>
              <span className={ui.grow}>
                <strong>{animalLabel({ id: a.animal_id, name: a.animal_name })} · {a.species}</strong>
                <span>{a.full_name} · <a href={`tel:${a.phone}`}>{prettyPhone(a.phone)}</a></span>
                {a.motivation && <span className={ui.muted}>{a.motivation}</span>}
                <span className={ui.muted}>{formatDate(a.day)}</span>
              </span>
              {confirming?.id === a.id ? (
                <span className={ui.actions}>
                  <span>{confirming.decision === 'approve' ? 'Hayvan bugün bu kişiye verildi mi?' : 'Başvuru reddedilsin mi?'}</span>
                  <button type="button" className={ui.secondaryButton} onClick={() => setConfirming(null)}>Hayır</button>
                  <button type="button" className={ui.primaryButton} onClick={() => decide(a.id, confirming.decision)}>Evet</button>
                </span>
              ) : (
                <span className={ui.actions}>
                  <button type="button" className={`${ui.smallButton} ${ui.dangerButton}`}
                    onClick={() => setConfirming({ id: a.id, decision: 'reject' })}>Reddet</button>
                  <button type="button" className={ui.smallButton}
                    onClick={() => setConfirming({ id: a.id, decision: 'approve' })}>Sahiplendir</button>
                </span>
              )}
            </li>
          ))}
        </ul>
      </section>

      <AdoptableAnimals />

      {closed.length > 0 && (
        <section className={ui.card}>
          <h2>Son 30 gün</h2>
          <ul className={ui.list}>
            {closed.map((a) => (
              <li key={a.id} className={ui.item}>
                <span className={ui.grow}>
                  <strong>{animalLabel({ id: a.animal_id, name: a.animal_name })}</strong>
                  <span className={ui.muted}>{a.full_name} · {formatDate(a.day)}</span>
                </span>
                <span className={`${ui.badge} ${STATUS[a.status].tone}`}>{STATUS[a.status].text}</span>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}

// Animals marked "Sahiplendirilebilir" appear on the public site later
function AdoptableAnimals() {
  const { animals, reloadAnimals } = useAnimals();
  const [number, setNumber] = useState('');
  const [error, setError] = useState('');
  const [editing, setEditing] = useState(null); // id of the animal whose photo/intro is open
  const adoptable = animals.filter((a) => a.statusCode === 'adoptable');

  async function setAdoptable(id, adoptable) {
    setError('');
    try {
      await api.patch(`/animals/${id}/adoptable`, { adoptable });
      setNumber('');
      setEditing(adoptable ? id : null); // a new animal on the list goes straight to its photo
      reloadAnimals();
    } catch (err) {
      setError(err.message);
    }
  }

  // Animals still in the shelter and not on the list yet
  const candidates = animals.filter((a) => PRESENT_STATUSES.includes(a.statusCode) && a.statusCode !== 'adoptable');
  const matches = findAnimals(candidates, number);

  function handleAdd(event) {
    event.preventDefault();
    const animal = pickAnimal(candidates, number);
    if (animal) setAdoptable(animal.id, true);
    else setError(matches.length > 1 ? 'Birden fazla hayvan bulundu. Aşağıdan seçin.' : `"${number}" bulunamadı.`);
  }

  return (
    <section className={ui.card}>
      <h2>Yuva arayanlar ({adoptable.length})</h2>
      <p className={ui.muted}>Bu listedeki hayvanlar açık sitede görünür. Her birine fotoğraf, yaş ve kısa bir tanıtım ekleyin.</p>
      <form className={ui.inlineForm} onSubmit={handleAdd}>
        <input value={number} onChange={(e) => { setNumber(e.target.value); setError(''); }}
          placeholder="Numara ya da ad, ör. 214 veya Karabaş" aria-label="Hayvan numarası ya da adı" />
        <button type="submit" className={ui.primaryButton} disabled={!number.trim()}>Listeye ekle</button>
      </form>
      <AnimalSuggestions matches={matches} onPick={(a) => setAdoptable(a.id, true)} />
      {error && <p className={ui.error} role="alert">{error}</p>}
      {adoptable.length === 0 && (
        <EmptyState icon="🏡" title="Henüz yuva arayan dostumuz yok"
          text="Sahiplendirilmeye hazır bir hayvanın numarasını ya da adını yukarıya yazın. Sonra fotoğrafını ve tanıtım yazısını buradan eklersiniz." />
      )}
      <ul className={ui.list}>
        {adoptable.map((a) => (
          <li key={a.id} className={ui.itemBlock}>
            <div className={ui.item}>
              {a.photoUrl
                ? <img src={a.photoUrl} alt="" className={ui.thumb} />
                : <span className={ui.thumbEmpty} aria-hidden="true">🐾</span>}
              <span className={ui.grow}>
                <Link to={`/panel/hayvanlar/${a.id}`}><strong>{animalLabel(a)}</strong></Link>
                {a.name && <span className={ui.muted}>#{a.id}</span>}
                <span className={ui.muted}>{a.species} · {a.sex}{a.marks ? ` · ${a.marks}` : ''}</span>
                {!a.photoUrl && <span className={`${ui.badge} ${ui.badgeWarn}`}>Fotoğraf yok</span>}
              </span>
              <span className={ui.actions}>
                <button type="button" className={ui.smallButton} onClick={() => setAdoptable(a.id, false)}>Listeden çıkar</button>
                <button type="button" className={ui.smallButton} onClick={() => setEditing(editing === a.id ? null : a.id)}>
                  📷 Fotoğraf ve tanıtım
                </button>
              </span>
            </div>
            {editing === a.id && (
              <AdoptionProfile animalId={a.id} onChange={reloadAnimals} onClose={() => setEditing(null)} />
            )}
          </li>
        ))}
      </ul>
    </section>
  );
}

function ApplicationForm({ onCancel, onSaved }) {
  const { animals } = useAnimals();
  const [animalNumber, setAnimalNumber] = useState('');
  const [chosen, setChosen] = useState(null);
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [note, setNote] = useState('');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  async function handleSubmit(event) {
    event.preventDefault();
    const animal = chosen || pickAnimal(present, animalNumber);
    if (!animal) {
      setError(animalNumber.trim() ? 'Hayvanı aşağıdaki listeden seçin.' : 'Hangi hayvan için başvuru? Numarasını ya da adını yazın.');
      return;
    }
    setSaving(true);
    setError('');
    try {
      await api.post('/adoption-applications', { animalId: animal.id, fullName, phone, note });
      onSaved(`${fullName} için başvuru kaydedildi.`);
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  const present = animals.filter((a) => PRESENT_STATUSES.includes(a.statusCode));
  const matches = chosen ? [] : findAnimals(present, animalNumber);

  return (
    <form className={ui.card} onSubmit={handleSubmit} noValidate>
      <h2>Yeni başvuru</h2>
      <label className={ui.field}>Hayvan (numara ya da ad) *
        <input value={chosen ? `${animalLabel(chosen)}${chosen.name ? ` #${chosen.id}` : ''}` : animalNumber}
          onChange={(e) => { setChosen(null); setAnimalNumber(e.target.value); }} placeholder="Ör. 214 veya Karabaş" autoFocus />
      </label>
      <AnimalSuggestions matches={matches} onPick={(a) => { setChosen(a); setError(''); }} />
      <div className={ui.row}>
        <label className={ui.field}>Adı soyadı *
          <input value={fullName} onChange={(e) => setFullName(e.target.value)} autoComplete="off" />
        </label>
        <label className={ui.field}>Telefon *
          <input type="tel" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="05xx xxx xx xx" />
        </label>
      </div>
      <p className={ui.muted}>
        KVKK: Kişiye, bilgilerinin yalnızca başvuruyu değerlendirmek için kaydedileceğini ve sitedeki aydınlatma metnini okuyabileceğini söyleyin.
      </p>
      <label className={ui.field}>Not (isteğe bağlı)
        <textarea value={note} onChange={(e) => setNote(e.target.value)} placeholder="Nerede yaşıyor, daha önce hayvan baktı mı?" />
      </label>
      {error && <p className={ui.error} role="alert">{error}</p>}
      <div className={ui.actions}>
        <button type="button" className={ui.secondaryButton} onClick={onCancel}>Vazgeç</button>
        <button type="submit" className={ui.primaryButton} disabled={saving}>{saving ? 'Kaydediliyor…' : 'Kaydet'}</button>
      </div>
    </form>
  );
}
