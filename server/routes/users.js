const router = require('express').Router();
const pool = require('../db/db');
const authMiddleware = require('../middleware/authMiddleware');
const roleMiddleware = require('../middleware/roleMiddleware');
const { hashPassword } = require('../utils/passwordHash');

router.use(authMiddleware);

router.get('/', roleMiddleware('ADMIN'), async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT u.user_id, u.name, u.email, u.role, u.teacher_id, u.is_active, u.created_at, t.name as teacher_name
       FROM users u LEFT JOIN teacher t ON u.teacher_id = t.teacher_id ORDER BY u.user_id`
    );
    res.json(result.rows);
  } catch (err) { res.status(500).json({ error: err.message }); }
});

router.get('/:id', roleMiddleware('ADMIN'), async (req, res) => {
  try {
    const result = await pool.query(
      'SELECT user_id, name, email, role, teacher_id, is_active, created_at FROM users WHERE user_id = $1',
      [req.params.id]
    );
    if (result.rows.length === 0) return res.status(404).json({ error: 'Not found' });
    res.json(result.rows[0]);
  } catch (err) { res.status(500).json({ error: err.message }); }
});

router.post('/', roleMiddleware('ADMIN'), async (req, res) => {
  try {
    const { name, email, password, role, teacher_id, is_active } = req.body;
    if (!password || password.length < 6) return res.status(400).json({ error: 'Password must be at least 6 characters.' });
    const password_hash = await hashPassword(password);
    const result = await pool.query(
      `INSERT INTO users (name, email, password_hash, role, teacher_id, is_active)
       VALUES ($1,$2,$3,$4,$5,$6) RETURNING user_id, name, email, role, teacher_id, is_active, created_at`,
      [name, email, password_hash, role || 'STAFF', teacher_id || null, is_active !== false]
    );
    res.status(201).json(result.rows[0]);
  } catch (err) { res.status(500).json({ error: err.message }); }
});

router.put('/:id', roleMiddleware('ADMIN'), async (req, res) => {
  try {
    const { name, email, role, teacher_id, is_active, password } = req.body;
    let query, params;
    if (password && password.length >= 6) {
      const password_hash = await hashPassword(password);
      query = `UPDATE users SET name=$1, email=$2, role=$3, teacher_id=$4, is_active=$5, password_hash=$6
               WHERE user_id=$7 RETURNING user_id, name, email, role, teacher_id, is_active, created_at`;
      params = [name, email, role, teacher_id || null, is_active, password_hash, req.params.id];
    } else {
      query = `UPDATE users SET name=$1, email=$2, role=$3, teacher_id=$4, is_active=$5
               WHERE user_id=$6 RETURNING user_id, name, email, role, teacher_id, is_active, created_at`;
      params = [name, email, role, teacher_id || null, is_active, req.params.id];
    }
    const result = await pool.query(query, params);
    if (result.rows.length === 0) return res.status(404).json({ error: 'Not found' });
    res.json(result.rows[0]);
  } catch (err) { res.status(500).json({ error: err.message }); }
});

router.delete('/:id', roleMiddleware('ADMIN'), async (req, res) => {
  try {
    await pool.query('DELETE FROM users WHERE user_id = $1', [req.params.id]);
    res.json({ message: 'Deleted' });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

module.exports = router;
