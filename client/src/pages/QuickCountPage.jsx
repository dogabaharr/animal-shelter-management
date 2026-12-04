// Quick count: walk around the shelter and tap + for every animal you see.
// At the end, each species is compared with the records.
import { useState } from 'react';
import { useAnimals } from '../context/AnimalsContext.jsx';
import { PRESENT_STATUSES } from '../utils/labels.js';
import styles from './QuickCountPage.module.css';

export default function QuickCountPage() {
  const { animals, speciesList } = useAnimals();
  const [counts, setCounts] = useState({}); // { 'Köpek': 3, ... }
  const [finished, setFinished] = useState(false);

  const total = Object.values(counts).reduce((sum, n) => sum + n, 0);
  const present = animals.filter((a) => PRESENT_STATUSES.includes(a.statusCode));
  const expectedOf = (species) => present.filter((a) => a.species === species).length;

  function change(species, delta) {
    setFinished(false);
    setCounts((c) => ({ ...c, [species]: Math.max(0, (c[species] || 0) + delta) }));
  }

  function restart() {
    setCounts({});
    setFinished(false);
  }

  // Only species that were counted or that have records are worth reporting
  const report = speciesList
    .map((sp) => ({ species: sp, counted: counts[sp] || 0, expected: expectedOf(sp) }))
    .filter((r) => r.counted > 0 || r.expected > 0);

  return (
    <div className={styles.page}>
      <h1>Hızlı sayım</h1>

      <div className={styles.totalBox}>
        <span>Sayılan</span>
        <strong>{total}</strong>
        <span>Kayıtta barınakta {present.length} hayvan var</span>
      </div>

      <ul className={styles.list}>
        {speciesList.map((sp) => (
          <li key={sp} className={styles.row}>
            <span className={styles.name}>{sp}</span>
            <button type="button" className={styles.minus} aria-label={`${sp} bir azalt`} onClick={() => change(sp, -1)}>−</button>
            <span className={styles.count} aria-live="polite">{counts[sp] || 0}</span>
            <button type="button" className={styles.plus} aria-label={`${sp} bir artır`} onClick={() => change(sp, 1)}>+</button>
          </li>
        ))}
      </ul>

      {finished ? (
        <div className={styles.saved} role="status">
          {report.map((r) => <p key={r.species}>{resultLine(r)}</p>)}
          <button type="button" className={styles.again} onClick={restart}>Yeniden say</button>
        </div>
      ) : (
        <button type="button" className={styles.save} onClick={() => setFinished(true)} disabled={total === 0}>Sayımı bitir</button>
      )}
    </div>
  );
}

// "Köpek: 12 sayıldı, kayıtta 14 var, 2 eksik"
function resultLine({ species, counted, expected }) {
  if (counted === expected) return `${species}: ${counted}, kayıtla aynı ✓`;
  const diff = Math.abs(counted - expected);
  return counted > expected
    ? `${species}: ${counted} sayıldı, kayıtta ${expected} var. ${diff} tanesi kayıtta yok, eklemeyi unutmayın.`
    : `${species}: ${counted} sayıldı, kayıtta ${expected} var. ${diff} eksik.`;
}
