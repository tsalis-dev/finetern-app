const { pool } = require('../config/db');
const v = require('../utils/validation');

const pageSize = 20;
const sources = ['portfolio', 'application', 'verification'];
const submissionActions = "('submitted','resubmitted')";
const applicationDecisions = "('reviewed','accepted','rejected')";
const verifiedStudent = "AND su.role='siswa' AND su.is_active=1 AND sr.status='approved'";
const studentAccess = `JOIN users su ON su.id=st.user_id
  JOIN verification_requests sr ON sr.siswa_id=st.id`;

function verificationEvents(user) {
  const params = [user.id];
  let scope = "(r.applicant_user_id=? AND e.action IN ('approved','needs_revision','rejected','suspended','reactivated'))";
  if (user.canUseApp && user.role === 'sekolah') {
    let schoolScope = 'st.sekolah_id=?';
    params.push(user.id, user.profile.sekolah_id);
    if (user.posisi === 'koordinator') {
      schoolScope += " OR (m.sekolah_id=? AND m.posisi='guru')";
      params.push(user.profile.sekolah_id);
    }
    scope += ` OR (r.applicant_user_id<>? AND e.action IN ${submissionActions} AND (${schoolScope}))`;
  }
  return { params, sql: `SELECT 'verification' AS source, e.id AS event_id, e.action, e.created_at AS occurred_at,
    r.id AS target_id, COALESCE(st.nama_lengkap,t.nama_lengkap,s.nama_sekolah,i.nama_industri,'Akun Finetern') AS title
    FROM verification_events e JOIN verification_requests r ON r.id=e.request_id
    LEFT JOIN students st ON st.id=r.siswa_id
    LEFT JOIN school_memberships m ON m.id=r.membership_id
    LEFT JOIN teachers t ON t.id=m.teacher_id
    LEFT JOIN schools s ON s.id=r.sekolah_id
    LEFT JOIN industries i ON i.id=r.industri_id
    WHERE (${scope})` };
}

function portfolioEvents(user) {
  const school = user.role === 'sekolah';
  return {
    params: [school ? user.profile.sekolah_id : user.profileId],
    sql: `SELECT 'portfolio' AS source, e.id AS event_id, e.action, e.created_at AS occurred_at,
      p.id AS target_id, p.title
      FROM portfolio_events e JOIN portfolios p ON p.id=e.portfolio_id
      ${school ? 'JOIN students st ON st.id=p.siswa_id ' + studentAccess : ''}
      WHERE ${school ? "st.sekolah_id=? " + verifiedStudent : 'p.siswa_id=?'}
      AND e.action IN ${school ? submissionActions : "('approved','revision','rejected')"}`,
  };
}

function applicationEvents(user) {
  const scopes = {
    siswa: { where: `a.siswa_id=? AND e.action IN ${applicationDecisions}`, id: user.profileId },
    industri: { where: "v.industri_id=? AND e.action IN ('submitted','withdrawn')", id: user.profileId },
    sekolah: { where: "st.sekolah_id=? AND e.action IN ('submitted','reviewed','accepted','rejected','withdrawn') " + verifiedStudent,
      id: user.profile.sekolah_id },
  };
  const { where, id } = scopes[user.role];
  return {
    params: [id],
    sql: `SELECT 'application' AS source, e.id AS event_id, e.action, e.created_at AS occurred_at,
      a.id AS target_id, v.title
      FROM application_events e JOIN applications a ON a.id=e.application_id
      JOIN internship_vacancies v ON v.id=a.lowongan_id
      ${user.role === 'sekolah' ? 'JOIN students st ON st.id=a.siswa_id ' + studentAccess : ''}
      WHERE ${where}`,
  };
}

function visibleSources(user) {
  const queries = { verification: verificationEvents(user) };
  if (user.canUseApp) {
    if (user.role !== 'industri') queries.portfolio = portfolioEvents(user);
    queries.application = applicationEvents(user);
  }
  return queries;
}

function visibleFeed(user) {
  const queries = Object.values(visibleSources(user));
  // Events come from the same transactions as the decisions they describe.
  return {
    sql: `FROM (${queries.map(query => query.sql).join(' UNION ALL ')}) AS feed
      LEFT JOIN activity_reads r ON r.user_id=? AND r.source=feed.source AND r.event_id=feed.event_id`,
    params: [...queries.flatMap(query => query.params), user.id],
  };
}

function cursorValues(value) {
  if (value === undefined) return null;
  try {
    if (typeof value !== 'string' || value.length > 200) throw new Error();
    const [iso, source, id] = JSON.parse(Buffer.from(value, 'base64url').toString('utf8'));
    const time = new Date(iso);
    if (time.toISOString() !== iso || !sources.includes(source)) throw new Error();
    return [time, source, v.id(id)];
  } catch {
    throw v.problem(400, 'Halaman aktivitas tidak valid.');
  }
}

async function list(user, cursor) {
  const before = cursorValues(cursor);
  const { sql, params } = visibleFeed(user);
  const [rows] = await pool.execute(`SELECT feed.*, r.read_at ${sql}
    ${before ? 'WHERE (feed.occurred_at,feed.source,feed.event_id)<(?,?,?)' : ''}
    ORDER BY feed.occurred_at DESC,feed.source DESC,feed.event_id DESC LIMIT ${pageSize + 1}`,
  before ? [...params, ...before] : params);
  const items = rows.slice(0, pageSize);
  const last = items.at(-1);
  const nextCursor = rows.length > pageSize
    ? Buffer.from(JSON.stringify([last.occurred_at, last.source, last.event_id])).toString('base64url')
    : null;
  return { items, nextCursor };
}

async function unread(user) {
  if (!user.activityBadgeEnabled) return { hasUnread: false };
  const { sql, params } = visibleFeed(user);
  const [rows] = await pool.execute(`SELECT 1 ${sql} WHERE r.id IS NULL LIMIT 1`, params);
  return { hasUnread: rows.length > 0 };
}

async function markRead(user, source, eventId) {
  if (!sources.includes(source)) throw v.problem(400, 'Jenis aktivitas tidak valid.');
  const id = v.id(eventId);
  const query = visibleSources(user)[source];
  if (!query) throw v.problem(404, 'Aktivitas tidak ditemukan.');
  const [rows] = await pool.execute(`SELECT 1 FROM (${query.sql}) AS visible WHERE visible.event_id=?`, [...query.params, id]);
  if (!rows.length) throw v.problem(404, 'Aktivitas tidak ditemukan.');
  await pool.execute(`INSERT INTO activity_reads (user_id,source,event_id) VALUES (?,?,?)
    ON DUPLICATE KEY UPDATE read_at=activity_reads.read_at`, [user.id, source, id]);
}

async function markAllRead(user) {
  const { sql, params } = visibleFeed(user);
  const [result] = await pool.execute(`INSERT IGNORE INTO activity_reads (user_id,source,event_id)
    SELECT ?, feed.source, feed.event_id ${sql} WHERE r.id IS NULL`, [user.id, ...params]);
  return { marked: result.affectedRows };
}

module.exports = { list, unread, markRead, markAllRead };
