const router = require('express').Router();
const pool = require('../db/db');
const authMiddleware = require('../middleware/authMiddleware');
const roleMiddleware = require('../middleware/roleMiddleware');

router.use(authMiddleware);

router.get('/', async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT ts.*, t.name as teacher_name, t.initials, s.subject_name, s.subject_code
      FROM teacher_subject ts
      JOIN teacher t ON ts.teacher_id = t.teacher_id
      JOIN subject s ON ts.subject_id = s.subject_id
      ORDER BY ts.id
    `);
    res.json(result.rows);
  } catch (err) { res.status(500).json({ error: err.message }); }
});

router.post('/', roleMiddleware('ADMIN'), async (req, res) => {
  try {
    const { teacher_id, subject_id, role } = req.body;
    const result = await pool.query(
      'INSERT INTO teacher_subject (teacher_id, subject_id, role) VALUES ($1,$2,$3) RETURNING *',
      [teacher_id, subject_id, role]
    );
    res.status(201).json(result.rows[0]);
  } catch (err) { res.status(500).json({ error: err.message }); }
});

router.delete('/:id', roleMiddleware('ADMIN'), async (req, res) => {
  try {
    await pool.query('DELETE FROM teacher_subject WHERE id = $1', [req.params.id]);
    res.json({ message: 'Deleted' });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

module.exports = router;
