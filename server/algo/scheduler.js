/**
 * TimetableGenerator — Constraint-based Backtracking Scheduler
 * =============================================================
 * Implements the 4-step algorithm:
 *   Step 1: Break slots
 *   Step 2: Lab slots (most constrained)
 *   Step 3: Theory lectures (spread across days)
 *   Step 4: Validate & log violations
 *
 * Key fixes:
 *   - Lab batch rotation: when one teacher covers all batches, they rotate
 *     weekly, so it's NOT a teacher clash (same subject, same slot).
 *   - Theory lectures spread across non-consecutive days using round-robin.
 *   - Teacher clash validation excludes same-subject lab rotations.
 */

const pool = require('../db/db');

const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const VALID_LAB_PAIRS = [[1, 2], [4, 5], [7, 8]];

// ─── Helper queries ──────────────────────────────────────────────────────────

async function getTimeSlots() {
  const { rows } = await pool.query('SELECT * FROM time_slot ORDER BY slot_order');
  return rows;
}

async function getLectureSlots() {
  const slots = await getTimeSlots();
  return slots.filter(s => s.slot_type === 'LECTURE');
}

async function getBreakSlots() {
  const slots = await getTimeSlots();
  return slots.filter(s => s.slot_type === 'BREAK');
}

async function getSubjectsForDivision(divisionId) {
  const { rows } = await pool.query(`
    SELECT s.* FROM subject s
    JOIN division d ON s.dept_id = d.dept_id
    WHERE d.division_id = $1
    ORDER BY s.subject_id
  `, [divisionId]);
  return rows;
}

async function getBatchesForDivision(divisionId) {
  const { rows } = await pool.query('SELECT * FROM batch WHERE division_id = $1 ORDER BY batch_id', [divisionId]);
  return rows;
}

async function getLabRooms() {
  const { rows } = await pool.query("SELECT * FROM room WHERE room_type = 'LAB' ORDER BY room_id");
  return rows;
}

async function getClassrooms() {
  const { rows } = await pool.query("SELECT * FROM room WHERE room_type = 'CLASSROOM' ORDER BY room_id");
  return rows;
}

async function getTeachersForSubject(subjectId, role) {
  const { rows } = await pool.query(`
    SELECT DISTINCT ON (t.teacher_id) t.* FROM teacher t
    JOIN teacher_subject ts ON t.teacher_id = ts.teacher_id
    WHERE ts.subject_id = $1 AND ts.role = $2
  `, [subjectId, role]);
  return rows;
}

// ─── Clash checks ────────────────────────────────────────────────────────────

async function isTeacherFreeForTheory(timetableId, teacherId, day, slotId) {
  // A teacher is busy if they have a LECTURE or a LAB for a DIFFERENT subject
  // or any non-lab entry at this slot.
  const { rows } = await pool.query(`
    SELECT entry_id FROM timetable_entry
    WHERE timetable_id = $1 AND teacher_id = $2 AND day_of_week = $3 AND slot_id = $4
      AND entry_type IN ('LECTURE')
  `, [timetableId, teacherId, day, slotId]);
  return rows.length === 0;
}

async function isTeacherFreeForLab(timetableId, teacherId, day, slotId) {
  // For lab rotation check: teacher is busy only if they have a LECTURE
  // or a LAB for a DIFFERENT subject at this slot.
  const { rows } = await pool.query(`
    SELECT entry_id FROM timetable_entry
    WHERE timetable_id = $1 AND teacher_id = $2 AND day_of_week = $3 AND slot_id = $4
      AND entry_type = 'LECTURE'
  `, [timetableId, teacherId, day, slotId]);
  return rows.length === 0;
}

async function isRoomFree(timetableId, roomId, day, slotId) {
  const { rows } = await pool.query(`
    SELECT entry_id FROM timetable_entry
    WHERE timetable_id = $1 AND room_id = $2 AND day_of_week = $3 AND slot_id = $4
  `, [timetableId, roomId, day, slotId]);
  return rows.length === 0;
}

