// Volunteers: who helps the shelter, and the small jobs given to them.
// The page has two parts: tasks (what needs doing) and the volunteer list.
import { useState } from 'react';
import EmptyState from '../components/EmptyState.jsx';
import { api } from '../api/client.js';
import { useApi } from '../hooks/useApi.js';
import { prettyPhone, internationalPhone } from '../utils/publicText.js';
import { today } from '../utils/format.js';
import ui from '../styles/ui.module.css';
import styles from './VolunteersPage.module.css';

// Common jobs, one tap to fill the title (no "dog walking": it looks easy but is not)
const TASK_IDEAS = ['Mama dağıtımı', 'Barınak temizliği', 'Veterinere götürme', 'Stant / etkinlik', 'Fotoğraf çekimi', 'Sosyal medya paylaşımı'];

const dateText = (iso) => new Date(`${iso}T12:00:00`).toLocaleDateString('tr-TR', { day: 'numeric', month: 'long' });
const tomorrow = () => {
  const d = new Date(`${today()}T12:00:00`);
  d.setDate(d.getDate() + 1);
  return d.toISOString().slice(0, 10);
};

export default function VolunteersPage() {
  const volunteers = useApi('/volunteers');
  const tasks = useApi('/volunteer-tasks');
  const [form, setForm] = useState(null); // 'task' | 'volunteer' | null
  const [message, setMessage] = useState('');
  const [showDone, setShowDone] = useState(false);
  const openCount = tasks.data?.open.length || 0;

  const changed = (text) => {
    setForm(null);
    setMessage(text);
    volunteers.reload();
    tasks.reload();
  };
  const openForm = (name) => { setForm(name); setMessage(''); };

  return (
    <div className={ui.page}>
      <div className={ui.header}>
        <div>
          <h1>Gönüllüler</h1>
          <p className={ui.muted}>{openCount > 0 ? `${openCount} görev bekliyor.` : 'Kim yardım ediyor, kime ne iş verildi: hepsi burada.'}</p>
        </div>
        {!form && <button type="button" className={ui.primaryButton} onClick={() => openForm('task')}>+ Görev ver</button>}
      </div>

      {message && <p className={ui.success} role="status">{message}</p>}
      {form === 'task' && <TaskForm volunteers={volunteers.data || []} onCancel={() => setForm(null)} onSaved={changed} />}
      {form === 'volunteer' && <VolunteerForm onCancel={() => setForm(null)} onSaved={changed} />}
      {(tasks.error || volunteers.error) && <p className={ui.error} role="alert">{tasks.error || volunteers.error}</p>}

      <section className={ui.card}>
        <h2>Yapılacak görevler</h2>
        {tasks.data && openCount === 0 && (
          <EmptyState icon="🧹" title="Bekleyen görev yok" text="&quot;Görev ver&quot; ile bir gönüllüye iş verebilirsiniz." />
        )}
        <ul className={ui.list}>
          {tasks.data?.open.map((t) => (
            <TaskRow key={t.id} task={t} volunteers={volunteers.data || []} onChanged={changed} />
          ))}
        </ul>
        {tasks.data?.done.length > 0 && (
          <>
            <button type="button" className={`${ui.smallButton} ${styles.toggle}`} aria-expanded={showDone}
              onClick={() => setShowDone(!showDone)}>
              {showDone ? 'Yapılanları gizle' : `Son yapılanlar (${tasks.data.done.length})`}
            </button>
            {showDone && (
              <ul className={ui.list}>
                {tasks.data.done.map((t) => (
                  <li key={t.id} className={styles.row}>
                    <div className={styles.top}>
                      <span className={ui.grow}>
                        <span className={styles.doneTitle}>✓ {t.title}</span>
                        <span className={ui.muted}>
                          {t.volunteerName || 'Gönüllü silinmiş ya da seçilmemiş'} · {new Date(t.doneAt).toLocaleDateString('tr-TR', { day: 'numeric', month: 'long' })}
                        </span>
                      </span>
                      <button type="button" className={`${ui.smallButton} ${styles.quiet}`}
                        onClick={async () => { await api.patch(`/volunteer-tasks/${t.id}/done`, { done: false }); changed(`"${t.title}" yeniden yapılacaklara alındı.`); }}>
                        Geri al
                      </button>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </>
        )}
      </section>

      <section className={ui.card}>
        <div className={styles.sectionHead}>
          <h2>Gönüllü listesi {volunteers.data ? `(${volunteers.data.length})` : ''}</h2>
          {!form && <button type="button" className={ui.secondaryButton} onClick={() => openForm('volunteer')}>+ Gönüllü ekle</button>}
        </div>
        {volunteers.data && volunteers.data.length === 0 && (
          <EmptyState icon="🤝" title="Henüz gönüllü yok" text="Yardım eden kişileri ekleyin; görev verirken listeden seçersiniz." />
        )}
        <ul className={ui.list}>
          {volunteers.data?.map((v) => <VolunteerRow key={v.id} volunteer={v} onChanged={changed} />)}
        </ul>
      </section>
    </div>
  );
}

function TaskRow({ task, volunteers, onChanged }) {
  const [editing, setEditing] = useState(false);
  const [error, setError] = useState('');
  const now = today();
  const late = task.dueOn && task.dueOn < now;

  async function markDone() {
    try {
      await api.patch(`/volunteer-tasks/${task.id}/done`, { done: true });
      onChanged(`"${task.title}" yapıldı olarak işaretlendi. Teşekkürler! 💛`);
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <li className={styles.row}>
      <div className={styles.top}>
        <span className={ui.grow}>
          <strong>{task.title}</strong>
          <span className={ui.muted}>
            {task.volunteerName || 'Kimseye verilmedi'}
            {task.dueOn && ` · ${dateText(task.dueOn)}`}
          </span>
        </span>
        {late && <span className={`${ui.badge} ${ui.badgeUrgent}`}>Gecikti</span>}
        {task.dueOn === now && <span className={`${ui.badge} ${ui.badgeWarn}`}>Bugün</span>}
      </div>
      <div className={styles.buttons}>
        <button type="button" className={ui.smallButton} onClick={markDone}>✓ Yapıldı</button>
        {task.volunteerPhone && (
          <a className={`${ui.smallButton} ${styles.quiet}`} href={`https://wa.me/${internationalPhone(task.volunteerPhone)}?text=${encodeURIComponent(`Merhaba, görev hatırlatması: ${task.title}${task.dueOn ? ` (${dateText(task.dueOn)})` : ''}`)}`}
            target="_blank" rel="noreferrer">WhatsApp'tan hatırlat</a>
        )}
        <button type="button" className={`${ui.smallButton} ${styles.quiet}`} aria-expanded={editing} onClick={() => setEditing(!editing)}>Düzenle</button>
      </div>
      {error && <p className={ui.error} role="alert">{error}</p>}
      {editing && <TaskForm task={task} volunteers={volunteers} onCancel={() => setEditing(false)} onSaved={onChanged} />}
    </li>
  );
}

// Used to give a new task and to edit (or delete) one
function TaskForm({ task, volunteers, onCancel, onSaved }) {
  const editing = Boolean(task);
  const [title, setTitle] = useState(task?.title || '');
  const [volunteerId, setVolunteerId] = useState(task?.volunteerId ?? null);
  const [dueOn, setDueOn] = useState(task?.dueOn || '');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const days = [['Bugün', today()], ['Yarın', tomorrow()]];

  async function handleSubmit(event) {
    event.preventDefault();
    setSaving(true);
    setError('');
    try {
      const body = { title, volunteerId, dueOn };
      if (editing) await api.put(`/volunteer-tasks/${task.id}`, body);
      else await api.post('/volunteer-tasks', body);
      const who = volunteers.find((v) => v.id === volunteerId)?.fullName;
      onSaved(editing ? 'Görev güncellendi.' : `Görev eklendi${who ? ` (${who})` : ''}.`);
    } catch (err) {
      setError(err.message);
      setSaving(false);
    }
  }

  async function handleDelete() {
    if (!window.confirm(`"${task.title}" görevi silinsin mi?`)) return;
    try {
      await api.delete(`/volunteer-tasks/${task.id}`);
      onSaved('Görev silindi.');
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <form className={editing ? styles.panel : ui.card} onSubmit={handleSubmit} noValidate>
      {!editing && <h2>Yeni görev</h2>}
      <label className={ui.field}>Ne yapılacak? *
        <input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Örn. Cumartesi mama dağıtımı" />
      </label>
      {!editing && (
        <div className={ui.tagList}>
          {TASK_IDEAS.map((idea) => (
            <button key={idea} type="button" className={title === idea ? ui.tagOn : ui.tagButton} onClick={() => setTitle(idea)}>{idea}</button>
          ))}
        </div>
      )}
      <div className={ui.field}>Kim yapacak?
        {volunteers.length === 0
          ? <span className={ui.muted}>Önce aşağıdan gönüllü ekleyin; şimdilik kimseye vermeden kaydedebilirsiniz.</span>
          : (
            <div className={ui.tagList} role="radiogroup" aria-label="Gönüllü">
              <button type="button" role="radio" aria-checked={volunteerId === null}
                className={volunteerId === null ? ui.tagOn : ui.tagButton} onClick={() => setVolunteerId(null)}>Henüz kimse</button>
              {volunteers.map((v) => (
                <button key={v.id} type="button" role="radio" aria-checked={volunteerId === v.id}
                  className={volunteerId === v.id ? ui.tagOn : ui.tagButton} onClick={() => setVolunteerId(v.id)}>{v.fullName}</button>
              ))}
            </div>
          )}
      </div>
      <div className={ui.field}>Ne zaman? (isteğe bağlı)
        <div className={ui.tagList}>
          {days.map(([label, value]) => (
            <button key={label} type="button" className={dueOn === value ? ui.tagOn : ui.tagButton} onClick={() => setDueOn(value)}>{label}</button>
          ))}
          <input type="date" value={dueOn} onChange={(e) => setDueOn(e.target.value)} aria-label="Tarih" className={styles.date} />
        </div>
      </div>
      {error && <p className={ui.error} role="alert">{error}</p>}
      <div className={ui.actions}>
        {editing && <button type="button" className={`${ui.secondaryButton} ${ui.dangerButton} ${styles.remove}`} onClick={handleDelete}>Görevi sil</button>}
        <button type="button" className={ui.secondaryButton} onClick={onCancel}>Vazgeç</button>
        <button type="submit" className={ui.primaryButton} disabled={saving}>{saving ? 'Kaydediliyor…' : 'Kaydet'}</button>
      </div>
    </form>
  );
}

function VolunteerRow({ volunteer: v, onChanged }) {
  const [editing, setEditing] = useState(false);
  const history = v.doneTasks > 0
    ? `${v.doneTasks} görev yaptı · son: ${new Date(v.lastDoneAt).toLocaleDateString('tr-TR', { day: 'numeric', month: 'long' })}`
    : 'Henüz görev yapmadı';

  return (
    <li className={styles.row}>
      <div className={styles.top}>
        <span className={ui.grow}>
          <strong>{v.fullName}</strong>
          {v.note && <span className={ui.muted}>{v.note}</span>}
          <span className={ui.muted}>{history}{v.openTasks > 0 && ` · ${v.openTasks} görevi bekliyor`}</span>
        </span>
      </div>
      <div className={styles.buttons}>
        {v.phone && <a className={ui.smallButton} href={`tel:${v.phone}`}>📞 {prettyPhone(v.phone)}</a>}
        {v.phone && <a className={`${ui.smallButton} ${styles.quiet}`} href={`https://wa.me/${internationalPhone(v.phone)}`} target="_blank" rel="noreferrer">WhatsApp</a>}
        <button type="button" className={`${ui.smallButton} ${styles.quiet}`} aria-expanded={editing} onClick={() => setEditing(!editing)}>Düzenle</button>
      </div>
      {editing && <VolunteerForm volunteer={v} onCancel={() => setEditing(false)} onSaved={onChanged} />}
    </li>
  );
}

function VolunteerForm({ volunteer, onCancel, onSaved }) {
  const editing = Boolean(volunteer);
  const [fullName, setFullName] = useState(volunteer?.fullName || '');
  const [phone, setPhone] = useState(volunteer?.phone ? prettyPhone(volunteer.phone) : '');
  const [note, setNote] = useState(volunteer?.note || '');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  async function handleSubmit(event) {
    event.preventDefault();
    setSaving(true);
    setError('');
    try {
      const body = { fullName, phone, note };
      if (editing) await api.put(`/volunteers/${volunteer.id}`, body);
      else await api.post('/volunteers', body);
      onSaved(editing ? `${fullName} güncellendi.` : `${fullName} gönüllü listesine eklendi.`);
    } catch (err) {
      setError(err.message);
      setSaving(false);
    }
  }

  async function handleRemove() {
    const ok = window.confirm(`${volunteer.fullName} listeden çıkarılsın mı? Adı ve telefonu silinir; yaptığı görevler geçmişte kalır.`);
    if (!ok) return;
    try {
      await api.delete(`/volunteers/${volunteer.id}`);
      onSaved(`${volunteer.fullName} listeden çıkarıldı.`);
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <form className={editing ? styles.panel : ui.card} onSubmit={handleSubmit} noValidate>
      {!editing && <h2>Yeni gönüllü</h2>}
      <div className={ui.row}>
        <label className={ui.field}>Adı soyadı *
          <input value={fullName} onChange={(e) => setFullName(e.target.value)} autoComplete="off" />
        </label>
        <label className={ui.field}>Telefon
          <input type="tel" inputMode="tel" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="05xx xxx xx xx" autoComplete="off" />
        </label>
      </div>
      <label className={ui.field}>Not (isteğe bağlı)
        <input value={note} onChange={(e) => setNote(e.target.value)} placeholder="Örn. Hafta sonları müsait, arabası var" />
      </label>
      {!editing && <p className={ui.muted}>Gönüllüye, bilgilerinin sadece barınak işleri için tutulacağını söyleyin (KVKK).</p>}
      {error && <p className={ui.error} role="alert">{error}</p>}
      <div className={ui.actions}>
        {editing && <button type="button" className={`${ui.secondaryButton} ${ui.dangerButton} ${styles.remove}`} onClick={handleRemove}>Listeden çıkar</button>}
        <button type="button" className={ui.secondaryButton} onClick={onCancel}>Vazgeç</button>
        <button type="submit" className={ui.primaryButton} disabled={saving}>{saving ? 'Kaydediliyor…' : 'Kaydet'}</button>
      </div>
    </form>
  );
}
