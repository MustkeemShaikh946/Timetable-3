-- ============================================================
-- TimetableGenerator — Database Migrations
-- Run this file once against PostgreSQL to create all 17 tables.
-- ============================================================

-- 1. DEPARTMENT
CREATE TABLE IF NOT EXISTS department (
  dept_id    SERIAL PRIMARY KEY,
  dept_name  VARCHAR(120) NOT NULL,
  dept_code  VARCHAR(20)  NOT NULL UNIQUE
);

-- 2. ACADEMIC_YEAR
CREATE TABLE IF NOT EXISTS academic_year (
  year_id    SERIAL PRIMARY KEY,
  label      VARCHAR(30)  NOT NULL,
  start_date DATE         NOT NULL,
  end_date   DATE         NOT NULL,
  semester   VARCHAR(10)  NOT NULL
);

-- 3. TEACHER
CREATE TABLE IF NOT EXISTS teacher (
  teacher_id SERIAL PRIMARY KEY,
  name       VARCHAR(120) NOT NULL,
  initials   VARCHAR(10)  NOT NULL,
  email      VARCHAR(120) UNIQUE,
  dept_id    INT REFERENCES department(dept_id) ON DELETE SET NULL
);

-- 4. USERS
CREATE TABLE IF NOT EXISTS users (
  user_id       SERIAL PRIMARY KEY,
  name          VARCHAR(120)  NOT NULL,
  email         VARCHAR(120)  NOT NULL UNIQUE,
  password_hash VARCHAR(255)  NOT NULL,
  role          VARCHAR(10)   NOT NULL CHECK (role IN ('ADMIN','STAFF')),
  teacher_id    INT REFERENCES teacher(teacher_id) ON DELETE SET NULL,
  is_active     BOOLEAN DEFAULT TRUE,
  created_at    TIMESTAMP DEFAULT NOW()
);

-- 5. SUBJECT
CREATE TABLE IF NOT EXISTS subject (
  subject_id         SERIAL PRIMARY KEY,
  subject_name       VARCHAR(150)  NOT NULL,
  subject_code       VARCHAR(20)   NOT NULL,
  subject_type       VARCHAR(20)   NOT NULL CHECK (subject_type IN ('THEORY','LAB','TUTORIAL','ELECTIVE')),
  lectures_per_week  INT DEFAULT 0,
  practicals_per_week INT DEFAULT 0,
  dept_id            INT REFERENCES department(dept_id) ON DELETE SET NULL
);

-- 6. TEACHER_SUBJECT
CREATE TABLE IF NOT EXISTS teacher_subject (
  id         SERIAL PRIMARY KEY,
  teacher_id INT NOT NULL REFERENCES teacher(teacher_id) ON DELETE CASCADE,
  subject_id INT NOT NULL REFERENCES subject(subject_id) ON DELETE CASCADE,
  role       VARCHAR(30) NOT NULL CHECK (role IN ('SUBJECT_INCHARGE','PRACTICAL_INCHARGE'))
);

-- 7. ROOM
CREATE TABLE IF NOT EXISTS room (
  room_id   SERIAL PRIMARY KEY,
  room_name VARCHAR(60)  NOT NULL,
  room_type VARCHAR(20)  NOT NULL CHECK (room_type IN ('CLASSROOM','LAB')),
  capacity  INT DEFAULT 0,
  dept_id   INT REFERENCES department(dept_id) ON DELETE SET NULL
);

-- 8. TIME_SLOT
CREATE TABLE IF NOT EXISTS time_slot (
  slot_id    SERIAL PRIMARY KEY,
  start_time VARCHAR(10)  NOT NULL,
  end_time   VARCHAR(10)  NOT NULL,
  slot_type  VARCHAR(10)  NOT NULL CHECK (slot_type IN ('LECTURE','BREAK')),
  slot_order INT NOT NULL UNIQUE
);

-- 9. DIVISION
CREATE TABLE IF NOT EXISTS division (
  division_id   SERIAL PRIMARY KEY,
  division_name VARCHAR(60) NOT NULL,
  year_id       INT REFERENCES academic_year(year_id) ON DELETE SET NULL,
  dept_id       INT REFERENCES department(dept_id) ON DELETE SET NULL,
  strength      INT DEFAULT 0
);

-- 10. BATCH
CREATE TABLE IF NOT EXISTS batch (
  batch_id      SERIAL PRIMARY KEY,
  batch_name    VARCHAR(20) NOT NULL,
  division_id   INT NOT NULL REFERENCES division(division_id) ON DELETE CASCADE,
  strength      INT DEFAULT 0
);

-- 11. TIMETABLE
CREATE TABLE IF NOT EXISTS timetable (
  timetable_id   SERIAL PRIMARY KEY,
  division_id    INT NOT NULL REFERENCES division(division_id) ON DELETE CASCADE,
  year_id        INT NOT NULL REFERENCES academic_year(year_id) ON DELETE CASCADE,
  status         VARCHAR(15) NOT NULL DEFAULT 'DRAFT' CHECK (status IN ('DRAFT','PUBLISHED')),
  effective_from DATE,
  effective_to   DATE,
  generated_at   TIMESTAMP DEFAULT NOW()
);

