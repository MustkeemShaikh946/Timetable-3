-- ============================================================
-- TimetableGenerator — Seed Data
-- Run this AFTER migrations.sql
-- ============================================================

-- TIME SLOTS
INSERT INTO time_slot (start_time, end_time, slot_type, slot_order) VALUES
  ('09:15', '10:15', 'LECTURE', 1),
  ('10:15', '11:15', 'LECTURE', 2),
  ('11:15', '11:30', 'BREAK',   3),
  ('11:30', '12:30', 'LECTURE', 4),
  ('12:30', '01:30', 'LECTURE', 5),
  ('01:30', '02:30', 'BREAK',   6),
  ('02:30', '03:30', 'LECTURE', 7),
  ('03:30', '04:30', 'LECTURE', 8)
ON CONFLICT DO NOTHING;

-- DEPARTMENT
INSERT INTO department (dept_name, dept_code) VALUES
  ('Computer Science and Engineering', 'CSE')
ON CONFLICT DO NOTHING;

-- ACADEMIC YEAR
INSERT INTO academic_year (label, start_date, end_date, semester) VALUES
  ('2025-26', '2025-07-01', '2026-06-30', 'II')
ON CONFLICT DO NOTHING;

-- SUBJECTS  (dept_id = 1 → CSE)
INSERT INTO subject (subject_name, subject_code, subject_type, lectures_per_week, practicals_per_week, dept_id) VALUES
  ('Automata Theory',                          'AT',     'THEORY',   3, 0, 1),
  ('Operating System',                         'OS',     'THEORY',   3, 0, 1),
  ('Computer Networks',                        'CN',     'THEORY',   3, 1, 1),
  ('Computer Organization & Microcontroller',  'COM',    'THEORY',   3, 0, 1),
  ('Python Programming',                       'PYTHON', 'LAB',      2, 1, 1),
  ('OE-1 Internet of Things',                  'OE',     'ELECTIVE', 3, 0, 1),
  ('MDM-2 Data Analytics with R/Python',       'MDM',    'THEORY',   3, 0, 1),
  ('Modern Indian Languages: Marathi',         'MIL',    'THEORY',   1, 0, 1),
  ('Soft Skills',                              'SS',     'TUTORIAL', 0, 1, 1),
  ('Mini Project-1',                           'MP',     'TUTORIAL', 0, 1, 1)
ON CONFLICT DO NOTHING;

-- TEACHERS
INSERT INTO teacher (name, initials, email, dept_id) VALUES
  ('Prof. M.S. Bhosale',    'MSB', 'msb@college.edu',  1),
  ('Prof. A.A. Deshmukh',   'AAD', 'aad@college.edu',  1),
  ('Prof. R.G. Hiregouder', 'RGH', 'rgh@college.edu',  1),
  ('Prof. Savitha S',       'SMA', 'sma@college.edu',  1),
  ('Prof. I.I. Tamboli',    'IIT', 'iit@college.edu',  1),
  ('Prof. P.V. Nalwade',    'PVN', 'pvn@college.edu',  1),
  ('Prof. R. Shikkeri',     'RCS', 'rcs@college.edu',  1),
  ('Prof. T.H.Patil',       'THP', 'thp@college.edu',  1),
  ('Prof. DPP',             'DPP', 'dpp@college.edu',  1)
ON CONFLICT DO NOTHING;

