// A row of big tappable options (better than a dropdown on a phone)
import styles from './ChoiceChips.module.css';

export default function ChoiceChips({ options, value, onChange, label }) {
  return (
    <div className={styles.row} role="radiogroup" aria-label={label}>
      {options.map((option) => (
        <button key={option} type="button" role="radio" aria-checked={option === value}
          className={option === value ? `${styles.chip} ${styles.selected}` : styles.chip}
          onClick={() => onChange(option)}>
          {option}
        </button>
      ))}
    </div>
  );
}
