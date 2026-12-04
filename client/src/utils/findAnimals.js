// Find animals by number ("214", "#214") or by name ("kara" finds Karabaş)
const lower = (text) => text.toLocaleLowerCase('tr');

export function findAnimals(animals, query, limit = 6) {
  const q = lower(query.trim().replace(/^#/, ''));
  if (!q) return [];
  return animals
    .filter((a) => String(a.id) === q || String(a.id).startsWith(q) || (a.name && lower(a.name).includes(q)))
    .sort((a, b) => Number(String(b.id) === q) - Number(String(a.id) === q)) // exact number first
    .slice(0, limit);
}

// The one animal the text clearly means, or null
export function pickAnimal(animals, query) {
  const q = lower(query.trim().replace(/^#/, ''));
  const byNumber = animals.find((a) => String(a.id) === q);
  if (byNumber) return byNumber;
  const byName = animals.filter((a) => a.name && lower(a.name) === q);
  if (byName.length === 1) return byName[0];
  const matches = findAnimals(animals, query);
  return matches.length === 1 ? matches[0] : null;
}
