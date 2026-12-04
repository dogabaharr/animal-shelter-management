// Writes a line to "Son işlemler" on the home page
export async function logActivity(conn, entityType, entityId, description) {
  await conn.query(
    "INSERT INTO activity_logs (action, entity_type, entity_id, description) VALUES ('create', ?, ?, ?)",
    [entityType, entityId, description],
  );
}
