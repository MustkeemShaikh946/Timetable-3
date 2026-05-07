const router = require('express').Router();
const pool = require('../db/db');
const authMiddleware = require('../middleware/authMiddleware');
const roleMiddleware = require('../middleware/roleMiddleware');

router.use(authMiddleware);

router.get('/', async (req, res) => {
  try {
    const result = await pool.query('SELECT * FROM subject ORDER BY subject_id');
    res.json(result.rows);
  } catch (err) { res.status(500).json({ error: err.message }); }
});

router.get('/:id', async (req, res) => {
  try {
    const result = await pool.query('SELECT * FROM subject WHERE subject_id = $1', [req.params.id]);
    if (result.rows.length === 0) return res.status(404).json({ error: 'Not found' });
    res.json(result.rows[0]);
  } catch (err) { res.status(500).json({ error: err.message }); }
});

router.post('/', roleMiddleware('ADMIN'), async (req, res) => {
  try {
    const { subject_name, subject_code, subject_type, lectures_per_week, practicals_per_week, dept_id } = req.body;
    const result = await pool.query(
      `INSERT INTO subject (subject_name, subject_code, subject_type, lectures_per_week, practicals_per_week, dept_id)
       VALUES ($1,$2,$3,$4,$5,$6) RETURNING *`,
      [subject_name, subject_code, subject_type, lectures_per_week || 0, practicals_per_week || 0, dept_id]
    );
    res.status(201).json(result.rows[0]);
  } catch (err) { res.status(500).json({ error: err.message }); }
});

router.put('/:id', roleMiddleware('ADMIN'), async (req, res) => {
  try {
    const { subject_name, subject_code, subject_type, lectures_per_week, practicals_per_week, dept_id } = req.body;
    const result = await pool.query(
      `UPDATE subject SET subject_name=$1, subject_code=$2, subject_type=$3,
       lectures_per_week=$4, practicals_per_week=$5, dept_id=$6 WHERE subject_id=$7 RETURNING *`,
      [subject_name, subject_code, subject_type, lectures_per_week || 0, practicals_per_week || 0, dept_id, req.params.id]
    );
    if (result.rows.length === 0) return res.status(404).json({ error: 'Not found' });
    res.json(result.rows[0]);
  } catch (err) { res.status(500).json({ error: err.message }); }
});

router.delete('/:id', roleMiddleware('ADMIN'), async (req, res) => {
  try {
    await pool.query('DELETE FROM subject WHERE subject_id = $1', [req.params.id]);
    res.json({ message: 'Deleted' });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

module.exports = router;
