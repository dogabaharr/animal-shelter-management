// Friendly message for an empty list: what it is, and what to do next
import { Link } from 'react-router-dom';
import styles from './EmptyState.module.css';

export default function EmptyState({ icon = '🐾', title, text, actionLabel, actionTo, onAction }) {
  return (
    <div className={styles.box}>
      <span className={styles.icon} aria-hidden="true">{icon}</span>
      <strong className={styles.title}>{title}</strong>
      {text && <p className={styles.text}>{text}</p>}
      {actionLabel && actionTo && <Link to={actionTo} className={styles.action}>{actionLabel}</Link>}
      {actionLabel && onAction && <button type="button" className={styles.action} onClick={onAction}>{actionLabel}</button>}
    </div>
  );
}
