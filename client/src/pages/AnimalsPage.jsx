// List of animals with search and species filter
import EmptyState from '../components/EmptyState.jsx';
import { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import Icon from '../components/Icon.jsx';
import ChoiceChips from '../components/ChoiceChips.jsx';
import { useAnimals } from '../context/AnimalsContext.jsx';
import { animalLabel, rabiesState, formatDate } from '../utils/animal.js';
import { speciesEmoji } from '../utils/publicText.js';
import { PRESENT_STATUSES } from '../utils/labels.js';
import styles from './AnimalsPage.module.css';

const RABIES_TEXT = { ok: '', soon: 'Yaklaşıyor', late: 'Gecikti', none: 'Kayıt yok' };

export default function AnimalsPage() {
  const { animals, speciesList, loading, requiredFor } = useAnimals();
  // The search text lives in the address (?q=214) so the top bar search can fill it
  const [searchParams, setSearchParams] = useSearchParams();
  const query = searchParams.get('q') || '';
  const setQuery = (text) => setSearchParams(text ? { q: text } : {}, { replace: true });
  const [species, setSpecies] = useState('Tümü');
  // Only species that have animals: an empty "Keçi" chip is just clutter
  const usedSpecies = speciesList.filter((s) => s === species || animals.some((a) => a.species === s));

  // Search matches the number, the name or the marks ("214", "karabaş", "sarı")
  const q = query.trim().toLocaleLowerCase('tr').replace('#', '');
  const visible = animals.filter((a) => {
    if (species !== 'Tümü' && a.species !== species) return false;
    if (!q) return true;
    return String(a.id).includes(q)
      || a.name.toLocaleLowerCase('tr').includes(q)
      || a.marks.toLocaleLowerCase('tr').includes(q);
  });

  return (
    <div className={styles.page}>
      <div className={styles.header}>
        <div>
          <h1>Hayvanlar</h1>
          <p className={styles.muted}>{loading ? 'Yükleniyor…' : `${animals.length} hayvan kayıtlı`}</p>
        </div>
        <div className={styles.actions}>
          <Link to="/panel/sayim" className={styles.secondaryButton}>Hızlı sayım</Link>
          <Link to="/panel/hayvanlar/yeni" className={styles.primaryButton}>
            <Icon name="plus" size={18} /> Hayvan ekle
          </Link>
        </div>
      </div>

      <label className={styles.search}>
        <Icon name="search" size={18} />
        <input type="search" value={query} onChange={(e) => setQuery(e.target.value)}
          placeholder="Numara, ad veya işaret ara (ör. 214, sarı)" aria-label="Hayvan ara" />
      </label>
      <ChoiceChips label="Tür" options={['Tümü', ...usedSpecies]} value={species} onChange={setSpecies} />

      <ul className={styles.list}>
        {visible.map((a) => {
          const rabies = rabiesState(a.lastRabies);
          // Rabies line only while the animal is with us, and only if rabies is required for its species
          const present = PRESENT_STATUSES.includes(a.statusCode) && requiredFor(a.species).includes('Kuduz');
          return (
            <li key={a.id}>
             <Link to={`/panel/hayvanlar/${a.id}`} className={styles.item}>
              {a.photoUrl
                ? <img src={a.photoUrl} alt="" className={styles.photo} loading="lazy" />
                : <span className={styles.photo} aria-hidden="true">{speciesEmoji(a.species)}</span>}
              <span className={styles.main}>
                <span className={styles.titleRow}>
                  <strong className={styles.label}>{animalLabel(a)}</strong>
                  {a.name && <span className={styles.number}>#{a.id}</span>}
                </span>
                <span className={styles.muted}>{a.species} · {a.sex}</span>
                <span className={styles.marks}>{a.marks || '—'}</span>
              </span>
              <span className={styles.side}>
                <span className={styles.status}>{a.status}</span>
                {present && (
                  <span className={`${styles.rabies} ${styles[rabies]}`}>
                    {a.lastRabies ? `Son kuduz: ${formatDate(a.lastRabies)}` : 'Kuduz'} {RABIES_TEXT[rabies] && `· ${RABIES_TEXT[rabies]}`}
                  </span>
                )}
              </span>
             </Link>
            </li>
          );
        })}
      </ul>
      {!loading && animals.length === 0 && (
        <EmptyState title="Henüz hayvan eklenmedi"
          text="Barınaktaki ilk dostunuzu ekleyin. Sadece türü, cinsiyeti ve geliş tarihi yeterli; adı yoksa numara verilir."
          actionLabel="İlk hayvanı ekle" actionTo="/panel/hayvanlar/yeni" />
      )}
      {!loading && animals.length > 0 && visible.length === 0 && (
        <EmptyState icon="🔍" title="Bu aramaya uyan hayvan yok" text="Numarayı ya da işareti farklı yazmayı deneyin." />
      )}
    </div>
  );
}
