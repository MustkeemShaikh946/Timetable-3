const router = require('express').Router();
const pool = require('../db/db');
const authMiddleware = require('../middleware/authMiddleware');
const roleMiddleware = require('../middleware/roleMiddleware');
const { generateTimetable } = require('../algo/scheduler');

router.use(authMiddleware);

// POST /api/timetable/generate — runs the scheduling algorithm
router.post('/generate', roleMiddleware('ADMIN'), async (req, res) => {
  try {
    const { division_id, year_id } = req.body;
    if (!division_id || !year_id) {
      return res.status(400).json({ error: 'division_id and year_id are required.' });
    }
    const result = await generateTimetable(division_id, year_id);
    res.json(result);
  } catch (err) {
    console.error('Generate error:', err);
    res.status(500).json({ error: err.message });
  }
});

// GET /api/timetable — list all timetables
router.get('/', async (req, res) => {
  try {
    const { rows } = await pool.query(`
      SELECT t.*, d.division_name, ay.label as year_label
      FROM timetable t
      JOIN division d ON t.division_id = d.division_id
      JOIN academic_year ay ON t.year_id = ay.year_id
      ORDER BY t.generated_at DESC
    `);
    res.json(rows);
  } catch (err) { res.status(500).json({ error: err.message }); }
});

// GET /api/timetable/:id
router.get('/:id', async (req, res) => {
  try {
    const { rows } = await pool.query(`
      SELECT t.*, d.division_name, d.strength, ay.label as year_label, ay.semester,
             dep.dept_name, dep.dept_code
      FROM timetable t
      JOIN division d ON t.division_id = d.division_id
      JOIN academic_year ay ON t.year_id = ay.year_id
      JOIN department dep ON d.dept_id = dep.dept_id
      WHERE t.timetable_id = $1
    `, [req.params.id]);
    if (rows.length === 0) return res.status(404).json({ error: 'Not found' });
    res.json(rows[0]);
  } catch (err) { res.status(500).json({ error: err.message }); }
});

// GET /api/timetable/:id/grid — formatted grid JSON for display
router.get('/:id/grid', async (req, res) => {
  try {
    const timetableId = req.params.id;

    // Get timetable meta
    const { rows: ttRows } = await pool.query(`
      SELECT t.*, d.division_name, d.strength, ay.label as year_label, ay.semester,
             dep.dept_name, dep.dept_code
      FROM timetable t
      JOIN division d ON t.division_id = d.division_id
      JOIN academic_year ay ON t.year_id = ay.year_id
      JOIN department dep ON d.dept_id = dep.dept_id
      WHERE t.timetable_id = $1
    `, [timetableId]);
    if (ttRows.length === 0) return res.status(404).json({ error: 'Not found' });

    // Get all entries with related data
    const { rows: entries } = await pool.query(`
      SELECT te.*,
             s.subject_name, s.subject_code, s.subject_type,
             t.name as teacher_name, t.initials as teacher_initials,
             r.room_name, r.room_type,
             ts.start_time, ts.end_time, ts.slot_order, ts.slot_type
      FROM timetable_entry te
      LEFT JOIN subject s ON te.subject_id = s.subject_id
      LEFT JOIN teacher t ON te.teacher_id = t.teacher_id
      LEFT JOIN room r ON te.room_id = r.room_id
      JOIN time_slot ts ON te.slot_id = ts.slot_id
      WHERE te.timetable_id = $1
      ORDER BY ts.slot_order
    `, [timetableId]);

    // Get batch entries
    const { rows: batchEntries } = await pool.query(`
      SELECT be.*, b.batch_name
      FROM batch_entry be
      JOIN batch b ON be.batch_id = b.batch_id
      JOIN timetable_entry te ON be.entry_id = te.entry_id
      WHERE te.timetable_id = $1
    `, [timetableId]);

    // Get time slots
    const { rows: timeSlots } = await pool.query('SELECT * FROM time_slot ORDER BY slot_order');

    // Get subject legend (teachers for subjects)
    const { rows: legend } = await pool.query(`
      SELECT s.subject_name, s.subject_code,
             string_agg(DISTINCT CASE WHEN ts.role = 'SUBJECT_INCHARGE' THEN t.name END, ', ') as subject_incharge,
             string_agg(DISTINCT CASE WHEN ts.role = 'PRACTICAL_INCHARGE' THEN t.name END, ', ') as practical_incharge
      FROM subject s
      JOIN teacher_subject ts ON s.subject_id = ts.subject_id
      JOIN teacher t ON ts.teacher_id = t.teacher_id
      JOIN division d ON s.dept_id = d.dept_id
      WHERE d.division_id = $1
      GROUP BY s.subject_id, s.subject_name, s.subject_code
      ORDER BY s.subject_code
    `, [ttRows[0].division_id]);

    // Build batch map for entries
    const batchMap = {};
    batchEntries.forEach(be => {
      if (!batchMap[be.entry_id]) batchMap[be.entry_id] = [];
      batchMap[be.entry_id].push(be.batch_name);
    });

    // Attach batch info to entries
    const enrichedEntries = entries.map(e => ({
      ...e,
      batches: batchMap[e.entry_id] || [],
    }));

    res.json({
      timetable: ttRows[0],
      entries: enrichedEntries,
      timeSlots,
      legend,
    });
  } catch (err) {
    console.error('Grid error:', err);
    res.status(500).json({ error: err.message });
  }
});

