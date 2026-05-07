const router = require('express').Router();
const pool = require('../db/db');
const authMiddleware = require('../middleware/authMiddleware');
const roleMiddleware = require('../middleware/roleMiddleware');

router.use(authMiddleware);

router.get('/', async (req, res) => {
  try {
    const result = await pool.query('SELECT * FROM academic_year ORDER BY year_id');
    res.json(result.rows);
  } catch (err) { res.status(500).json({ error: err.message }); }
});

router.get('/:id', async (req, res) => {
  try {
    const result = await pool.query('SELECT * FROM academic_year WHERE year_id = $1', [req.params.id]);
    if (result.rows.length === 0) return res.status(404).json({ error: 'Not found' });
    res.json(result.rows[0]);
  } catch (err) { res.status(500).json({ error: err.message }); }
});

router.post('/', roleMiddleware('ADMIN'), async (req, res) => {
  try {
    const { label, start_date, end_date, semester } = req.body;
    const result = await pool.query(
      'INSERT INTO academic_year (label, start_date, end_date, semester) VALUES ($1,$2,$3,$4) RETURNING *',
      [label, start_date, end_date, semester]
    );
    res.status(201).json(result.rows[0]);
  } catch (err) { res.status(500).json({ error: err.message }); }
});

router.put('/:id', roleMiddleware('ADMIN'), async (req, res) => {
  try {
    const { label, start_date, end_date, semester } = req.body;
    const result = await pool.query(
      'UPDATE academic_year SET label=$1, start_date=$2, end_date=$3, semester=$4 WHERE year_id=$5 RETURNING *',
      [label, start_date, end_date, semester, req.params.id]
    );
    if (result.rows.length === 0) return res.status(404).json({ error: 'Not found' });
    res.json(result.rows[0]);
  } catch (err) { res.status(500).json({ error: err.message }); }
});

router.delete('/:id', roleMiddleware('ADMIN'), async (req, res) => {
  try {
    await pool.query('DELETE FROM academic_year WHERE year_id = $1', [req.params.id]);
    res.json({ message: 'Deleted' });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

module.exports = router;
