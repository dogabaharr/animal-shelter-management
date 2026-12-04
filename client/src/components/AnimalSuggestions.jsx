// Tappable matches under a "number or name" box
import { animalLabel } from '../utils/animal.js';
import ui from '../styles/ui.module.css';

export default function AnimalSuggestions({ matches, onPick }) {
  if (matches.length === 0) return null;
  return (
    <ul className={ui.suggestions}>
      {matches.map((a) => (
        <li key={a.id}>
          <button type="button" onClick={() => onPick(a)}>
            <strong>{animalLabel(a)}</strong>{a.name && ` #${a.id}`} · {a.species}{a.marks ? ` · ${a.marks}` : ''}
          </button>
        </li>
      ))}
    </ul>
  );
}
