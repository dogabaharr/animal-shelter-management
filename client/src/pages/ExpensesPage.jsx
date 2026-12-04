// Expenses: only staff see this page. Shows where the money went this month.
import EmptyState from '../components/EmptyState.jsx';
import { useState } from 'react';
import ChoiceChips from '../components/ChoiceChips.jsx';
import MonthNav from '../components/MonthNav.jsx';
import { api } from '../api/client.js';
import { useApi } from '../hooks/useApi.js';
import { formatMoney, monthName, thisMonth, today } from '../utils/format.js';
import { formatDate } from '../utils/animal.js';
import ui from '../styles/ui.module.css';

export default function ExpensesPage() {
  const [month, setMonth] = useState(thisMonth());
  const { data, error, reload } = useApi(`/expenses?month=${month}`);
  const [showForm, setShowForm] = useState(false);
  const [message, setMessage] = useState('');
  const max = Math.max(1, ...(data?.byCategory.map((c) => c.amount) || [1]));

  return (
    <div className={ui.page}>
      <div className={ui.header}>
        <div>
          <h1>Giderler</h1>
          <p className={ui.muted}>Bu sayfa sadece panelde görünür, açık sitede yer almaz.</p>
        </div>
        {!showForm && (
          <button type="button" className={ui.primaryButton} onClick={() => { setShowForm(true); setMessage(''); }}>
            + Gider ekle
          </button>
        )}
      </div>

      {message && <p className={ui.success} role="status">{message}</p>}
      {showForm && (
        <ExpenseForm
          onCancel={() => setShowForm(false)}
          onSaved={(text) => { setShowForm(false); setMessage(text); reload(); }}
        />
      )}
      {error && <p className={ui.error} role="alert">{error}</p>}

      <section className={ui.card}>
        <div className={ui.header}>
          <div className={ui.total}>
            <strong>{data ? formatMoney(data.total) : '…'}</strong>
            <span className={ui.muted}>{monthName(month)} toplam gider</span>
          </div>
          <MonthNav month={month} onChange={setMonth} />
        </div>
        {data?.byCategory.map((c) => (
          <div key={c.name} className={ui.barRow}>
            <span>{c.name}</span>
            <span className={ui.barTrack}><span className={ui.barFill} style={{ width: `${(c.amount / max) * 100}%` }} /></span>
            <strong>{formatMoney(c.amount)}</strong>
          </div>
        ))}
      </section>

      <section className={ui.card}>
        <h2>Bu ayın giderleri</h2>
        {data && data.expenses.length === 0 && (
          <EmptyState icon="🧾" title="Bu ay henüz gider yazılmadı" text="Mama, veteriner, ilaç gibi harcamaları &quot;Gider ekle&quot; ile yazın; ay sonunda nereye ne gittiğini görürsünüz." />
        )}
        <ul className={ui.list}>
          {data?.expenses.map((e) => (
            <li key={e.id} className={ui.item}>
              <span className={ui.grow}>
                <strong>{e.category}</strong>
                <span className={ui.muted}>{formatDate(e.spent_on)}{e.description ? ` · ${e.description}` : ''}</span>
              </span>
              <span className={ui.amount}>{formatMoney(e.amount)}</span>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}

function ExpenseForm({ onCancel, onSaved }) {
  const { data: categories } = useApi('/expense-categories');
  const [category, setCategory] = useState('Mama');
  const [amount, setAmount] = useState('');
  const [date, setDate] = useState(today());
  const [description, setDescription] = useState('');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  async function handleSubmit(event) {
    event.preventDefault();
    const categoryId = categories?.find((c) => c.name === category)?.id;
    setSaving(true);
    setError('');
    try {
      await api.post('/expenses', { amount, categoryId, date, description });
      onSaved(`${category} gideri kaydedildi: ${formatMoney(amount)}.`);
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <form className={ui.card} onSubmit={handleSubmit} noValidate>
      <h2>Yeni gider</h2>
      <div className={ui.field}>Ne için? *
        <ChoiceChips label="Gider türü" options={categories?.map((c) => c.name) || []} value={category} onChange={setCategory} />
      </div>
      <div className={ui.row}>
        <label className={ui.field}>Tutar (TL) *
          <input type="number" inputMode="decimal" min="1" value={amount} onChange={(e) => setAmount(e.target.value)} />
        </label>
        <label className={ui.field}>Tarih *
          <input type="date" value={date} max={today()} onChange={(e) => setDate(e.target.value)} />
        </label>
      </div>
      <label className={ui.field}>Açıklama (isteğe bağlı)
        <input value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Örn. 10 çuval mama" />
      </label>
      {error && <p className={ui.error} role="alert">{error}</p>}
      <div className={ui.actions}>
        <button type="button" className={ui.secondaryButton} onClick={onCancel}>Vazgeç</button>
        <button type="submit" className={ui.primaryButton} disabled={saving}>{saving ? 'Kaydediliyor…' : 'Kaydet'}</button>
      </div>
    </form>
  );
}
