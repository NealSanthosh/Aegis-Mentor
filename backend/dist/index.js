"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = __importDefault(require("express"));
const cors_1 = __importDefault(require("cors"));
const dotenv_1 = __importDefault(require("dotenv"));
const db_1 = require("./db");
const gemini_1 = require("./gemini");
dotenv_1.default.config();
const app = (0, express_1.default)();
const PORT = process.env.PORT || 5000;
app.use((0, cors_1.default)());
app.use(express_1.default.json());
// Health Check
app.get('/api/health', (req, res) => {
    res.json({ status: 'ok', time: new Date() });
});
// Profile endpoints
app.get('/api/profile', async (req, res) => {
    try {
        const rows = await db_1.db.all('SELECT * FROM profile');
        const profile = {};
        rows.forEach(r => {
            profile[r.key] = r.value;
        });
        res.json(profile);
    }
    catch (error) {
        res.status(500).json({ error: error.message });
    }
});
app.post('/api/profile', async (req, res) => {
    try {
        const profile = req.body;
        for (const [key, value] of Object.entries(profile)) {
            await db_1.db.run('INSERT INTO profile (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = ?', [key, value, value]);
        }
        res.json({ status: 'success', message: 'Profile updated' });
    }
    catch (error) {
        res.status(500).json({ error: error.message });
    }
});
// Chat Endpoints
app.get('/api/chat/:session_id', async (req, res) => {
    const { session_id } = req.params;
    try {
        const history = await db_1.db.all('SELECT role, content, timestamp FROM conversations WHERE session_id = ? ORDER BY timestamp ASC', [session_id]);
        res.json(history);
    }
    catch (error) {
        res.status(500).json({ error: error.message });
    }
});
app.post('/api/chat', async (req, res) => {
    const { session_id, message, persona } = req.body;
    if (!session_id || !message || !persona) {
        return res.status(400).json({ error: 'Missing required parameters: session_id, message, persona' });
    }
    try {
        // 1. Get user profile context
        const profileRows = await db_1.db.all('SELECT * FROM profile');
        const profile = {};
        profileRows.forEach(r => {
            profile[r.key] = r.value;
        });
        // 2. Fetch recent conversation history
        const historyRows = await db_1.db.all('SELECT role, content FROM conversations WHERE session_id = ? ORDER BY timestamp ASC LIMIT 20', [session_id]);
        // 3. Generate response
        const aiResponse = await (0, gemini_1.generateMentorResponse)(historyRows, message, persona, profile);
        // 4. Save both user message and AI response to DB
        await db_1.db.run('INSERT INTO conversations (session_id, role, content) VALUES (?, ?, ?)', [session_id, 'user', message]);
        await db_1.db.run('INSERT INTO conversations (session_id, role, content) VALUES (?, ?, ?)', [session_id, 'model', aiResponse]);
        res.json({ content: aiResponse, timestamp: new Date() });
    }
    catch (error) {
        res.status(500).json({ error: error.message });
    }
});
app.post('/api/chat/clear/:session_id', async (req, res) => {
    const { session_id } = req.params;
    try {
        await db_1.db.run('DELETE FROM conversations WHERE session_id = ?', [session_id]);
        res.json({ status: 'success', message: 'Chat history cleared' });
    }
    catch (error) {
        res.status(500).json({ error: error.message });
    }
});
// Decisions Endpoints
app.get('/api/decisions', async (req, res) => {
    try {
        const decisions = await db_1.db.all('SELECT * FROM decisions ORDER BY updated_at DESC');
        const parsed = decisions.map(d => ({
            ...d,
            options: JSON.parse(d.options),
            criteria: JSON.parse(d.criteria),
            scores: JSON.parse(d.scores)
        }));
        res.json(parsed);
    }
    catch (error) {
        res.status(500).json({ error: error.message });
    }
});
app.get('/api/decisions/:id', async (req, res) => {
    const { id } = req.params;
    try {
        const d = await db_1.db.get('SELECT * FROM decisions WHERE id = ?', [id]);
        if (!d)
            return res.status(404).json({ error: 'Decision matrix not found' });
        res.json({
            ...d,
            options: JSON.parse(d.options),
            criteria: JSON.parse(d.criteria),
            scores: JSON.parse(d.scores)
        });
    }
    catch (error) {
        res.status(500).json({ error: error.message });
    }
});
app.post('/api/decisions', async (req, res) => {
    const { id, title, options, criteria, scores, status } = req.body;
    if (!id || !title || !options || !criteria || !scores) {
        return res.status(400).json({ error: 'Missing required decision matrix fields' });
    }
    try {
        const optionsStr = JSON.stringify(options);
        const criteriaStr = JSON.stringify(criteria);
        const scoresStr = JSON.stringify(scores);
        const now = new Date().toISOString();
        await db_1.db.run(`INSERT INTO decisions (id, title, status, options, criteria, scores, updated_at) 
       VALUES (?, ?, ?, ?, ?, ?, ?) 
       ON CONFLICT(id) DO UPDATE SET 
         title = ?, 
         status = ?, 
         options = ?, 
         criteria = ?, 
         scores = ?, 
         updated_at = ?`, [
            id, title, status || 'open', optionsStr, criteriaStr, scoresStr, now,
            title, status || 'open', optionsStr, criteriaStr, scoresStr, now
        ]);
        res.json({ status: 'success', message: 'Decision saved' });
    }
    catch (error) {
        res.status(500).json({ error: error.message });
    }
});
app.post('/api/decisions/:id/analyze', async (req, res) => {
    const { id } = req.params;
    try {
        const d = await db_1.db.get('SELECT * FROM decisions WHERE id = ?', [id]);
        if (!d)
            return res.status(404).json({ error: 'Decision matrix not found' });
        const options = JSON.parse(d.options);
        const criteria = JSON.parse(d.criteria);
        const scores = JSON.parse(d.scores);
        const aiAnalysis = await (0, gemini_1.generateDecisionAnalysis)(d.title, options, criteria, scores);
        await db_1.db.run('UPDATE decisions SET ai_analysis = ?, updated_at = ? WHERE id = ?', [aiAnalysis, new Date().toISOString(), id]);
        res.json({ analysis: aiAnalysis });
    }
    catch (error) {
        res.status(500).json({ error: error.message });
    }
});
app.delete('/api/decisions/:id', async (req, res) => {
    const { id } = req.params;
    try {
        await db_1.db.run('DELETE FROM decisions WHERE id = ?', [id]);
        res.json({ status: 'success', message: 'Decision deleted' });
    }
    catch (error) {
        res.status(500).json({ error: error.message });
    }
});
// Problems Endpoints
app.get('/api/problems', async (req, res) => {
    try {
        const problems = await db_1.db.all('SELECT * FROM problems ORDER BY updated_at DESC');
        const parsed = problems.map(p => ({
            ...p,
            framework_data: JSON.parse(p.framework_data)
        }));
        res.json(parsed);
    }
    catch (error) {
        res.status(500).json({ error: error.message });
    }
});
app.get('/api/problems/:id', async (req, res) => {
    const { id } = req.params;
    try {
        const p = await db_1.db.get('SELECT * FROM problems WHERE id = ?', [id]);
        if (!p)
            return res.status(404).json({ error: 'Problem analysis not found' });
        res.json({
            ...p,
            framework_data: JSON.parse(p.framework_data)
        });
    }
    catch (error) {
        res.status(500).json({ error: error.message });
    }
});
app.post('/api/problems', async (req, res) => {
    const { id, title, description, status, framework_type, framework_data } = req.body;
    if (!id || !title || !framework_type || !framework_data) {
        return res.status(400).json({ error: 'Missing required problem fields' });
    }
    try {
        const dataStr = JSON.stringify(framework_data);
        const now = new Date().toISOString();
        await db_1.db.run(`INSERT INTO problems (id, title, description, status, framework_type, framework_data, updated_at) 
       VALUES (?, ?, ?, ?, ?, ?, ?) 
       ON CONFLICT(id) DO UPDATE SET 
         title = ?, 
         description = ?, 
         status = ?, 
         framework_type = ?, 
         framework_data = ?, 
         updated_at = ?`, [
            id, title, description || '', status || 'open', framework_type, dataStr, now,
            title, description || '', status || 'open', framework_type, dataStr, now
        ]);
        res.json({ status: 'success', message: 'Problem saved' });
    }
    catch (error) {
        res.status(500).json({ error: error.message });
    }
});
app.post('/api/problems/:id/analyze', async (req, res) => {
    const { id } = req.params;
    try {
        const p = await db_1.db.get('SELECT * FROM problems WHERE id = ?', [id]);
        if (!p)
            return res.status(404).json({ error: 'Problem analysis not found' });
        const frameworkData = JSON.parse(p.framework_data);
        const aiAnalysis = await (0, gemini_1.generateProblemAnalysis)(p.title, p.description || '', p.framework_type, frameworkData);
        await db_1.db.run('UPDATE problems SET ai_analysis = ?, updated_at = ? WHERE id = ?', [aiAnalysis, new Date().toISOString(), id]);
        res.json({ analysis: aiAnalysis });
    }
    catch (error) {
        res.status(500).json({ error: error.message });
    }
});
app.delete('/api/problems/:id', async (req, res) => {
    const { id } = req.params;
    try {
        await db_1.db.run('DELETE FROM problems WHERE id = ?', [id]);
        res.json({ status: 'success', message: 'Problem deleted' });
    }
    catch (error) {
        res.status(500).json({ error: error.message });
    }
});
// Start Server
app.listen(PORT, () => {
    console.log(`Server is running on port ${PORT}`);
});
