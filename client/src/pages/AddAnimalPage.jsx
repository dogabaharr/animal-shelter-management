// Add an animal. Only species, sex and arrival date are required.
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import ChoiceChips from '../components/ChoiceChips.jsx';
import { useAnimals } from '../context/AnimalsContext.jsx';
import styles from './AddAnimalPage.module.css';

import { today } from '../utils/format.js';

export default function AddAnimalPage() {
  const navigate = useNavigate();
  const { speciesList, addAnimal, addSpecies } = useAnimals();

  const [species, setSpecies] = useState('Köpek');
  const [sex, setSex] = useState('Bilinmiyor');
  const [intakeDate, setIntakeDate] = useState(today());
  const [name, setName] = useState('');
  const [marks, setMarks] = useState('');
  const [showNewSpecies, setShowNewSpecies] = useState(false);
  const [newSpecies, setNewSpecies] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [saved, setSaved] = useState(null); // the animal we just saved

  async function handleAddSpecies() {
    try {
      const added = await addSpecies(newSpecies);
      if (added) {
        setSpecies(added);
        setNewSpecies('');
        setShowNewSpecies(false);
      }
    } catch (err) {
      setError(err.message);
    }
  }

  async function handleSubmit(event) {
    event.preventDefault(); // stop the browser from reloading the page
    if (!intakeDate) {
      setError('Geliş tarihini seçin.');
      return;
    }
    if (intakeDate > today()) {
      setError('Geliş tarihi bugünden sonra olamaz.');
      return;
    }
    setSaving(true);
    setError('');
    try {
      const animal = await addAnimal({ species, sex, intakeDate, name: name.trim(), marks: marks.trim() });
      setSaved(animal);
    } catch (err) {
      setError(err.message); // message comes from the server, already in Turkish
    } finally {
      setSaving(false);
    }
  }

  function addAnother() {
    // Keep species and date (usually the same for a group), clear the rest
    setName('');
    setMarks('');
    setSex('Bilinmiyor');
    setSaved(null);
    setError('');
  }

  if (saved) {
    return (
      <div className={styles.done}>
        <div className={styles.bigNumber}>#{saved.id}</div>
        <h1>Kaydedildi</h1>
        <p>Bu numarayı hayvanın tasmasına ya da kartına yazabilirsiniz.</p>
        <div className={styles.actions}>
          <button type="button" className={styles.primaryButton} onClick={addAnother}>Bir tane daha ekle</button>
          <button type="button" className={styles.secondaryButton} onClick={() => navigate('/panel/hayvanlar')}>Listeye dön</button>
        </div>
      </div>
    );
  }

  return (
    <form className={styles.form} onSubmit={handleSubmit} noValidate>
      <h1>Hayvan ekle</h1>

      <fieldset className={styles.field}>
        <legend>Tür *</legend>
        <ChoiceChips label="Tür" options={speciesList} value={species} onChange={setSpecies} />
        {showNewSpecies ? (
          <div className={styles.inline}>
            <input value={newSpecies} onChange={(e) => setNewSpecies(e.target.value)}
              placeholder="Örn. Tavşan" aria-label="Yeni tür adı" autoFocus />
            <button type="button" className={styles.primaryButton} onClick={handleAddSpecies}>Ekle</button>
          </div>
        ) : (
          <button type="button" className={styles.linkButton} onClick={() => setShowNewSpecies(true)}>+ Başka tür</button>
        )}
      </fieldset>

      <fieldset className={styles.field}>
        <legend>Cinsiyet *</legend>
        <ChoiceChips label="Cinsiyet" options={['Erkek', 'Dişi', 'Bilinmiyor']} value={sex} onChange={setSex} />
      </fieldset>

      <label className={styles.field}>
        <span>Geliş tarihi *</span>
        <input type="date" value={intakeDate} max={today()} onChange={(e) => setIntakeDate(e.target.value)} />
      </label>

      <label className={styles.field}>
        <span>Renk ve işaretler</span>
        <input value={marks} onChange={(e) => setMarks(e.target.value)} placeholder="Örn. Sarı, sol kulağı kesik" />
      </label>

      <label className={styles.field}>
        <span>Adı (isteğe bağlı)</span>
        <input value={name} onChange={(e) => setName(e.target.value)} placeholder="Boş kalırsa numara verilir" />
      </label>

      {error && <p className={styles.error} role="alert">{error}</p>}

      <button type="submit" className={`${styles.primaryButton} ${styles.submit}`} disabled={saving}>
        {saving ? 'Kaydediliyor…' : 'Kaydet'}
      </button>
    </form>
  );
}
