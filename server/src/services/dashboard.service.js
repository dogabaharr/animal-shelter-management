import { pool } from '../config/db.js';
import { listLowSupplies } from './supply.service.js';
import { countTasksDueToday } from './volunteer.service.js';

// Numbers for the panel home page
export async function getSummary() {
  const [[counts]] = await pool.query(`
    SELECT
      SUM(status IN ('in_shelter', 'adoptable', 'reserved')) AS in_shelter,
      SUM(status IN ('in_shelter', 'adoptable', 'reserved') AND health_status IN ('under_treatment', 'critical')) AS under_treatment,
      SUM(status = 'adopted' AND exit_date >= DATE_FORMAT(CURDATE(), '%Y-%m-01')) AS adopted_this_month,
      SUM(intake_date >= DATE_FORMAT(CURDATE(), '%Y-%m-01')) AS new_this_month
    FROM animals`);

  const [bySpecies] = await pool.query(`
    SELECT s.name, COUNT(*) AS count
      FROM animals a JOIN species s ON s.id = a.species_id
     WHERE a.status IN ('in_shelter', 'adoptable', 'reserved')
     GROUP BY s.id ORDER BY count DESC`);

  // Only the LATEST vaccination of each type per animal counts,
  // otherwise last year's record would still say "due".
  const [upcoming] = await pool.query(`
    SELECT a.id, a.name, vt.name AS vaccine, v.next_due_on
      FROM vaccinations v
      JOIN animals a ON a.id = v.animal_id
      JOIN vaccine_types vt ON vt.id = v.vaccine_type_id
     WHERE v.next_due_on <= CURDATE() + INTERVAL 7 DAY
       AND a.status IN ('in_shelter', 'adoptable', 'reserved')
       AND v.administered_on = (SELECT MAX(v2.administered_on) FROM vaccinations v2
                                 WHERE v2.animal_id = v.animal_id AND v2.vaccine_type_id = v.vaccine_type_id)
     ORDER BY v.next_due_on
     LIMIT 10`);

  const [recent] = await pool.query(
    'SELECT id, description, created_at FROM activity_logs ORDER BY id DESC LIMIT 5');

  const [[extra]] = await pool.query(`
    SELECT
      (SELECT COUNT(*) FROM adoption_applications WHERE status IN ('pending', 'reviewing', 'on_hold')) AS open_applications,
      (SELECT COUNT(*) FROM rescue_cases WHERE status NOT IN ('admitted', 'closed')) AS open_rescues,
      (SELECT COALESCE(SUM(amount), 0) FROM donations
        WHERE status = 'received' AND received_at >= DATE_FORMAT(CURDATE(), '%Y-%m-01')) AS donations_this_month`);

  return {
    openApplications: Number(extra.open_applications),
    openRescues: Number(extra.open_rescues),
    donationsThisMonth: Number(extra.donations_this_month),
    inShelter: Number(counts.in_shelter) || 0,
    underTreatment: Number(counts.under_treatment) || 0,
    adoptedThisMonth: Number(counts.adopted_this_month) || 0,
    newThisMonth: Number(counts.new_this_month) || 0,
    bySpecies: bySpecies.map((r) => ({ name: r.name, count: Number(r.count) })),
    upcomingVaccines: upcoming,
    recentActivity: recent,
    lowSupplies: await listLowSupplies(),
    volunteerTasksDue: await countTasksDueToday(),
  };
}
