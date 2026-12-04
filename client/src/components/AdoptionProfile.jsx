// What the public sees for an adoptable animal: photos, approximate age, a short introduction
import { useState } from 'react';
import { api } from '../api/client.js';
import { useApi } from '../hooks/useApi.js';
import AnimalPhotos from './AnimalPhotos.jsx';
import AgeInput from './AgeInput.jsx';
import { ageFromBirth, birthFromAge } from '../utils/age.js';
import ui from '../styles/ui.module.css';

export default function AdoptionProfile({ animalId, onChange, onClose }) {
  const { data: animal, error, reload } = useApi(`/animals/${animalId}`);
  if (error) return <p className={ui.error} role="alert">{error}</p>;
  if (!animal) return <p className={ui.muted}>Yükleniyor…</p>;
  const changed = () => { reload(); onChange(); };
  return (
    <div className={ui.page}>
      <AnimalPhotos animal={animal} onChange={changed} />
      <ProfileForm key={animal.id} animal={animal} onSaved={changed} onClose={onClose} />
    </div>
  );
}

function ProfileForm({ animal, onSaved, onClose }) {
  const startAge = ageFromBirth(animal.birth_date);
  const [ageAmount, setAgeAmount] = useState(startAge.amount);
  const [ageUnit, setAgeUnit] = useState(startAge.unit);
  const [description, setDescription] = useState(animal.public_description || '');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  async function handleSubmit(event) {
    event.preventDefault();
    setError('');
    setSaving(true);
    const ageChanged = ageAmount !== startAge.amount || ageUnit !== startAge.unit;
    try {
      // The update endpoint takes the whole record, so the other fields are sent back unchanged
      await api.put(`/animals/${animal.id}`, {
        name: animal.name || '',
        sex: animal.sex,
        marks: animal.marks || '',
        birthDate: ageChanged ? birthFromAge(ageAmount, ageUnit) : animal.birth_date,
        microchipNo: animal.microchip_no || '',
        healthStatus: animal.health_status,
        status: animal.status,
        publicDescription: description,
      });
      onSaved();
      onClose();
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <form className={ui.card} onSubmit={handleSubmit} noValidate>
      <h2>Tanıtım</h2>
      <AgeInput amount={ageAmount} unit={ageUnit} onAmount={setAgeAmount} onUnit={setAgeUnit} />
      <label className={ui.field}>Tanıtım yazısı (açık sitede görünür)
        <textarea value={description} onChange={(e) => setDescription(e.target.value)} rows={4}
          placeholder="Örn. Çok uysal ve oyuncu. Çocuklarla ve diğer köpeklerle iyi anlaşır. Tasmayla yürümeyi biliyor." />
      </label>
      {error && <p className={ui.error} role="alert">{error}</p>}
      <div className={ui.actions}>
        <button type="button" className={ui.secondaryButton} onClick={onClose}>Kapat</button>
        <button type="submit" className={ui.primaryButton} disabled={saving}>{saving ? 'Kaydediliyor…' : 'Kaydet'}</button>
      </div>
    </form>
  );
}
