const router = require('express').Router();
const pool = require('../db/db');
const authMiddleware = require('../middleware/authMiddleware');
const roleMiddleware = require('../middleware/roleMiddleware');

router.use(authMiddleware);

// GET all
router.get('/', async (req, res) => {
  try {
    const result = await pool.query('SELECT * FROM department ORDER BY dept_id');
    res.json(result.rows);
  } catch (err) { res.status(500).json({ error: err.message }); }
});

// GET by id
router.get('/:id', async (req, res) => {
  try {
    const result = await pool.query('SELECT * FROM department WHERE dept_id = $1', [req.params.id]);
    if (result.rows.length === 0) return res.status(404).json({ error: 'Not found' });
    res.json(result.rows[0]);
  } catch (err) { res.status(500).json({ error: err.message }); }
});

// POST
router.post('/', roleMiddleware('ADMIN'), async (req, res) => {
  try {
    const { dept_name, dept_code } = req.body;
    const result = await pool.query(
      'INSERT INTO department (dept_name, dept_code) VALUES ($1, $2) RETURNING *',
      [dept_name, dept_code]
    );
    res.status(201).json(result.rows[0]);
  } catch (err) { res.status(500).json({ error: err.message }); }
});

// PUT
router.put('/:id', roleMiddleware('ADMIN'), async (req, res) => {
  try {
    const { dept_name, dept_code } = req.body;
    const result = await pool.query(
      'UPDATE department SET dept_name = $1, dept_code = $2 WHERE dept_id = $3 RETURNING *',
      [dept_name, dept_code, req.params.id]
    );
    if (result.rows.length === 0) return res.status(404).json({ error: 'Not found' });
    res.json(result.rows[0]);
  } catch (err) { res.status(500).json({ error: err.message }); }
});

// DELETE
router.delete('/:id', roleMiddleware('ADMIN'), async (req, res) => {
  try {
    await pool.query('DELETE FROM department WHERE dept_id = $1', [req.params.id]);
    res.json({ message: 'Deleted' });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

module.exports = router;
