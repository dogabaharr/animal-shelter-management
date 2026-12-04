// İhbar ve nakil: write down a phone call quickly, then follow it until it is closed
import EmptyState from '../components/EmptyState.jsx';
import { useState } from 'react';
import ChoiceChips from '../components/ChoiceChips.jsx';
import { api } from '../api/client.js';
import { useApi } from '../hooks/useApi.js';
import { useAnimals } from '../context/AnimalsContext.jsx';
import { prettyPhone } from '../utils/publicText.js';
import ui from '../styles/ui.module.css';

const STATUS_LABELS = {
  new: 'Yeni',
  assessing: 'Değerlendiriliyor',
  transport_planned: 'Nakil planlandı',
  in_transport: 'Yolda',
  at_clinic: 'Klinikte',
  admitted: 'Barınağa alındı',
  closed: 'Kapandı',
};
const URGENCY = { Acil: 'urgent', Normal: 'normal' };

// "2026-12-03 21:23:34" -> "03.12 21:23"
const shortTime = (dt) => `${dt.slice(8, 10)}.${dt.slice(5, 7)} ${dt.slice(11, 16)}`;

export default function RescuePage() {
  const [showClosed, setShowClosed] = useState(false);
  const { data, error, reload } = useApi(`/rescue-cases${showClosed ? '?closed=1' : ''}`);
  const [showForm, setShowForm] = useState(false);
  const [message, setMessage] = useState('');
  const [actionError, setActionError] = useState('');

  async function changeStatus(id, status) {
    setActionError('');
    try {
      await api.patch(`/rescue-cases/${id}/status`, { status });
      setMessage(`İhbar durumu: ${STATUS_LABELS[status]}.`);
      reload();
    } catch (err) {
      setActionError(err.message);
    }
  }

  return (
    <div className={ui.page}>
      <div className={ui.header}>
        <div>
          <h1>İhbar ve nakil</h1>
          <p className={ui.muted}>Telefonla gelen ihbarı hemen yazın, kapanana kadar buradan takip edin.</p>
        </div>
        {!showForm && (
          <button type="button" className={ui.primaryButton} onClick={() => { setShowForm(true); setMessage(''); }}>
            + İhbar ekle
          </button>
        )}
      </div>

      {message && <p className={ui.success} role="status">{message}</p>}
      {showForm && (
        <RescueForm
          onCancel={() => setShowForm(false)}
          onSaved={(text) => { setShowForm(false); setMessage(text); reload(); }}
        />
      )}
      {(error || actionError) && <p className={ui.error} role="alert">{error || actionError}</p>}

      <section className={ui.card}>
        <div className={ui.header}>
          <h2>{showClosed ? 'Tüm ihbarlar' : 'Açık ihbarlar'} ({data?.length ?? '…'})</h2>
          <button type="button" className={ui.smallButton} onClick={() => setShowClosed((v) => !v)}>
            {showClosed ? 'Sadece açıkları göster' : 'Kapananları da göster'}
          </button>
        </div>
        {data && data.length === 0 && (
          <EmptyState icon="📞" title="Şu an açık ihbar yok" text="Telefonla gelen ihbarları &quot;İhbar ekle&quot; ile yazın. Açık sitedeki formdan gelenler de buraya düşer." />
        )}
        <ul className={ui.list}>
          {data?.map((r) => (
            <li key={r.id} className={ui.item}>
              <span className={ui.grow}>
                <strong>
                  {r.urgency === 'urgent' && <span className={`${ui.badge} ${ui.badgeUrgent}`}>Acil</span>}
                  {r.source === 'website' && <span className={ui.badge}>🌐 Siteden</span>} {r.location_detail}
                </strong>
                {(r.district || r.city) && <span className={ui.muted}>{[r.district, r.city].filter(Boolean).join(', ')}</span>}
                <span className={ui.muted}>
                  {shortTime(r.created_at)}{r.species ? ` · ${r.species}` : ''}
                  {r.reporter_phone && <> · {r.reporter_name}: <a href={`tel:${r.reporter_phone}`}>{prettyPhone(r.reporter_phone)}</a></>}
                </span>
                {r.description && <span>{r.description}</span>}
                {r.latitude != null && (
                  <a href={`https://www.google.com/maps?q=${r.latitude},${r.longitude}`} target="_blank" rel="noreferrer">📍 Haritada aç</a>
                )}
              </span>
              <label className={ui.field}>
                <span className={ui.muted}>Durum</span>
                <select value={r.status} onChange={(e) => changeStatus(r.id, e.target.value)}>
                  {Object.entries(STATUS_LABELS).map(([code, text]) => <option key={code} value={code}>{text}</option>)}
                </select>
              </label>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}

function RescueForm({ onCancel, onSaved }) {
  const { speciesList } = useAnimals();
  const { data: species } = useApi('/species');
  const [location, setLocation] = useState('');
  const [urgency, setUrgency] = useState('Normal');
  const [speciesName, setSpeciesName] = useState('');
  const [description, setDescription] = useState('');
  const [reporterName, setReporterName] = useState('');
  const [reporterPhone, setReporterPhone] = useState('');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  async function handleSubmit(event) {
    event.preventDefault();
    setSaving(true);
    setError('');
    try {
      await api.post('/rescue-cases', {
        location,
        urgency: URGENCY[urgency],
        speciesId: species?.find((s) => s.name === speciesName)?.id || null,
        description,
        reporterName,
        reporterPhone,
      });
      onSaved('İhbar kaydedildi.');
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <form className={ui.card} onSubmit={handleSubmit} noValidate>
      <h2>Yeni ihbar</h2>
      <label className={ui.field}>Nerede? *
        <input value={location} onChange={(e) => setLocation(e.target.value)} placeholder="Mahalle, sokak, tarif" autoFocus />
      </label>
      <div className={ui.field}>Ne kadar acil?
        <ChoiceChips label="Aciliyet" options={Object.keys(URGENCY)} value={urgency} onChange={setUrgency} />
      </div>
      <div className={ui.field}>Hangi hayvan? (isteğe bağlı)
        <ChoiceChips label="Tür" options={speciesList} value={speciesName}
          onChange={(name) => setSpeciesName(name === speciesName ? '' : name)} />
      </div>
      <label className={ui.field}>Ne olmuş? (isteğe bağlı)
        <textarea value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Örn. arka bacağı yaralı, yürüyemiyor" />
      </label>
      <div className={ui.row}>
        <label className={ui.field}>Arayanın adı
          <input value={reporterName} onChange={(e) => setReporterName(e.target.value)} />
        </label>
        <label className={ui.field}>Arayanın telefonu
          <input type="tel" value={reporterPhone} onChange={(e) => setReporterPhone(e.target.value)} placeholder="Geri aramak için" />
        </label>
      </div>
      <p className={ui.muted}>
        KVKK: Kişiye, bilgilerinin yalnızca ihbarı takip etmek için kaydedileceğini ve sitedeki aydınlatma metnini okuyabileceğini söyleyin.
      </p>
      {error && <p className={ui.error} role="alert">{error}</p>}
      <div className={ui.actions}>
        <button type="button" className={ui.secondaryButton} onClick={onCancel}>Vazgeç</button>
        <button type="submit" className={ui.primaryButton} disabled={saving}>{saving ? 'Kaydediliyor…' : 'Kaydet'}</button>
      </div>
    </form>
  );
}
