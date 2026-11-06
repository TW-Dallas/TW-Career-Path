const fs = require('fs');
const path = require('path');

const exportPath = path.resolve(__dirname, '../../scratch/credentials_export.json');
if (!fs.existsSync(exportPath)) {
    console.error('Export file not found at:', exportPath);
    process.exit(1);
}

const data = JSON.parse(fs.readFileSync(exportPath, 'utf8'));
const trainers = data.trainers || [];
const learners = data.learners || [];

console.log(`Processing ${trainers.length} trainers and ${learners.length} learners...`);

function escapeSql(str) {
    if (str === null || str === undefined) return "''";
    return "'" + String(str).replace(/'/g, "''").trim() + "'";
}

// ==========================================
// 1. PROCESS TRAINERS
// ==========================================
const trainerSqlStatements = [];
const seenTrainerIds = new Set();
const seenTrainerPins = new Map();

trainers.forEach((t) => {
    const name = (t.name || '').trim();
    let rawPin = String(t.pin || '').trim();
    if (rawPin.endsWith('.0')) rawPin = rawPin.substring(0, rawPin.length - 2);
    const cleanPin = rawPin.replace(/\D/g, '').padStart(4, '0');

    if (!name || !cleanPin) return;

    let store = (t.store || '').trim();
    if (!store || store.toLowerCase() === 'n/a') store = 'Store N/A';

    let market = (t.market || '').trim();
    if (!market || market.toLowerCase() === 'n/a') market = 'Dallas';

    const rawEmp = (t.empIdOrEmail || '').trim();
    const isStoreEmail = rawEmp.toLowerCase().endsWith('@team-wow.com') && /^\d+@/.test(rawEmp);

    // Unique Trainer ID
    let trainerId = '';
    if (rawEmp && !isStoreEmail && rawEmp.includes('@')) {
        trainerId = rawEmp.toLowerCase();
    } else {
        const cleanName = name.toLowerCase().replace(/[^a-z0-9]/g, '.');
        trainerId = `${cleanName}.${store.replace(/\D/g, '') || 'na'}`;
    }

    // Status / Flags
    const status = (t.status || '').trim();
    const isDupOrConflict = status.toLowerCase().includes('duplicate') || status.toLowerCase().includes('conflict');
    const isActive = isDupOrConflict ? 0 : 1;

    // Handle ID collision if any
    if (seenTrainerIds.has(trainerId)) {
        if (isDupOrConflict) {
            // Suffix duplicate profile
            trainerId = `${trainerId}.dup${t.rowNum}`;
        } else {
            trainerId = `${trainerId}.${t.rowNum}`;
        }
    }
    seenTrainerIds.add(trainerId);

    const role = (t.role || 'Trainer').trim();
    const roleLower = role.toLowerCase();
    const nameLower = name.toLowerCase();

    const isWowWay = 1;
    const isMit = t.hasMitAuth ? 1 : 0;
    const isGm = roleLower.includes('general manager') || roleLower.includes('gm') ? 1 : 0;
    const isDo = roleLower.includes('director') || roleLower.includes('do') || roleLower.includes('supervisor') ? 1 : 0;
    const isAdmin = (nameLower.includes('mike jacobs') || nameLower.includes('bobby melton')) ? 1 : 0;
    const isExec = t.hasMasterAccess || isAdmin ? 1 : 0;
    const email = rawEmp.includes('@') ? rawEmp : '';

    const sql = `INSERT OR REPLACE INTO trainer_credentials (
    trainer_id, trainer_name, trainer_pin, store_num, market,
    email, phone, role, is_wow_way_trainer, is_mit_trainer,
    is_gm, is_do, is_admin, is_exec, is_active, notes, updated_at
) VALUES (
    ${escapeSql(trainerId)}, ${escapeSql(name)}, ${escapeSql(cleanPin)}, ${escapeSql(store)}, ${escapeSql(market)},
    ${escapeSql(email)}, '', ${escapeSql(role)}, ${isWowWay}, ${isMit},
    ${isGm}, ${isDo}, ${isAdmin}, ${isExec}, ${isActive}, ${escapeSql(status)}, CURRENT_TIMESTAMP
);`;

    trainerSqlStatements.push(sql);
});

// ==========================================
// 2. PROCESS LEARNERS (EMPLOYEES)
// ==========================================
const employeeSqlStatements = [];
const seenLearnerIds = new Set();

const MARKET_DISPLAY = {
    'dallas': 'Dallas',
    'denver': 'Denver',
    'elpaso': 'El Paso',
    'la': 'LA'
};

learners.forEach((l) => {
    const id = (l.id || '').trim().toLowerCase();
    if (!id) return;

    if (seenLearnerIds.has(id)) {
        // Skip exact duplicate IDs (e.g. repeated rows)
        return;
    }
    seenLearnerIds.add(id);

    const marketKey = (l.market || 'dallas').toLowerCase();
    const market = MARKET_DISPLAY[marketKey] || (l.marketName || 'Dallas');
    const first = (l.firstName || '').trim();
    const last = (l.lastName || '').trim();
    const store = (l.store || '').trim();
    const role = (l.role || 'CSR').trim();
    const password = (l.password || '').trim();
    const progress = (l.progress || 'Day 1 Mod 1').trim();
    const email = (l.email || '').trim();
    const phone = (l.phone || '').trim();
    const hireDate = (l.hireDate || '').trim();

    const sql = `INSERT OR REPLACE INTO employees (
    id, market, first_name, last_name, store_num,
    role, phone, email, password, hire_date,
    progress, current_level, current_pay_rate, is_active, updated_at
) VALUES (
    ${escapeSql(id)}, ${escapeSql(market)}, ${escapeSql(first)}, ${escapeSql(last)}, ${escapeSql(store)},
    ${escapeSql(role)}, ${escapeSql(phone)}, ${escapeSql(email)}, ${escapeSql(password)}, ${escapeSql(hireDate)},
    ${escapeSql(progress)}, 1, '', 1, CURRENT_TIMESTAMP
);`;

    employeeSqlStatements.push(sql);
});

const outSqlPath = path.resolve(__dirname, '../../scratch/import_credentials.sql');
const allSql = [
    '-- Cloudflare D1 Credential Migration Script',
    '-- Generated from Google Sheets (Trainer Credentials + Market Credentials)',
    '-- Read-only source extraction',
    '',
    '-- ================= TRAINER CREDENTIALS =================',
    ...trainerSqlStatements,
    '',
    '-- ================= EMPLOYEE / LEARNER CREDENTIALS =================',
    ...employeeSqlStatements
].join('\n');

fs.writeFileSync(outSqlPath, allSql, 'utf8');

console.log(`Successfully generated SQL at ${outSqlPath}`);
console.log(`- Trainer Statements: ${trainerSqlStatements.length}`);
console.log(`- Employee Statements: ${employeeSqlStatements.length}`);
