"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.db = void 0;
const sqlite3_1 = __importDefault(require("sqlite3"));
const path_1 = __importDefault(require("path"));
const DB_FILE = path_1.default.join(__dirname, '..', 'mentor.db');
class DatabaseManager {
    db;
    constructor() {
        this.init();
    }
    init() {
        this.db = new sqlite3_1.default.Database(DB_FILE, (err) => {
            if (err) {
                console.error('Failed to connect to SQLite database:', err);
            }
            else {
                console.log('Connected to SQLite database at:', DB_FILE);
                this.createTables();
            }
        });
    }
    createTables() {
        // Enable WAL mode for better performance
        this.db.run('PRAGMA journal_mode = WAL');
        const schema = [
            `CREATE TABLE IF NOT EXISTS profile (
        key TEXT PRIMARY KEY,
        value TEXT
      )`,
            `CREATE TABLE IF NOT EXISTS conversations (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        session_id TEXT NOT NULL,
        role TEXT NOT NULL,
        content TEXT NOT NULL,
        timestamp DATETIME DEFAULT CURRENT_TIMESTAMP
      )`,
            `CREATE TABLE IF NOT EXISTS decisions (
        id TEXT PRIMARY KEY,
        title TEXT NOT NULL,
        status TEXT DEFAULT 'open',
        options TEXT NOT NULL,      -- JSON array of string options
        criteria TEXT NOT NULL,     -- JSON array of objects {name, weight}
        scores TEXT NOT NULL,       -- JSON object mapping option -> criteria -> score
        ai_analysis TEXT,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
      )`,
            `CREATE TABLE IF NOT EXISTS problems (
        id TEXT PRIMARY KEY,
        title TEXT NOT NULL,
        description TEXT,
        status TEXT DEFAULT 'open',
        framework_type TEXT NOT NULL, -- '5whys' | 'swot'
        framework_data TEXT NOT NULL,  -- JSON representation of the framework state
        ai_analysis TEXT,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
      )`
        ];
        this.db.serialize(() => {
            schema.forEach((query) => {
                this.db.run(query, (err) => {
                    if (err) {
                        console.error('Error creating table:', err);
                    }
                });
            });
        });
    }
    // Promise wrappers for sqlite3
    run(sql, params = []) {
        return new Promise((resolve, reject) => {
            this.db.run(sql, params, function (err) {
                if (err) {
                    reject(err);
                }
                else {
                    resolve();
                }
            });
        });
    }
    get(sql, params = []) {
        return new Promise((resolve, reject) => {
            this.db.get(sql, params, (err, row) => {
                if (err) {
                    reject(err);
                }
                else {
                    resolve(row);
                }
            });
        });
    }
    all(sql, params = []) {
        return new Promise((resolve, reject) => {
            this.db.all(sql, params, (err, rows) => {
                if (err) {
                    reject(err);
                }
                else {
                    resolve(rows);
                }
            });
        });
    }
    close() {
        return new Promise((resolve, reject) => {
            this.db.close((err) => {
                if (err) {
                    reject(err);
                }
                else {
                    resolve();
                }
            });
        });
    }
}
exports.db = new DatabaseManager();
