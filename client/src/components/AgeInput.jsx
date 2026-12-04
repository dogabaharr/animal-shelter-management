// "Yaklaşık yaşı": a number plus Ay / Yıl
import ChoiceChips from './ChoiceChips.jsx';
import ui from '../styles/ui.module.css';
import styles from './AgeInput.module.css';

export default function AgeInput({ amount, unit, onAmount, onUnit }) {
  return (
    <div className={ui.field}>Yaklaşık yaşı
      <div className={styles.ageRow}>
        <input type="number" min="0" max="40" value={amount} onChange={(e) => onAmount(e.target.value)}
          aria-label="Yaş" placeholder="Bilinmiyor" />
        <ChoiceChips label="Yaş birimi" options={['Ay', 'Yıl']} value={unit} onChange={onUnit} />
      </div>
    </div>
  );
}
