// Panel home: "what needs attention today" + the most common actions
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import Icon from '../components/Icon.jsx';
import EmptyState from '../components/EmptyState.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { api } from '../api/client.js';
import { useAnimals } from '../context/AnimalsContext.jsx';
import { animalLabel, formatDate } from '../utils/animal.js';
import { formatMoney, localDate, today as todayDate } from '../utils/format.js';
import styles from './DashboardPage.module.css';

// "2026-12-03" -> "Bugün", "Yarın", "Gecikti" or the date
function dueText(isoDate) {
  const today = todayDate();
  const tomorrow = localDate(new Date(Date.now() + 86400000));
  if (isoDate < today) return 'Gecikti';
  if (isoDate === today) return 'Bugün';
  if (isoDate === tomorrow) return 'Yarın';
  return formatDate(isoDate);
}

// "2026-12-03 09:40:12" -> "09:40" if today, otherwise "03.12"
function timeText(dateTime) {
  const [day, time] = dateTime.split(' ');
  if (day === todayDate()) return time.slice(0, 5);
  return formatDate(day).slice(0, 5);
}

export default function DashboardPage() {
  const { animals } = useAnimals(); // reload the numbers when the animal list changes
  const { user } = useAuth();
  const [data, setData] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    api.get('/dashboard').then(setData).catch((err) => setError(err.message));
  }, [animals]);

  if (error) return <p className={styles.muted}>{error}</p>;
  if (!data) return <p className={styles.muted}>Yükleniyor…</p>;

  const dueToday = data.upcomingVaccines.filter((v) => v.next_due_on <= todayDate()).length;
  const cards = [
    { label: 'Barınaktaki hayvan', value: data.inShelter, note: `Bu ay ${data.newThisMonth} yeni geliş`, tone: 'good' },
    { label: '7 gün içinde aşısı gelen', value: data.upcomingVaccines.length, note: dueToday ? `${dueToday} tanesi bugün ya da gecikmiş` : 'Gecikmiş yok', tone: 'warn' },
    { label: 'Açık ihbar', value: data.openRescues, note: data.openRescues ? 'Takip edilmesi gerekiyor' : 'Açık ihbar yok', tone: data.openRescues ? 'warn' : 'muted' },
    { label: 'Bu ay gelen bağış', value: formatMoney(data.donationsThisMonth), note: 'Bağışlar sayfasından ekleyin', tone: 'good' },
    { label: 'Bu ay sahiplendirilen', value: data.adoptedThisMonth, note: `${data.openApplications} başvuru cevap bekliyor`, tone: data.openApplications ? 'warn' : 'muted' },
  ];
  const maxCount = Math.max(1, ...data.bySpecies.map((s) => s.count));

  return (
    <div className={styles.page}>
      <section className={styles.hero}>
        <div>
          <h1>Hoş geldin {user.fullName.split(' ')[0]}</h1>
          <p className={styles.muted}>
            {data.upcomingVaccines.length > 0
              ? `Bu hafta ${data.upcomingVaccines.length} aşı yapılacak.`
              : 'Bu hafta yapılacak aşı yok.'}
          </p>
        </div>
        <div className={styles.actions}>
          <Link to="/panel/sayim" className={styles.secondaryButton}>Hızlı sayım</Link>
          <Link to="/panel/hayvanlar/yeni" className={styles.primaryButton}>
            <Icon name="plus" size={18} /> Hayvan ekle
          </Link>
        </div>
      </section>

      {animals.length === 0 && (
        <EmptyState icon="🐶" title="Hadi başlayalım!"
          text="Barınakta henüz kayıtlı hayvan yok. İlk hayvanı ekleyin; sonra aşılarını girip yuva arayanları sahiplendirme sayfasına koyabilirsiniz. Ayarlar'dan barınak adını ve IBAN'ı yazmayı da unutmayın."
          actionLabel="İlk hayvanı ekle" actionTo="/panel/hayvanlar/yeni" />
      )}

      {data.lowSupplies?.length > 0 && (
        <Link to="/panel/stok" className={styles.stockAlert}>
          <span aria-hidden="true">🥣</span>
          <span>
            <strong>Stok azaldı:</strong>{' '}
            {data.lowSupplies.map((s) => `${s.name} (${s.quantity.toLocaleString('tr-TR')} ${s.unit})`).join(', ')}
          </span>
        </Link>
      )}

      {data.volunteerTasksDue > 0 && (
        <Link to="/panel/gonulluler" className={styles.stockAlert}>
          <span aria-hidden="true">🤝</span>
          <span><strong>Gönüllü görevi:</strong> bugün ya da daha önce yapılması gereken {data.volunteerTasksDue} görev var.</span>
        </Link>
      )}

      <section className={styles.cards} aria-label="Özet">
        {cards.map((item) => (
          <div key={item.label} className={styles.card}>
            <div className={styles.muted}>{item.label}</div>
            <div className={styles.bigNumber}>{item.value}</div>
            <div className={`${styles.note} ${styles[item.tone]}`}>{item.note}</div>
          </div>
        ))}
      </section>

      <div className={styles.columns}>
        <section className={styles.card}>
          <div className={styles.cardHeader}>
            <h2>Yaklaşan aşılar</h2>
            <Link to="/panel/saglik">Tümü</Link>
          </div>
          {data.upcomingVaccines.length === 0 && <p className={styles.muted}>Önümüzdeki 7 günde aşı yok.</p>}
          <ul className={styles.list}>
            {data.upcomingVaccines.map((v) => {
              const when = dueText(v.next_due_on);
              return (
                <li key={`${v.id}-${v.vaccine}`} className={styles.row}>
                  <span className={styles.initial}>{v.name ? v.name[0] : '#'}</span>
                  <span className={styles.grow}>
                    <strong>{animalLabel(v)}</strong>
                    <small className={styles.muted}>{v.vaccine}</small>
                  </span>
                  <span className={when === 'Bugün' || when === 'Gecikti' ? styles.badgeSoon : styles.badge}>{when}</span>
                </li>
              );
            })}
          </ul>
        </section>

        <section className={styles.card}>
          <h2 className={styles.cardTitle}>Türlere göre hayvanlar</h2>
          {data.bySpecies.length === 0 && <p className={styles.muted}>Hayvan ekledikçe burada türlere göre sayılar görünecek.</p>}
          {data.bySpecies.map((s) => (
            <div key={s.name} className={styles.barRow}>
              <span>{s.name}</span>
              <span className={styles.barTrack}>
                <span className={styles.barFill} style={{ width: `${(s.count / maxCount) * 100}%` }} />
              </span>
              <strong>{s.count}</strong>
            </div>
          ))}

          <h2 className={styles.cardTitle}>Son işlemler</h2>
          {data.recentActivity.length === 0 && <p className={styles.muted}>Henüz işlem yok.</p>}
          <ul className={styles.list}>
            {data.recentActivity.map((a) => (
              <li key={a.id} className={styles.logRow}>
                <span className={styles.muted}>{timeText(a.created_at)}</span> {a.description}
              </li>
            ))}
          </ul>
        </section>
      </div>
    </div>
  );
}
