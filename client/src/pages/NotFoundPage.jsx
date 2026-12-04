// Shown for any address that doesn't exist
import { Link } from 'react-router-dom';
import s from './public/public.module.css';

export default function NotFoundPage() {
  return (
    <div className={s.site}>
      <section className={s.section}>
        <div className={s.emptyBox}>
          <span aria-hidden="true">🐕‍🦺</span>
          <strong>Bu sayfayı bulamadık</strong>
          <p>Galiba yanlış bir adrese geldin. Ana sayfaya dönüp dostlarımızla tanışabilirsin.</p>
          <Link to="/" className={s.primaryBtn}>Ana sayfaya dön</Link>
        </div>
      </section>
    </div>
  );
}
