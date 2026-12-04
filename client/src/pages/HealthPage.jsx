// Vaccines: who is late, who is due soon, and bulk vaccination
import { useState } from 'react';
import ChoiceChips from '../components/ChoiceChips.jsx';
import { useAnimals } from '../context/AnimalsContext.jsx';
import { animalLabel, formatDate } from '../utils/animal.js';
import { PRESENT_STATUSES } from '../utils/labels.js';
import { today } from '../utils/format.js';
import { useApi } from '../hooks/useApi.js';
import styles from './HealthPage.module.css';

export default function HealthPage() {
  const { animals, speciesList, vaccineList, recordVaccination } = useAnimals();
  const { data: due, reload: reloadDue } = useApi('/vaccinations/due'); // late or due in 30 days
  // Animals that never got a vaccine required for their species (Settings > Zorunlu aşılar)
  const { data: missing, reload: reloadMissing } = useApi('/vaccinations/missing');
  const [mode, setMode] = useState('list'); // 'list' or 'bulk'

  // Bulk vaccination form state
  const [vaccine, setVaccine] = useState('Kuduz');
  const [date, setDate] = useState(today());
  const [species, setSpecies] = useState('Köpek');
  const [selected, setSelected] = useState(new Set());
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  // Only animals that are in the shelter now need vaccines
  const present = animals.filter((a) => PRESENT_STATUSES.includes(a.statusCode));
  const lateList = due?.filter((d) => d.next_due_on < today()) || [];
  const soonList = due?.filter((d) => d.next_due_on >= today()) || [];
  const missingList = missing || [];
  const missingVaccines = [...new Set(missingList.map((m) => m.vaccine))];

  // Vaccines for the chosen species (a vaccine with no species is for all)
  const vaccinesFor = (sp) => vaccineList.filter((v) => !v.species || v.species === sp).map((v) => v.name);
  // "Tümü" = every animal in the shelter; only species that have animals are offered
  const groupOf = (sp) => (sp === 'Tümü' ? present : present.filter((a) => a.species === sp));
  const groups = ['Tümü', ...speciesList.filter((s) => present.some((a) => a.species === s))];

  const candidates = groupOf(species);

  function startBulk() {
    // Everyone in the group is ticked by default: usually the whole group gets the vaccine
    setSelected(new Set(candidates.map((a) => a.id)));
    setMessage('');
    setMode('bulk');
  }

  // From "Zorunlu aşısı hiç yapılmamış": that vaccine, only the animals missing it ticked
  function startBulkForMissing(vaccineName) {
    const rows = missingList.filter((m) => m.vaccine === vaccineName);
    const kinds = [...new Set(rows.map((m) => m.species))];
    setSpecies(kinds.length === 1 ? kinds[0] : 'Tümü');
    setVaccine(vaccineName);
    setSelected(new Set(rows.map((m) => m.id)));
    setMessage('');
    setMode('bulk');
  }

  function toggle(id) {
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id); else next.add(id);
      return next;
    });
  }

  function changeGroup(newSpecies) {
    setSpecies(newSpecies);
    if (!vaccinesFor(newSpecies).includes(vaccine)) setVaccine('Kuduz');
    const group = groupOf(newSpecies);
    setSelected(new Set(group.map((a) => a.id)));
  }

  // One animal, one vaccine, today
  async function markDone(row) {
    setError('');
    try {
      await recordVaccination([row.id], row.vaccine, today());
      setMessage(`${animalLabel(row)}: ${row.vaccine} aşısı bugün yapıldı olarak kaydedildi.`);
      reloadDue();
      reloadMissing();
    } catch (err) {
      setError(err.message);
    }
  }

  async function save() {
    const ids = [...selected];
    setSaving(true);
    setError('');
    try {
      await recordVaccination(ids, vaccine, date);
      setMessage(`${ids.length} hayvana ${vaccine} aşısı kaydedildi (${formatDate(date)}).`);
      setMode('list');
      reloadDue();
      reloadMissing();
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  if (mode === 'bulk') {
    return (
      <div className={styles.page}>
        <h1>Toplu aşı</h1>
        <div className={styles.card}>
          <div className={styles.field}><span>Aşı</span>
            <ChoiceChips label="Aşı" options={vaccinesFor(species)} value={vaccine} onChange={setVaccine} />
          </div>
          <label className={styles.field}><span>Tarih</span>
            <input type="date" value={date} max={today()} onChange={(e) => setDate(e.target.value)} />
          </label>
          <div className={styles.field}><span>Tür</span>
            <ChoiceChips label="Tür" options={groups} value={species} onChange={changeGroup} />
          </div>
        </div>

        <div className={styles.card}>
          <div className={styles.listHeader}>
            <strong>{selected.size} / {candidates.length} hayvan seçili</strong>
            <span className={styles.muted}>Aşı yapılmayanların işaretini kaldır</span>
          </div>
          <ul className={styles.checkList}>
            {candidates.map((a) => (
              <li key={a.id}>
                <label className={styles.checkRow}>
                  <input type="checkbox" checked={selected.has(a.id)} onChange={() => toggle(a.id)} />
                  <strong>{animalLabel(a)}</strong>
                  <span className={styles.muted}>{species === 'Tümü' ? `${a.species} · ` : ''}{a.marks}</span>
                </label>
              </li>
            ))}
            {candidates.length === 0 && <li className={styles.muted}>Bu grupta hayvan yok.</li>}
          </ul>
        </div>

        {error && <p className={styles.error} role="alert">{error}</p>}
        <div className={styles.actions}>
          <button type="button" className={styles.secondaryButton} onClick={() => setMode('list')}>Vazgeç</button>
          <button type="button" className={styles.primaryButton} disabled={selected.size === 0 || saving} onClick={save}>
            {saving ? 'Kaydediliyor…' : `${selected.size} hayvana kaydet`}
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className={styles.page}>
      <div className={styles.header}>
        <div>
          <h1>Aşı ve sağlık</h1>
          <p className={styles.muted}>Yeni aşı türlerini Ayarlar sayfasından ekleyebilirsiniz.</p>
        </div>
        <button type="button" className={styles.primaryButton} onClick={startBulk}>Toplu aşı gir</button>
      </div>
      {message && <p className={styles.success} role="status">{message}</p>}
      {error && <p className={styles.error} role="alert">{error}</p>}

      <section className={styles.card}>
        <h2>Gecikmiş aşılar ({lateList.length})</h2>
        <DueRows list={lateList} tone="late" onDone={markDone} />
      </section>
      <section className={styles.card}>
        <h2>30 gün içinde yapılacak ({soonList.length})</h2>
        <DueRows list={soonList} tone="soon" onDone={markDone} />
      </section>
      <section className={styles.card}>
        <h2>Zorunlu aşısı hiç yapılmamış ({missingList.length})</h2>
        <p className={styles.muted}>Hangi türe hangi aşının zorunlu olduğunu Ayarlar &gt; Zorunlu aşılar bölümünden seçebilirsiniz.</p>
        <div className={styles.bulkButtons}>
        {missingVaccines.map((v) => {
          const count = missingList.filter((m) => m.vaccine === v).length;
          return count > 1 && (
            <button key={v} type="button" className={styles.doneButton} onClick={() => startBulkForMissing(v)}>
              {count} hayvana {v} gir
            </button>
          );
        })}
        </div>
        <AnimalRows list={missingList} onDone={markDone} />
      </section>
    </div>
  );
}

// Late or upcoming vaccines. "Bugün yapıldı" records it for this one animal.
function DueRows({ list, tone, onDone }) {
  if (list.length === 0) return <p className={styles.muted}>Şu an yok, her şey yolunda ✓</p>;
  return (
    <ul className={styles.rows}>
      {list.map((d) => (
        <li key={`${d.id}-${d.vaccine}`} className={styles.animalRow}>
          <strong>{animalLabel(d)}</strong>
          <span className={styles.muted}>{d.species} · {d.vaccine}</span>
          <span className={`${styles.badge} ${styles[tone]}`}>
            {tone === 'late' ? 'Gecikti: ' : ''}{formatDate(d.next_due_on)}
          </span>
          <button type="button" className={styles.doneButton} onClick={() => onDone(d)}>Bugün yapıldı</button>
        </li>
      ))}
    </ul>
  );
}

// Animals that never got a required vaccine
function AnimalRows({ list, onDone }) {
  if (list.length === 0) return <p className={styles.muted}>Şu an yok, her şey yolunda ✓</p>;
  return (
    <ul className={styles.rows}>
      {list.map((a) => (
        <li key={`${a.id}-${a.vaccine}`} className={styles.animalRow}>
          <strong>{animalLabel(a)}</strong>
          <span className={styles.muted}>{a.species} · {a.vaccine}</span>
          <span className={`${styles.badge} ${styles.late}`}>Hiç yapılmamış</span>
          <button type="button" className={styles.doneButton} onClick={() => onDone(a)}>Bugün yapıldı</button>
        </li>
      ))}
    </ul>
  );
}
