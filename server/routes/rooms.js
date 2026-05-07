const router = require('express').Router();
const pool = require('../db/db');
const authMiddleware = require('../middleware/authMiddleware');
const roleMiddleware = require('../middleware/roleMiddleware');

router.use(authMiddleware);

router.get('/', async (req, res) => {
  try {
    const result = await pool.query('SELECT * FROM room ORDER BY room_id');
    res.json(result.rows);
  } catch (err) { res.status(500).json({ error: err.message }); }
});

router.get('/:id', async (req, res) => {
  try {
    const result = await pool.query('SELECT * FROM room WHERE room_id = $1', [req.params.id]);
    if (result.rows.length === 0) return res.status(404).json({ error: 'Not found' });
    res.json(result.rows[0]);
  } catch (err) { res.status(500).json({ error: err.message }); }
});

router.post('/', roleMiddleware('ADMIN'), async (req, res) => {
  try {
    const { room_name, room_type, capacity, dept_id } = req.body;
    const result = await pool.query(
      'INSERT INTO room (room_name, room_type, capacity, dept_id) VALUES ($1,$2,$3,$4) RETURNING *',
      [room_name, room_type, capacity || 0, dept_id]
    );
    res.status(201).json(result.rows[0]);
  } catch (err) { res.status(500).json({ error: err.message }); }
});

router.put('/:id', roleMiddleware('ADMIN'), async (req, res) => {
  try {
    const { room_name, room_type, capacity, dept_id } = req.body;
    const result = await pool.query(
      'UPDATE room SET room_name=$1, room_type=$2, capacity=$3, dept_id=$4 WHERE room_id=$5 RETURNING *',
      [room_name, room_type, capacity || 0, dept_id, req.params.id]
    );
    if (result.rows.length === 0) return res.status(404).json({ error: 'Not found' });
    res.json(result.rows[0]);
  } catch (err) { res.status(500).json({ error: err.message }); }
});

router.delete('/:id', roleMiddleware('ADMIN'), async (req, res) => {
  try {
    await pool.query('DELETE FROM room WHERE room_id = $1', [req.params.id]);
    res.json({ message: 'Deleted' });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

module.exports = router;
