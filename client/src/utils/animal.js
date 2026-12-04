// Small helpers used by several animal screens

// "#214" or "Karabaş" — how we show an animal everywhere
export function animalLabel(animal) {
  return animal.name ? animal.name : `#${animal.id}`;
}

// Rabies is valid for one year. Returns 'ok', 'soon' (within 30 days), 'late' or 'none'.
export function rabiesState(lastDate, today = new Date()) {
  if (!lastDate) return 'none';
  const due = new Date(lastDate);
  due.setFullYear(due.getFullYear() + 1);
  const daysLeft = Math.round((due - today) / 86400000);
  if (daysLeft < 0) return 'late';
  if (daysLeft <= 30) return 'soon';
  return 'ok';
}

// 2026-03-12 -> 12.03.2026 (Turkish date format)
export function formatDate(iso) {
  if (!iso) return '—';
  const [y, m, d] = iso.split('-');
  return `${d}.${m}.${y}`;
}

// Age text from a birth date: "5 aylık", "yaklaşık 3 yaşında"
export function ageText(birthDate, today = new Date()) {
  if (!birthDate) return '';
  const b = new Date(birthDate);
  const months = (today.getFullYear() - b.getFullYear()) * 12 + today.getMonth() - b.getMonth();
  if (months < 1) return 'yeni doğmuş';
  if (months < 12) return `${months} aylık`;
  return `yaklaşık ${Math.floor(months / 12)} yaşında`;
}