-- TEACHER_SUBJECT assignments
-- AT → MSB (SUBJECT_INCHARGE)
INSERT INTO teacher_subject (teacher_id, subject_id, role) VALUES (1, 1, 'SUBJECT_INCHARGE');
-- OS → AAD (SUBJECT_INCHARGE)
INSERT INTO teacher_subject (teacher_id, subject_id, role) VALUES (2, 2, 'SUBJECT_INCHARGE');
-- MIL → AAD
INSERT INTO teacher_subject (teacher_id, subject_id, role) VALUES (2, 8, 'SUBJECT_INCHARGE');
-- CN → RGH (SUBJECT_INCHARGE + PRACTICAL)
INSERT INTO teacher_subject (teacher_id, subject_id, role) VALUES (3, 3, 'SUBJECT_INCHARGE');
INSERT INTO teacher_subject (teacher_id, subject_id, role) VALUES (3, 3, 'PRACTICAL_INCHARGE');
-- COM → SMA (SUBJECT_INCHARGE)
INSERT INTO teacher_subject (teacher_id, subject_id, role) VALUES (4, 4, 'SUBJECT_INCHARGE');
-- MP → SMA
INSERT INTO teacher_subject (teacher_id, subject_id, role) VALUES (4, 10, 'PRACTICAL_INCHARGE');
-- PYTHON → IIT (SUBJECT_INCHARGE + PRACTICAL A1,A2)
INSERT INTO teacher_subject (teacher_id, subject_id, role) VALUES (5, 5, 'SUBJECT_INCHARGE');
INSERT INTO teacher_subject (teacher_id, subject_id, role) VALUES (5, 5, 'PRACTICAL_INCHARGE');
-- OE → PVN
INSERT INTO teacher_subject (teacher_id, subject_id, role) VALUES (6, 6, 'SUBJECT_INCHARGE');
-- MDM → RCS
INSERT INTO teacher_subject (teacher_id, subject_id, role) VALUES (7, 7, 'SUBJECT_INCHARGE');
-- SS → THP (PRACTICAL A1)
INSERT INTO teacher_subject (teacher_id, subject_id, role) VALUES (8, 9, 'PRACTICAL_INCHARGE');
-- SS → MSB (PRACTICAL A2)
INSERT INTO teacher_subject (teacher_id, subject_id, role) VALUES (1, 9, 'PRACTICAL_INCHARGE');
-- SS → DPP (PRACTICAL A3)
INSERT INTO teacher_subject (teacher_id, subject_id, role) VALUES (9, 9, 'PRACTICAL_INCHARGE');

-- ROOMS
INSERT INTO room (room_name, room_type, capacity, dept_id) VALUES
  ('CR-CS-01',  'CLASSROOM', 60, 1),
  ('CR-CS-02',  'CLASSROOM', 60, 1),
  ('WT LAB',    'LAB',       30, 1),
  ('APPLE LAB', 'LAB',       30, 1),
  ('PROJ LAB',  'LAB',       30, 1),
  ('M&S LAB',   'LAB',       30, 1),
  ('FOSS LAB',  'LAB',       30, 1),
  ('NE LAB',    'LAB',       30, 1)
ON CONFLICT DO NOTHING;

-- DIVISION
INSERT INTO division (division_name, year_id, dept_id, strength) VALUES
  ('SY B.Tech Div-A', 1, 1, 60)
ON CONFLICT DO NOTHING;

-- BATCHES
INSERT INTO batch (batch_name, division_id, strength) VALUES
  ('A1', 1, 20),
  ('A2', 1, 20),
  ('A3', 1, 20)
ON CONFLICT DO NOTHING;

-- DEFAULT USERS
-- Admin@123 and Staff@123 are pre-hashed with bcrypt (cost 10)
-- Admin@123 and Staff@123 bcrypt hashes
INSERT INTO users (name, email, password_hash, role, teacher_id, is_active) VALUES
  ('Admin User',  'admin@timetablegen.com', '$2b$10$PzBMoRxlkDrhQSZXwmBPxueCJFcvuVREm1d8yIhbaihaE6w0FA0O.', 'ADMIN', NULL, true),
  ('Staff User',  'staff@timetablegen.com', '$2b$10$zCzfO9SyfYF5yoq4fa4xiOz/tUI8vYNe6apHjT8khdBCkTNuh0Z7m', 'STAFF', 1,    true)
ON CONFLICT DO NOTHING;