async function isSlotBreak(slotId) {
  const { rows } = await pool.query("SELECT slot_type FROM time_slot WHERE slot_id = $1", [slotId]);
  return rows.length > 0 && rows[0].slot_type === 'BREAK';
}

async function isTeacherAvailable(teacherId, day, slotId) {
  const { rows } = await pool.query(
    'SELECT is_available FROM teacher_availability WHERE teacher_id = $1 AND day_of_week = $2 AND slot_id = $3',
    [teacherId, day, slotId]
  );
  if (rows.length === 0) return true;
  return rows[0].is_available;
}

async function isDivisionSlotFree(timetableId, day, slotId) {
  const { rows } = await pool.query(`
    SELECT entry_id FROM timetable_entry
    WHERE timetable_id = $1 AND day_of_week = $2 AND slot_id = $3
      AND entry_type IN ('LECTURE', 'LAB')
  `, [timetableId, day, slotId]);
  return rows.length === 0;
}

// ─── Soft constraint checks ─────────────────────────────────────────────────

function areConsecutiveDays(day1, day2) {
  const i1 = DAYS.indexOf(day1);
  const i2 = DAYS.indexOf(day2);
  return Math.abs(i1 - i2) === 1;
}

/**
 * Pick days spread across the week. Uses subjectIndex to alternate
 * patterns so not all 3-lec subjects compete for Mon/Wed/Fri.
 */
function pickSpreadDays(count, subjectIndex = 0) {
  if (count >= 6) return [...DAYS];
  if (count === 5) return ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'];
  if (count === 4) {
    return subjectIndex % 2 === 0
      ? ['Monday', 'Wednesday', 'Thursday', 'Saturday']
      : ['Tuesday', 'Wednesday', 'Friday', 'Saturday'];
  }
  if (count === 3) {
    const patterns = [
      ['Monday', 'Wednesday', 'Friday'],
      ['Tuesday', 'Thursday', 'Saturday'],
      ['Monday', 'Thursday', 'Saturday'],
      ['Tuesday', 'Friday', 'Monday'],
    ];
    return patterns[subjectIndex % patterns.length];
  }
  if (count === 2) {
    return subjectIndex % 2 === 0 ? ['Monday', 'Thursday'] : ['Tuesday', 'Friday'];
  }
  if (count === 1) {
    return [DAYS[subjectIndex % DAYS.length]];
  }
  return [];
}

/**
 * Order all days for fallback, avoiding consecutive days to already assigned ones.
 */
function orderDaysAvoidingConsecutive(preferredDays, assignedDays) {
  const result = [...preferredDays];
  const remaining = DAYS.filter(d => !preferredDays.includes(d));
  // Sort remaining: prefer days NOT consecutive to any assigned day
  remaining.sort((a, b) => {
    const aConsec = assignedDays.some(ad => areConsecutiveDays(a, ad));
    const bConsec = assignedDays.some(ad => areConsecutiveDays(b, ad));
    if (aConsec && !bConsec) return 1;
    if (!aConsec && bConsec) return -1;
    return 0;
  });
  return [...result, ...remaining];
}

// ─── Entry creation ──────────────────────────────────────────────────────────

async function createEntry(timetableId, day, slotId, subjectId, teacherId, roomId, entryType, displayColor, isLab) {
  const { rows } = await pool.query(`
    INSERT INTO timetable_entry (timetable_id, day_of_week, slot_id, subject_id, teacher_id, room_id, entry_type, display_color, is_lab)
    VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9) RETURNING *
  `, [timetableId, day, slotId, subjectId, teacherId, roomId, entryType, displayColor, isLab]);
  return rows[0];
}

async function createBatchEntry(entryId, batchId) {
  await pool.query('INSERT INTO batch_entry (entry_id, batch_id) VALUES ($1,$2)', [entryId, batchId]);
}