-- 12. TIMETABLE_ENTRY
CREATE TABLE IF NOT EXISTS timetable_entry (
  entry_id      SERIAL PRIMARY KEY,
  timetable_id  INT NOT NULL REFERENCES timetable(timetable_id) ON DELETE CASCADE,
  day_of_week   VARCHAR(12) NOT NULL,
  slot_id       INT NOT NULL REFERENCES time_slot(slot_id) ON DELETE CASCADE,
  subject_id    INT REFERENCES subject(subject_id) ON DELETE SET NULL,
  teacher_id    INT REFERENCES teacher(teacher_id) ON DELETE SET NULL,
  room_id       INT REFERENCES room(room_id) ON DELETE SET NULL,
  entry_type    VARCHAR(10) NOT NULL CHECK (entry_type IN ('LECTURE','LAB','FREE','BREAK')),
  display_color VARCHAR(30),
  is_lab        BOOLEAN DEFAULT FALSE
);

-- 13. BATCH_ENTRY
CREATE TABLE IF NOT EXISTS batch_entry (
  id       SERIAL PRIMARY KEY,
  entry_id INT NOT NULL REFERENCES timetable_entry(entry_id) ON DELETE CASCADE,
  batch_id INT NOT NULL REFERENCES batch(batch_id) ON DELETE CASCADE
);

-- 14. LAB_ROTATION
CREATE TABLE IF NOT EXISTS lab_rotation (
  rotation_id SERIAL PRIMARY KEY,
  timetable_id INT NOT NULL REFERENCES timetable(timetable_id) ON DELETE CASCADE,
  batch_id     INT NOT NULL REFERENCES batch(batch_id) ON DELETE CASCADE,
  subject_id   INT NOT NULL REFERENCES subject(subject_id) ON DELETE CASCADE,
  room_id      INT NOT NULL REFERENCES room(room_id) ON DELETE CASCADE,
  teacher_id   INT NOT NULL REFERENCES teacher(teacher_id) ON DELETE CASCADE,
  day_of_week  VARCHAR(12) NOT NULL,
  slot_id      INT NOT NULL REFERENCES time_slot(slot_id) ON DELETE CASCADE,
  week_number  INT NOT NULL
);

-- 15. SUBJECT_HOURS_REQUIRED
CREATE TABLE IF NOT EXISTS subject_hours_required (
  id                   SERIAL PRIMARY KEY,
  timetable_id         INT NOT NULL REFERENCES timetable(timetable_id) ON DELETE CASCADE,
  subject_id           INT NOT NULL REFERENCES subject(subject_id) ON DELETE CASCADE,
  division_id          INT NOT NULL REFERENCES division(division_id) ON DELETE CASCADE,
  lectures_required    INT DEFAULT 0,
  practicals_required  INT DEFAULT 0
);

-- 16. TEACHER_AVAILABILITY
CREATE TABLE IF NOT EXISTS teacher_availability (
  id           SERIAL PRIMARY KEY,
  teacher_id   INT NOT NULL REFERENCES teacher(teacher_id) ON DELETE CASCADE,
  day_of_week  VARCHAR(12) NOT NULL,
  slot_id      INT NOT NULL REFERENCES time_slot(slot_id) ON DELETE CASCADE,
  is_available BOOLEAN DEFAULT TRUE
);

-- 17. CONSTRAINT_VIOLATION
CREATE TABLE IF NOT EXISTS constraint_violation (
  id              SERIAL PRIMARY KEY,
  timetable_id    INT NOT NULL REFERENCES timetable(timetable_id) ON DELETE CASCADE,
  violation_type  VARCHAR(60) NOT NULL,
  description     TEXT,
  entry_id        INT REFERENCES timetable_entry(entry_id) ON DELETE SET NULL,
  severity        VARCHAR(10) NOT NULL CHECK (severity IN ('ERROR','WARNING'))
);

-- INDEXES for performance
CREATE INDEX IF NOT EXISTS idx_timetable_entry_day_slot ON timetable_entry(timetable_id, day_of_week, slot_id);
CREATE INDEX IF NOT EXISTS idx_timetable_entry_teacher  ON timetable_entry(teacher_id, day_of_week, slot_id);
CREATE INDEX IF NOT EXISTS idx_timetable_entry_room     ON timetable_entry(room_id, day_of_week, slot_id);
CREATE INDEX IF NOT EXISTS idx_teacher_availability     ON teacher_availability(teacher_id, day_of_week, slot_id);
CREATE INDEX IF NOT EXISTS idx_batch_entry_entry        ON batch_entry(entry_id);
CREATE INDEX IF NOT EXISTS idx_lab_rotation_timetable   ON lab_rotation(timetable_id);
