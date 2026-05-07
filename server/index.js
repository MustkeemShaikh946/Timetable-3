require('dotenv').config();
const express = require('express');
const cors = require('cors');
const app = express();

app.use(cors({ origin: 'http://localhost:5173', credentials: true }));
app.use(express.json());

// Routes
app.use('/api/auth',                 require('./routes/auth'));
app.use('/api/departments',          require('./routes/departments'));
app.use('/api/academic-years',       require('./routes/academicYears'));
app.use('/api/subjects',             require('./routes/subjects'));
app.use('/api/teachers',             require('./routes/teachers'));
app.use('/api/rooms',                require('./routes/rooms'));
app.use('/api/timeslots',            require('./routes/timeslots'));
app.use('/api/divisions',            require('./routes/divisions'));
app.use('/api/batches',              require('./routes/batches'));
app.use('/api/teacher-subjects',     require('./routes/teacherSubjects'));
app.use('/api/teacher-availability', require('./routes/teacherAvailability'));
app.use('/api/users',                require('./routes/users'));
app.use('/api/timetable',            require('./routes/timetable'));

// Health check
app.get('/api/health', (req, res) => res.json({ status: 'ok' }));

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});
