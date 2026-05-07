const router = require('express').Router();
const pool = require('../db/db');
const authMiddleware = require('../middleware/authMiddleware');
const roleMiddleware = require('../middleware/roleMiddleware');

router.use(authMiddleware);

router.get('/', async (req, res) => {
  try {
    const { division_id } = req.query;
    let query = `SELECT b.*, d.division_name FROM batch b LEFT JOIN division d ON b.division_id = d.division_id`;
    const params = [];
    if (division_id) {
      query += ' WHERE b.division_id = $1';
      params.push(division_id);
    }
    query += ' ORDER BY b.batch_id';
    const result = await pool.query(query, params);
    res.json(result.rows);
  } catch (err) { res.status(500).json({ error: err.message }); }
});

router.get('/:id', async (req, res) => {
  try {
    const result = await pool.query('SELECT * FROM batch WHERE batch_id = $1', [req.params.id]);
    if (result.rows.length === 0) return res.status(404).json({ error: 'Not found' });
    res.json(result.rows[0]);
  } catch (err) { res.status(500).json({ error: err.message }); }
});

router.post('/', roleMiddleware('ADMIN'), async (req, res) => {
  try {
    const { batch_name, division_id, strength } = req.body;
    const result = await pool.query(
      'INSERT INTO batch (batch_name, division_id, strength) VALUES ($1,$2,$3) RETURNING *',
      [batch_name, division_id, strength || 0]
    );
    res.status(201).json(result.rows[0]);
  } catch (err) { res.status(500).json({ error: err.message }); }
});

router.put('/:id', roleMiddleware('ADMIN'), async (req, res) => {
  try {
    const { batch_name, division_id, strength } = req.body;
    const result = await pool.query(
      'UPDATE batch SET batch_name=$1, division_id=$2, strength=$3 WHERE batch_id=$4 RETURNING *',
      [batch_name, division_id, strength || 0, req.params.id]
    );
    if (result.rows.length === 0) return res.status(404).json({ error: 'Not found' });
    res.json(result.rows[0]);
  } catch (err) { res.status(500).json({ error: err.message }); }
});

router.delete('/:id', roleMiddleware('ADMIN'), async (req, res) => {
  try {
    await pool.query('DELETE FROM batch WHERE batch_id = $1', [req.params.id]);
    res.json({ message: 'Deleted' });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

module.exports = router;
