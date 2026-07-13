const Database = require('better-sqlite3');
const fs = require('fs');
const path = require('path');

// إنشاء / فتح قاعدة البيانات
const dbPath = path.join(__dirname, '..', 'database', 'marketplace.db');
const db = new Database(dbPath);

// تفعيل القيود الخارجية (Foreign Keys)
db.pragma('foreign_keys = ON');

// تنفيذ ملف الـ schema عند أول تشغيل
const schema = fs.readFileSync(path.join(__dirname, '..', 'database', 'schema.sql'), 'utf8');
db.exec(schema);

module.exports = db;