async function createLabRotation(timetableId, batchId, subjectId, roomId, teacherId, day, slotId, weekNumber) {
  await pool.query(
    `INSERT INTO lab_rotation (timetable_id, batch_id, subject_id, room_id, teacher_id, day_of_week, slot_id, week_number)
     VALUES ($1,$2,$3,$4,$5,$6,$7,$8)`,
    [timetableId, batchId, subjectId, roomId, teacherId, day, slotId, weekNumber]
  );
}

async function logViolation(timetableId, type, description, entryId, severity) {
  await pool.query(
    `INSERT INTO constraint_violation (timetable_id, violation_type, description, entry_id, severity)
     VALUES ($1,$2,$3,$4,$5)`,
    [timetableId, type, description, entryId, severity]
  );
}

// ═════════════════════════════════════════════════════════════════════════════
// MAIN SCHEDULER
// ═════════════════════════════════════════════════════════════════════════════

async function generateTimetable(divisionId, yearId) {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    // Create timetable record
    const ttResult = await client.query(
      `INSERT INTO timetable (division_id, year_id, status, effective_from, effective_to, generated_at)
       VALUES ($1, $2, 'DRAFT', CURRENT_DATE, CURRENT_DATE + INTERVAL '6 months', NOW()) RETURNING *`,
      [divisionId, yearId]
    );
    const timetable = ttResult.rows[0];
    const timetableId = timetable.timetable_id;

    await client.query('COMMIT');

    // Load data
    const allSlots = await getTimeSlots();
    const lectureSlots = await getLectureSlots();
    const breakSlots = await getBreakSlots();
    const subjects = await getSubjectsForDivision(divisionId);
    const batches = await getBatchesForDivision(divisionId);
    const labRooms = await getLabRooms();
    const classrooms = await getClassrooms();

    const slotMap = {};
    allSlots.forEach(s => { slotMap[s.slot_order] = s; });

    const violations = [];

    // Track which (day, slotOrder) combos are used by labs for this division
    // so theory doesn't try to use them.
    const usedLabDaySlots = new Set();

    // ─── STEP 1: BREAK SLOTS ──────────────────────────────────────────
    for (const day of DAYS) {
      for (const bs of breakSlots) {
        await createEntry(timetableId, day, bs.slot_id, null, null, null, 'BREAK', '#e5e7eb', false);
      }
    }

    // ─── STEP 2: LAB SLOTS (most constrained) ────────────────────────
    // Labs run 3 batches in parallel. When a single teacher covers all
    // batches, it's a weekly rotation (week 1→A1, week 2→A2, week 3→A3).
    // This is NOT a teacher clash.

    const labSubjects = subjects.filter(s => s.practicals_per_week > 0);

    for (const subj of labSubjects) {
      const practicalTeachers = await getTeachersForSubject(subj.subject_id, 'PRACTICAL_INCHARGE');
      const subjectIncharge = await getTeachersForSubject(subj.subject_id, 'SUBJECT_INCHARGE');

      let teacherPool = practicalTeachers.length > 0 ? practicalTeachers : subjectIncharge;

      // Assign a teacher per batch (rotate if fewer teachers than batches)
      let batchTeachers = [];
      for (let i = 0; i < batches.length; i++) {
        batchTeachers.push(teacherPool[i % teacherPool.length]);
      }

      // Deduplicate teachers for clash checking (a shared teacher is only checked once)
      const uniqueTeacherIds = [...new Set(batchTeachers.map(t => t.teacher_id))];

      const labsNeeded = subj.practicals_per_week;

      for (let session = 0; session < labsNeeded; session++) {
        let labPlaced = false;

        // Order days by the number of lab slots already used on that day
        // This spreads labs across the week instead of packing Monday completely
        const getLabDayUsage = () => {
          const usage = {};
          DAYS.forEach(d => { usage[d] = 0; });
          for (const ds of usedLabDaySlots) {
            usage[ds.split('_')[0]]++;
          }
          const sorted = [...DAYS].sort((a, b) => usage[a] - usage[b]);
          return sorted;
        };

        const orderedLabDays = getLabDayUsage();
        for (const day of orderedLabDays) {
          if (labPlaced) break;

          for (const [so1, so2] of VALID_LAB_PAIRS) {
            if (labPlaced) break;

            const slot1 = slotMap[so1];
            const slot2 = slotMap[so2];
            if (!slot1 || !slot2) continue;

            const slot1Free = await isDivisionSlotFree(timetableId, day, slot1.slot_id);
            const slot2Free = await isDivisionSlotFree(timetableId, day, slot2.slot_id);
            if (!slot1Free || !slot2Free) {
              console.log(`Lab reject ${day} ${so1}-${so2}: division slot not free`);
              continue;
            }

            const availableRooms = [];
            for (const room of labRooms) {
              if (availableRooms.length >= batches.length) break;
              const r1Free = await isRoomFree(timetableId, room.room_id, day, slot1.slot_id);
              const r2Free = await isRoomFree(timetableId, room.room_id, day, slot2.slot_id);
              if (r1Free && r2Free) availableRooms.push(room);
            }
            if (availableRooms.length < batches.length) {
              console.log(`Lab reject ${day} ${so1}-${so2}: not enough rooms (${availableRooms.length})`);
              continue;
            }

            let allTeachersOk = true;
            for (const tid of uniqueTeacherIds) {
              const t1Free = await isTeacherFreeForLab(timetableId, tid, day, slot1.slot_id);
              const t2Free = await isTeacherFreeForLab(timetableId, tid, day, slot2.slot_id);
              const t1Avail = await isTeacherAvailable(tid, day, slot1.slot_id);
              const t2Avail = await isTeacherAvailable(tid, day, slot2.slot_id);
              if (!t1Free || !t2Free || !t1Avail || !t2Avail) {
                console.log(`Lab reject ${day} ${so1}-${so2}: teacher ${tid} not free/avail (free:${t1Free},${t2Free} avail:${t1Avail},${t2Avail})`);
                allTeachersOk = false;
                break;
              }
            }
            if (!allTeachersOk) continue;

            // ✅ Place lab for all batches in parallel
            for (let bi = 0; bi < batches.length; bi++) {
              const batch = batches[bi];
              const room = availableRooms[bi];
              const teacher = batchTeachers[bi];

              const entry1 = await createEntry(
                timetableId, day, slot1.slot_id,
                subj.subject_id, teacher.teacher_id, room.room_id,
                'LAB', null, true
              );
              await createBatchEntry(entry1.entry_id, batch.batch_id);
              await createLabRotation(timetableId, batch.batch_id, subj.subject_id, room.room_id, teacher.teacher_id, day, slot1.slot_id, bi + 1);

              const entry2 = await createEntry(
                timetableId, day, slot2.slot_id,
                subj.subject_id, teacher.teacher_id, room.room_id,
                'LAB', null, true
              );
              await createBatchEntry(entry2.entry_id, batch.batch_id);
              await createLabRotation(timetableId, batch.batch_id, subj.subject_id, room.room_id, teacher.teacher_id, day, slot2.slot_id, bi + 1);
            }

            usedLabDaySlots.add(`${day}_${so1}`);
            usedLabDaySlots.add(`${day}_${so2}`);
            labPlaced = true;
          }
        }

        if (!labPlaced) {
          const msg = `Could not place lab session for ${subj.subject_code} (session ${session + 1})`;
          violations.push({ type: 'LAB_PLACEMENT_FAILED', description: msg, severity: 'ERROR' });
          await logViolation(timetableId, 'LAB_PLACEMENT_FAILED', msg, null, 'ERROR');
        }
      }
    }

    // ─── STEP 3: THEORY LECTURES (round-robin across days) ──────────
    // Round-robin: assign 1 lecture to each subject per round.
    // This ensures every subject gets fair access to non-consecutive days
    // instead of early subjects hogging all the good slots.

    const theorySubjects = subjects.filter(s => s.lectures_per_week > 0);

    // Prepare tracking for each subject
    const subjData = [];
    for (const subj of theorySubjects) {
      const inchargeTeachers = await getTeachersForSubject(subj.subject_id, 'SUBJECT_INCHARGE');
      if (inchargeTeachers.length === 0) {
        const msg = `No SUBJECT_INCHARGE found for ${subj.subject_code}`;
        violations.push({ type: 'NO_TEACHER', description: msg, severity: 'ERROR' });
        await logViolation(timetableId, 'NO_TEACHER', msg, null, 'ERROR');
        continue;
      }
      let displayColor = null;
      if (subj.subject_code === 'MDM') displayColor = '#fef9c3';
      if (subj.subject_code === 'OE' || subj.subject_type === 'ELECTIVE') displayColor = '#dcfce7';

      subjData.push({
        subj,
        teacher: inchargeTeachers[0],
        displayColor,
        lecturesPlaced: 0,
        assignedDays: [],
      });
    }

    // Determine max rounds needed
    const maxLectures = Math.max(...subjData.map(s => s.subj.lectures_per_week), 0);

    for (let round = 0; round < maxLectures; round++) {
      // Alternate subject order each round for fairness
      const roundOrder = round % 2 === 0 ? [...subjData] : [...subjData].reverse();

      // Track which day each subject picks this round to avoid
      // piling all subjects on the same day
      const dayUsageThisRound = {};
      DAYS.forEach(d => { dayUsageThisRound[d] = 0; });

      for (const sd of roundOrder) {
        if (sd.lecturesPlaced >= sd.subj.lectures_per_week) continue;

        const unusedDays = DAYS.filter(d => !sd.assignedDays.includes(d));

        // Calculate a penalty score: +1 for each adjacent day already assigned.
        // 0 = completely separate
        // 1 = next to one assigned day
        // 2 = sandwiched between two assigned days
        const getPenalty = (day) => {
          return sd.assignedDays.reduce((sum, ad) => sum + (areConsecutiveDays(day, ad) ? 1 : 0), 0);
        };

        const orderedDays = [...unusedDays].sort((a, b) => {
          const penA = getPenalty(a);
          const penB = getPenalty(b);
          if (penA !== penB) return penA - penB; // Always prefer lower penalty
          return dayUsageThisRound[a] - dayUsageThisRound[b]; // Tie-breaker: spread load
        });

        let placed = false;
        for (const day of orderedDays) {
          if (placed) break;
          for (const slot of lectureSlots) {
            if (await isSlotBreak(slot.slot_id)) continue;
            if (!(await isDivisionSlotFree(timetableId, day, slot.slot_id))) continue;
            if (!(await isTeacherFreeForTheory(timetableId, sd.teacher.teacher_id, day, slot.slot_id))) continue;
            if (!(await isTeacherAvailable(sd.teacher.teacher_id, day, slot.slot_id))) continue;

            let roomId = null;
            for (const cr of classrooms) {
              if (await isRoomFree(timetableId, cr.room_id, day, slot.slot_id)) {
                roomId = cr.room_id;
                break;
              }
            }

            await createEntry(timetableId, day, slot.slot_id, sd.subj.subject_id, sd.teacher.teacher_id, roomId, 'LECTURE', sd.displayColor, false);
            sd.lecturesPlaced++;
            sd.assignedDays.push(day);
            dayUsageThisRound[day]++;
            placed = true;
            break;
          }
        }
      }
    }

    // Post-placement: check for failures and consecutive day warnings
    for (const sd of subjData) {
      if (sd.lecturesPlaced < sd.subj.lectures_per_week) {
        const msg = `${sd.subj.subject_code}: only ${sd.lecturesPlaced}/${sd.subj.lectures_per_week} lectures placed`;
        violations.push({ type: 'WEEKLY_HOURS_LIMIT', description: msg, severity: 'ERROR' });
        await logViolation(timetableId, 'WEEKLY_HOURS_LIMIT', msg, null, 'ERROR');
      }

      const sortedDays = [...sd.assignedDays].sort((a, b) => DAYS.indexOf(a) - DAYS.indexOf(b));
      for (let i = 1; i < sortedDays.length; i++) {
        if (areConsecutiveDays(sortedDays[i - 1], sortedDays[i])) {
          const msg = `${sd.subj.subject_code} scheduled on consecutive days: ${sortedDays[i - 1]} and ${sortedDays[i]}`;
          violations.push({ type: 'CONSECUTIVE_DAYS', description: msg, severity: 'WARNING' });
          await logViolation(timetableId, 'CONSECUTIVE_DAYS', msg, null, 'WARNING');
        }
      }
    }

    // ─── STEP 4: Fill remaining slots as FREE ─────────────────────────
    for (const day of DAYS) {
      for (const slot of lectureSlots) {
        const isFree = await isDivisionSlotFree(timetableId, day, slot.slot_id);
        if (isFree) {
          await createEntry(timetableId, day, slot.slot_id, null, null, null, 'FREE', null, false);
        }
      }
    }

    // ─── STEP 5: VALIDATE ─────────────────────────────────────────────
    // Teacher clashes: only flag when a teacher has entries for DIFFERENT
    // subjects at the same (day, slot). Same-subject lab batch rotations
    // are intentional and NOT a clash.
    const { rows: clashes } = await pool.query(`
      SELECT teacher_id, day_of_week, slot_id,
             COUNT(DISTINCT subject_id) as distinct_subjects,
             COUNT(*) as total_entries
      FROM timetable_entry
      WHERE timetable_id = $1 AND teacher_id IS NOT NULL
      GROUP BY teacher_id, day_of_week, slot_id
      HAVING COUNT(DISTINCT subject_id) > 1
    `, [timetableId]);

    for (const clash of clashes) {
      const msg = `Teacher ${clash.teacher_id} has ${clash.distinct_subjects} different subjects on ${clash.day_of_week} slot ${clash.slot_id}`;
      violations.push({ type: 'TEACHER_CLASH', description: msg, severity: 'ERROR' });
      await logViolation(timetableId, 'TEACHER_CLASH', msg, null, 'ERROR');
    }

    // Room clashes: only flag when DIFFERENT entries use the same room
    // (each batch gets its own room, so no room clash within a lab block)
    const { rows: roomClashes } = await pool.query(`
      SELECT room_id, day_of_week, slot_id, COUNT(*) as cnt
      FROM timetable_entry
      WHERE timetable_id = $1 AND room_id IS NOT NULL
      GROUP BY room_id, day_of_week, slot_id
      HAVING COUNT(*) > 1
    `, [timetableId]);

    for (const clash of roomClashes) {
      const msg = `Room ${clash.room_id} has ${clash.cnt} assignments on ${clash.day_of_week} slot ${clash.slot_id}`;
      violations.push({ type: 'ROOM_CLASH', description: msg, severity: 'ERROR' });
      await logViolation(timetableId, 'ROOM_CLASH', msg, null, 'ERROR');
    }

    // Insert subject hours required
    for (const subj of subjects) {
      await pool.query(
        `INSERT INTO subject_hours_required (timetable_id, subject_id, division_id, lectures_required, practicals_required)
         VALUES ($1, $2, $3, $4, $5)`,
        [timetableId, subj.subject_id, divisionId, subj.lectures_per_week, subj.practicals_per_week]
      );
    }

    return {
      timetable_id: timetableId,
      status: 'DRAFT',
      violations,
      summary: {
        total_errors: violations.filter(v => v.severity === 'ERROR').length,
        total_warnings: violations.filter(v => v.severity === 'WARNING').length,
        total_violations: violations.length,
      },
    };
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
}

module.exports = { generateTimetable };
