const router = require('express').Router();
const pool = require('../db/db');
const authMiddleware = require('../middleware/authMiddleware');
const roleMiddleware = require('../middleware/roleMiddleware');

router.use(authMiddleware);

// GET all availability for a teacher or all
router.get('/', async (req, res) => {
  try {
    const { teacher_id } = req.query;
    let query = `SELECT ta.*, t.name as teacher_name, ts.start_time, ts.end_time, ts.slot_order
                 FROM teacher_availability ta
                 JOIN teacher t ON ta.teacher_id = t.teacher_id
                 JOIN time_slot ts ON ta.slot_id = ts.slot_id`;
    const params = [];
    if (teacher_id) {
      query += ' WHERE ta.teacher_id = $1';
      params.push(teacher_id);
    }
    query += ' ORDER BY ta.teacher_id, ta.day_of_week, ts.slot_order';
    const result = await pool.query(query, params);
    res.json(result.rows);
  } catch (err) { res.status(500).json({ error: err.message }); }
});

// POST — batch upsert: toggle availability
router.post('/', roleMiddleware('ADMIN'), async (req, res) => {
  try {
    const { teacher_id, day_of_week, slot_id, is_available } = req.body;
    // Upsert
    const existing = await pool.query(
      'SELECT id FROM teacher_availability WHERE teacher_id=$1 AND day_of_week=$2 AND slot_id=$3',
      [teacher_id, day_of_week, slot_id]
    );
    let result;
    if (existing.rows.length > 0) {
      result = await pool.query(
        'UPDATE teacher_availability SET is_available=$1 WHERE id=$2 RETURNING *',
        [is_available, existing.rows[0].id]
      );
    } else {
      result = await pool.query(
        'INSERT INTO teacher_availability (teacher_id, day_of_week, slot_id, is_available) VALUES ($1,$2,$3,$4) RETURNING *',
        [teacher_id, day_of_week, slot_id, is_available]
      );
    }
    res.json(result.rows[0]);
  } catch (err) { res.status(500).json({ error: err.message }); }
});

// PUT
router.put('/:id', roleMiddleware('ADMIN'), async (req, res) => {
  try {
    const { is_available } = req.body;
    const result = await pool.query(
      'UPDATE teacher_availability SET is_available=$1 WHERE id=$2 RETURNING *',
      [is_available, req.params.id]
    );
    if (result.rows.length === 0) return res.status(404).json({ error: 'Not found' });
    res.json(result.rows[0]);
  } catch (err) { res.status(500).json({ error: err.message }); }
});

module.exports = router;
