// "‹ Aralık 2026 ›" — move between months
import { monthName, shiftMonth, thisMonth } from '../utils/format.js';
import ui from '../styles/ui.module.css';

export default function MonthNav({ month, onChange }) {
  const isCurrent = month >= thisMonth();
  return (
    <div className={ui.monthNav}>
      <button type="button" aria-label="Önceki ay" onClick={() => onChange(shiftMonth(month, -1))}>‹</button>
      <span>{monthName(month)}</span>
      <button type="button" aria-label="Sonraki ay" disabled={isCurrent} onClick={() => onChange(shiftMonth(month, 1))}>›</button>
    </div>
  );
}
