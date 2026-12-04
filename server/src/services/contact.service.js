// People outside the shelter (adopters, reporters).
// The same phone number always points to the same person.
export async function findOrCreateContact(conn, { fullName, phone }, consentMethod = 'verbal') {
  const [found] = await conn.query('SELECT id FROM contacts WHERE phone = ? LIMIT 1', [phone]);
  if (found.length > 0) return found[0].id;
  // Staff enter details over the phone ("verbal"); the website form records "web_form"
  const [result] = await conn.query(
    'INSERT INTO contacts (full_name, phone, kvkk_consent_at, consent_method) VALUES (?, ?, NOW(), ?)',
    [fullName, phone, consentMethod],
  );
  return result.insertId;
}
