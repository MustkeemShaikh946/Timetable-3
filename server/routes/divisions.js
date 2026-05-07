const router = require('express').Router();
const pool = require('../db/db');
const authMiddleware = require('../middleware/authMiddleware');
const roleMiddleware = require('../middleware/roleMiddleware');

router.use(authMiddleware);

// --- DIVISIONS ---
router.get('/', async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT d.*, ay.label as year_label, dep.dept_name
      FROM division d
      LEFT JOIN academic_year ay ON d.year_id = ay.year_id
      LEFT JOIN department dep ON d.dept_id = dep.dept_id
      ORDER BY d.division_id
    `);
    res.json(result.rows);
  } catch (err) { res.status(500).json({ error: err.message }); }
});

router.get('/:id', async (req, res) => {
  try {
    const result = await pool.query('SELECT * FROM division WHERE division_id = $1', [req.params.id]);
    if (result.rows.length === 0) return res.status(404).json({ error: 'Not found' });
    res.json(result.rows[0]);
  } catch (err) { res.status(500).json({ error: err.message }); }
});

router.post('/', roleMiddleware('ADMIN'), async (req, res) => {
  try {
    const { division_name, year_id, dept_id, strength } = req.body;
    const result = await pool.query(
      'INSERT INTO division (division_name, year_id, dept_id, strength) VALUES ($1,$2,$3,$4) RETURNING *',
      [division_name, year_id, dept_id, strength || 0]
    );
    res.status(201).json(result.rows[0]);
  } catch (err) { res.status(500).json({ error: err.message }); }
});

router.put('/:id', roleMiddleware('ADMIN'), async (req, res) => {
  try {
    const { division_name, year_id, dept_id, strength } = req.body;
    const result = await pool.query(
      'UPDATE division SET division_name=$1, year_id=$2, dept_id=$3, strength=$4 WHERE division_id=$5 RETURNING *',
      [division_name, year_id, dept_id, strength || 0, req.params.id]
    );
    if (result.rows.length === 0) return res.status(404).json({ error: 'Not found' });
    res.json(result.rows[0]);
  } catch (err) { res.status(500).json({ error: err.message }); }
});

router.delete('/:id', roleMiddleware('ADMIN'), async (req, res) => {
  try {
    await pool.query('DELETE FROM division WHERE division_id = $1', [req.params.id]);
    res.json({ message: 'Deleted' });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

module.exports = router;