// PATCH /api/timetable/:id/publish
router.patch('/:id/publish', roleMiddleware('ADMIN'), async (req, res) => {
  try {
    const { rows } = await pool.query(
      "UPDATE timetable SET status = 'PUBLISHED' WHERE timetable_id = $1 RETURNING *",
      [req.params.id]
    );
    if (rows.length === 0) return res.status(404).json({ error: 'Not found' });
    res.json(rows[0]);
  } catch (err) { res.status(500).json({ error: err.message }); }
});

// GET /api/timetable/:id/violations
router.get('/:id/violations', async (req, res) => {
  try {
    const { rows } = await pool.query(`
      SELECT cv.*, te.day_of_week, te.slot_id,
             s.subject_code, ts.start_time, ts.end_time
      FROM constraint_violation cv
      LEFT JOIN timetable_entry te ON cv.entry_id = te.entry_id
      LEFT JOIN subject s ON te.subject_id = s.subject_id
      LEFT JOIN time_slot ts ON te.slot_id = ts.slot_id
      WHERE cv.timetable_id = $1
      ORDER BY cv.severity, cv.id
    `, [req.params.id]);
    res.json(rows);
  } catch (err) { res.status(500).json({ error: err.message }); }
});

// PUT /api/timetable/entry/:entry_id — manual override
router.put('/entry/:entry_id', roleMiddleware('ADMIN'), async (req, res) => {
  try {
    const { subject_id, teacher_id, room_id, entry_type, display_color, is_lab } = req.body;
    const { rows } = await pool.query(`
      UPDATE timetable_entry
      SET subject_id=$1, teacher_id=$2, room_id=$3, entry_type=$4, display_color=$5, is_lab=$6
      WHERE entry_id=$7 RETURNING *
    `, [subject_id, teacher_id, room_id, entry_type, display_color, is_lab, req.params.entry_id]);
    if (rows.length === 0) return res.status(404).json({ error: 'Not found' });
    res.json(rows[0]);
  } catch (err) { res.status(500).json({ error: err.message }); }
});

// GET /api/timetable/staff/:teacher_id — teacher's own timetable
router.get('/staff/:teacher_id', async (req, res) => {
  try {
    // Staff can only view their own
    if (req.user.role === 'STAFF' && req.user.teacher_id !== parseInt(req.params.teacher_id)) {
      return res.status(403).json({ error: 'Access denied.' });
    }
    const { rows } = await pool.query(`
      SELECT te.*, s.subject_name, s.subject_code,
             r.room_name, ts.start_time, ts.end_time, ts.slot_order, ts.slot_type,
             tt.status, d.division_name
      FROM timetable_entry te
      JOIN timetable tt ON te.timetable_id = tt.timetable_id
      JOIN division d ON tt.division_id = d.division_id
      LEFT JOIN subject s ON te.subject_id = s.subject_id
      LEFT JOIN room r ON te.room_id = r.room_id
      JOIN time_slot ts ON te.slot_id = ts.slot_id
      WHERE te.teacher_id = $1 AND tt.status = 'PUBLISHED'
      ORDER BY te.day_of_week, ts.slot_order
    `, [req.params.teacher_id]);
    res.json(rows);
  } catch (err) { res.status(500).json({ error: err.message }); }
});

// DELETE /api/timetable/:id
router.delete('/:id', roleMiddleware('ADMIN'), async (req, res) => {
  try {
    await pool.query('DELETE FROM timetable WHERE timetable_id = $1', [req.params.id]);
    res.json({ message: 'Deleted' });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

module.exports = router;
