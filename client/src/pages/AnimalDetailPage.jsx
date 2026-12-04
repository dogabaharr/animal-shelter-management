// One animal's card: photos, details, the text shown on the public site, vaccine history
import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import ChoiceChips from '../components/ChoiceChips.jsx';
import { api } from '../api/client.js';
import { useApi } from '../hooks/useApi.js';
import { useAnimals } from '../context/AnimalsContext.jsx';
import { SEX_LABELS, SEX_CODES, STATUS_LABELS } from '../utils/labels.js';
import { animalLabel, ageText, formatDate } from '../utils/animal.js';
import AnimalPhotos from '../components/AnimalPhotos.jsx';
import AgeInput from '../components/AgeInput.jsx';
import { ageFromBirth, birthFromAge } from '../utils/age.js';
import ui from '../styles/ui.module.css';
import styles from './AnimalDetailPage.module.css';

const HEALTH_LABELS = { healthy: 'Sağlıklı', under_treatment: 'Tedavide', chronic: 'Kronik', critical: 'Kritik' };
// "Sahiplendirildi" is set from the adoption page, so it is not offered here
const STATUS_CHOICES = ['in_shelter', 'adoptable', 'reserved', 'deceased', 'transferred'];
const codeOf = (labels, label) => Object.keys(labels).find((k) => labels[k] === label);

export default function AnimalDetailPage() {
  const { id } = useParams();
  const { data: animal, error, reload } = useApi(`/animals/${id}`);

  if (error) return <p className={ui.error} role="alert">{error}</p>;
  if (!animal) return <p className={ui.muted}>Yükleniyor…</p>;

  // key: the form starts fresh with the saved values whenever the animal changes
  return <AnimalCard key={`${animal.id}-${animal.photos.length}`} animal={animal} onChange={reload} />;
}

function AnimalCard({ animal, onChange }) {
  const { reloadAnimals } = useAnimals();
  const title = animalLabel(animal);
  const age = ageText(animal.birth_date);

  return (
    <div className={ui.page}>
      <Link to="/panel/hayvanlar" className={styles.back}>‹ Hayvanlar</Link>
      <div>
        <h1>{title}{animal.name && <span className={styles.number}> #{animal.id}</span>}</h1>
        <p className={ui.muted}>
          {animal.species} · {SEX_LABELS[animal.sex]}{age ? ` · ${age}` : ''} · {STATUS_LABELS[animal.status]} · Geliş: {formatDate(animal.intake_date)}
        </p>
      </div>
      <AnimalPhotos animal={animal} onChange={() => { onChange(); reloadAnimals(); }} />
      <DetailsForm animal={animal} onSaved={() => { onChange(); reloadAnimals(); }} />
      <VaccineHistory list={animal.vaccinations} />
    </div>
  );
}

function DetailsForm({ animal, onSaved }) {
  const startAge = ageFromBirth(animal.birth_date);
  const [name, setName] = useState(animal.name || '');
  const [sex, setSex] = useState(SEX_LABELS[animal.sex]);
  const [marks, setMarks] = useState(animal.marks || '');
  const [ageAmount, setAgeAmount] = useState(startAge.amount);
  const [ageUnit, setAgeUnit] = useState(startAge.unit);
  const [health, setHealth] = useState(HEALTH_LABELS[animal.health_status]);
  const [status, setStatus] = useState(STATUS_LABELS[animal.status]);
  const [microchip, setMicrochip] = useState(animal.microchip_no || '');
  const [description, setDescription] = useState(animal.public_description || '');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const adopted = animal.status === 'adopted';

  async function handleSubmit(event) {
    event.preventDefault();
    setError('');
    setMessage('');
    // Keep the exact saved birth date if the age was not touched
    const ageChanged = ageAmount !== startAge.amount || ageUnit !== startAge.unit;
    try {
      await api.put(`/animals/${animal.id}`, {
        name,
        sex: SEX_CODES[sex],
        marks,
        birthDate: ageChanged ? birthFromAge(ageAmount, ageUnit) : animal.birth_date,
        microchipNo: microchip,
        healthStatus: codeOf(HEALTH_LABELS, health),
        status: adopted ? 'adopted' : codeOf(STATUS_LABELS, status),
        publicDescription: description,
      });
      setMessage('Kaydedildi.');
      onSaved();
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <form className={ui.card} onSubmit={handleSubmit} noValidate>
      <h2>Bilgiler</h2>
      <div className={ui.row}>
        <label className={ui.field}>Adı
          <input value={name} onChange={(e) => setName(e.target.value)} placeholder="Boş kalırsa numarasıyla görünür" />
        </label>
        <label className={ui.field}>Çip numarası
          <input value={microchip} onChange={(e) => setMicrochip(e.target.value)} inputMode="numeric" />
        </label>
      </div>
      <div className={ui.field}>Cinsiyet
        <ChoiceChips label="Cinsiyet" options={Object.values(SEX_LABELS)} value={sex} onChange={setSex} />
      </div>
      <AgeInput amount={ageAmount} unit={ageUnit} onAmount={setAgeAmount} onUnit={setAgeUnit} />
      <label className={ui.field}>Renk ve işaretler
        <input value={marks} onChange={(e) => setMarks(e.target.value)} placeholder="Örn. Sarı, sol kulağı kesik" />
      </label>
      <div className={ui.field}>Sağlık durumu
        <ChoiceChips label="Sağlık" options={Object.values(HEALTH_LABELS)} value={health} onChange={setHealth} />
      </div>
      <div className={ui.field}>Durumu
        {adopted ? (
          <p className={ui.muted}>Sahiplendirildi. Bu durum Sahiplendirme sayfasından değişir.</p>
        ) : (
          <ChoiceChips label="Durum" options={STATUS_CHOICES.map((c) => STATUS_LABELS[c])} value={status} onChange={setStatus} />
        )}
        {status === STATUS_LABELS.adoptable && !adopted && (
          <p className={ui.muted}>Bu hayvan açık sitede "Yuva arayanlar" bölümünde görünecek.</p>
        )}
      </div>
      <label className={ui.field}>Tanıtım yazısı (açık sitede görünür)
        <textarea value={description} onChange={(e) => setDescription(e.target.value)} rows={4}
          placeholder="Örn. Çok uysal ve oyuncu. Çocuklarla ve diğer köpeklerle iyi anlaşır. Tasmayla yürümeyi biliyor." />
      </label>
      {error && <p className={ui.error} role="alert">{error}</p>}
      {message && <p className={ui.success} role="status">{message}</p>}
      <div className={ui.actions}>
        <button type="submit" className={ui.primaryButton}>Kaydet</button>
      </div>
    </form>
  );
}

function VaccineHistory({ list }) {
  return (
    <section className={ui.card}>
      <h2>Aşı geçmişi</h2>
      {list.length === 0 && <p className={ui.empty}>Henüz aşı kaydı yok. Aşı ve sağlık sayfasından girebilirsiniz.</p>}
      <ul className={ui.list}>
        {list.map((v) => (
          <li key={v.id} className={ui.item}>
            <span className={ui.grow}><strong>{v.vaccine}</strong></span>
            <span className={ui.muted}>{formatDate(v.administered_on)}</span>
            {v.next_due_on && <span className={ui.badge}>Sonraki: {formatDate(v.next_due_on)}</span>}
          </li>
        ))}
      </ul>
    </section>
  );
}
