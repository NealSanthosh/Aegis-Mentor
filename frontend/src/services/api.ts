const API_BASE = 'http://localhost:5000/api';

export interface ChatMessage {
  role: 'user' | 'model';
  content: string;
  timestamp: string;
}

export interface DecisionMatrixData {
  id: string;
  title: string;
  status: 'open' | 'resolved';
  options: string[];
  criteria: { name: string; weight: number }[];
  scores: Record<string, Record<string, number>>; // option -> criteria -> score
  ai_analysis?: string;
  created_at?: string;
  updated_at?: string;
}

export interface ProblemFrameworkData {
  id: string;
  title: string;
  description: string;
  status: 'open' | 'resolved';
  framework_type: '5whys' | 'swot';
  framework_data: any; // 5whys: {answers: string[]}, swot: {s: string[], w: string[], o: string[], t: string[]}
  ai_analysis?: string;
  created_at?: string;
  updated_at?: string;
}

export const api = {
  // Profile
  async getProfile(): Promise<Record<string, string>> {
    const res = await fetch(`${API_BASE}/profile`);
    if (!res.ok) throw new Error('Failed to load profile');
    return res.json();
  },

  async saveProfile(profile: Record<string, string>): Promise<void> {
    const res = await fetch(`${API_BASE}/profile`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(profile),
    });
    if (!res.ok) throw new Error('Failed to save profile');
  },

  // Chat
  async getChatHistory(sessionId: string): Promise<ChatMessage[]> {
    const res = await fetch(`${API_BASE}/chat/${sessionId}`);
    if (!res.ok) throw new Error('Failed to fetch chat history');
    return res.json();
  },

  async sendChatMessage(sessionId: string, message: string, persona: string): Promise<ChatMessage> {
    const res = await fetch(`${API_BASE}/chat`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ session_id: sessionId, message, persona }),
    });
    if (!res.ok) throw new Error('Failed to send chat message');
    return res.json();
  },

  async clearChat(sessionId: string): Promise<void> {
    const res = await fetch(`${API_BASE}/chat/clear/${sessionId}`, { method: 'POST' });
    if (!res.ok) throw new Error('Failed to clear chat history');
  },

  // Decisions
  async getDecisions(): Promise<DecisionMatrixData[]> {
    const res = await fetch(`${API_BASE}/decisions`);
    if (!res.ok) throw new Error('Failed to fetch decisions');
    return res.json();
  },

  async getDecision(id: string): Promise<DecisionMatrixData> {
    const res = await fetch(`${API_BASE}/decisions/${id}`);
    if (!res.ok) throw new Error('Failed to fetch decision details');
    return res.json();
  },

  async saveDecision(decision: DecisionMatrixData): Promise<void> {
    const res = await fetch(`${API_BASE}/decisions`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(decision),
    });
    if (!res.ok) throw new Error('Failed to save decision matrix');
  },

  async analyzeDecision(id: string): Promise<string> {
    const res = await fetch(`${API_BASE}/decisions/${id}/analyze`, { method: 'POST' });
    if (!res.ok) throw new Error('Failed to analyze decision');
    const data = await res.json();
    return data.analysis;
  },

  async deleteDecision(id: string): Promise<void> {
    const res = await fetch(`${API_BASE}/decisions/${id}`, { method: 'DELETE' });
    if (!res.ok) throw new Error('Failed to delete decision matrix');
  },

  // Problems
  async getProblems(): Promise<ProblemFrameworkData[]> {
    const res = await fetch(`${API_BASE}/problems`);
    if (!res.ok) throw new Error('Failed to fetch problem sheets');
    return res.json();
  },

  async getProblem(id: string): Promise<ProblemFrameworkData> {
    const res = await fetch(`${API_BASE}/problems/${id}`);
    if (!res.ok) throw new Error('Failed to fetch problem details');
    return res.json();
  },

  async saveProblem(problem: ProblemFrameworkData): Promise<void> {
    const res = await fetch(`${API_BASE}/problems`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(problem),
    });
    if (!res.ok) throw new Error('Failed to save problem sheet');
  },

  async analyzeProblem(id: string): Promise<string> {
    const res = await fetch(`${API_BASE}/problems/${id}/analyze`, { method: 'POST' });
    if (!res.ok) throw new Error('Failed to analyze problem');
    const data = await res.json();
    return data.analysis;
  },

  async deleteProblem(id: string): Promise<void> {
    const res = await fetch(`${API_BASE}/problems/${id}`, { method: 'DELETE' });
    if (!res.ok) throw new Error('Failed to delete problem sheet');
  }
};
