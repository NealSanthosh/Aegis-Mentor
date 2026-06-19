import { useState, useEffect } from 'react';
import { api, type DecisionMatrixData } from '../services/api';
import { Plus, Trash2, Brain, Save, ArrowLeft, Loader2, Award, ListFilter } from 'lucide-react';

export function DecisionMatrix() {
  const [decisions, setDecisions] = useState<DecisionMatrixData[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  
  // Active editing state
  const [title, setTitle] = useState('');
  const [options, setOptions] = useState<string[]>([]);
  const [criteria, setCriteria] = useState<{ name: string; weight: number }[]>([]);
  const [scores, setScores] = useState<Record<string, Record<string, number>>>({});
  const [aiAnalysis, setAiAnalysis] = useState<string>('');
  const [status, setStatus] = useState<'open' | 'resolved'>('open');

  // Input helpers
  const [newOption, setNewOption] = useState('');
  const [newCriteria, setNewCriteria] = useState('');
  const [newWeight, setNewWeight] = useState(3);

  const [isLoading, setIsLoading] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [isAnalyzing, setIsAnalyzing] = useState(false);

  useEffect(() => {
    loadDecisions();
  }, []);

  async function loadDecisions() {
    setIsLoading(true);
    try {
      const data = await api.getDecisions();
      setDecisions(data);
    } catch (err) {
      console.error(err);
    } finally {
      setIsLoading(false);
    }
  }

  function handleCreateNew() {
    const id = 'dec_' + Date.now();
    setSelectedId(id);
    setTitle('');
    setOptions([]);
    setCriteria([]);
    setScores({});
    setAiAnalysis('');
    setStatus('open');
  }

  async function handleSelect(id: string) {
    setIsLoading(true);
    try {
      const d = await api.getDecision(id);
      setSelectedId(d.id);
      setTitle(d.title);
      setOptions(d.options);
      setCriteria(d.criteria);
      setScores(d.scores);
      setAiAnalysis(d.ai_analysis || '');
      setStatus(d.status);
    } catch (err) {
      console.error(err);
    } finally {
      setIsLoading(false);
    }
  }

  function handleAddOption() {
    if (!newOption.trim()) return;
    if (options.includes(newOption.trim())) return;
    const updated = [...options, newOption.trim()];
    setOptions(updated);
    
    // Initialize scores for this option
    const updatedScores = { ...scores };
    updatedScores[newOption.trim()] = {};
    criteria.forEach(c => {
      updatedScores[newOption.trim()][c.name] = 5; // Default score
    });
    setScores(updatedScores);
    setNewOption('');
  }

  function handleRemoveOption(opt: string) {
    const updated = options.filter(o => o !== opt);
    setOptions(updated);
    const updatedScores = { ...scores };
    delete updatedScores[opt];
    setScores(updatedScores);
  }

  function handleAddCriteria() {
    if (!newCriteria.trim()) return;
    if (criteria.some(c => c.name === newCriteria.trim())) return;
    const updated = [...criteria, { name: newCriteria.trim(), weight: newWeight }];
    setCriteria(updated);

    // Initialize scores for this criteria across all options
    const updatedScores = { ...scores };
    options.forEach(opt => {
      if (!updatedScores[opt]) updatedScores[opt] = {};
      updatedScores[opt][newCriteria.trim()] = 5; // Default score
    });
    setScores(updatedScores);
    setNewCriteria('');
    setNewWeight(3);
  }

  function handleRemoveCriteria(critName: string) {
    const updated = criteria.filter(c => c.name !== critName);
    setCriteria(updated);
    
    const updatedScores = { ...scores };
    options.forEach(opt => {
      if (updatedScores[opt]) {
        delete updatedScores[opt][critName];
      }
    });
    setScores(updatedScores);
  }

  function handleScoreChange(opt: string, crit: string, val: number) {
    const scoreVal = Math.max(1, Math.min(10, val));
    setScores(prev => ({
      ...prev,
      [opt]: {
        ...prev[opt],
        [crit]: scoreVal
      }
    }));
  }

  // Calculate math scores in real time
  function getWeightedSum(opt: string): number {
    let sum = 0;
    criteria.forEach(c => {
      const score = scores[opt]?.[c.name] ?? 0;
      sum += score * c.weight;
    });
    return sum;
  }

  function getMaxWeightedScore(): number {
    if (options.length === 0 || criteria.length === 0) return 0;
    return Math.max(...options.map(o => getWeightedSum(o)));
  }

  async function handleSave() {
    if (!selectedId || !title.trim()) return;
    setIsSaving(true);
    try {
      const decisionData: DecisionMatrixData = {
        id: selectedId,
        title: title.trim(),
        options,
        criteria,
        scores,
        status,
        ai_analysis: aiAnalysis
      };
      await api.saveDecision(decisionData);
      await loadDecisions();
    } catch (err) {
      console.error(err);
    } finally {
      setIsSaving(false);
    }
  }

  async function handleAnalyze() {
    if (!selectedId) return;
    await handleSave(); // Save current state first
    setIsAnalyzing(true);
    try {
      const analysis = await api.analyzeDecision(selectedId);
      setAiAnalysis(analysis);
    } catch (err) {
      console.error(err);
    } finally {
      setIsAnalyzing(false);
    }
  }

  async function handleDelete(id: string) {
    if (!confirm('Are you sure you want to delete this decision matrix?')) return;
    setIsLoading(true);
    try {
      await api.deleteDecision(id);
      if (selectedId === id) setSelectedId(null);
      await loadDecisions();
    } catch (err) {
      console.error(err);
    } finally {
      setIsLoading(false);
    }
  }

  // Helper parser for AI analysis formatting
  function renderAnalysisMarkdown(text: string) {
    return text.split('\n').map((line, idx) => {
      const trimmed = line.trim();
      if (trimmed.startsWith('### ')) return <h4 key={idx} style={{ marginTop: '1rem', color: 'var(--primary)', fontWeight: 600 }}>{trimmed.slice(4)}</h4>;
      if (trimmed.startsWith('## ')) return <h3 key={idx} style={{ marginTop: '1.25rem', color: 'var(--color-accent-purple)', fontWeight: 600 }}>{trimmed.slice(3)}</h3>;
      if (trimmed.startsWith('- ') || trimmed.startsWith('* ')) {
        return <li key={idx} style={{ marginLeft: '1.5rem', marginBottom: '0.25rem' }}>{trimmed.slice(2)}</li>;
      }
      const numMatch = trimmed.match(/^(\d+)\.\s(.*)/);
      if (numMatch) {
        return <li key={idx} style={{ marginLeft: '1.5rem', marginBottom: '0.25rem', listStyleType: 'decimal' }}>{numMatch[2]}</li>;
      }
      if (!trimmed) return <div key={idx} style={{ height: '0.5rem' }} />;
      return <p key={idx} style={{ marginBottom: '0.5rem' }}>{line}</p>;
    });
  }

  if (selectedId === null) {
    return (
      <div className="matrix-pane">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div>
            <h2 style={{ fontSize: '1.5rem', fontWeight: 700 }}>Decision Analysis Matrices</h2>
            <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem' }}>Use weighted criteria models to compare options and get AI wisdom.</p>
          </div>
          <button className="btn btn-primary" onClick={handleCreateNew}>
            <Plus size={18} /> New Matrix
          </button>
        </div>

        {isLoading ? (
          <div style={{ display: 'flex', justifyContent: 'center', padding: '3rem' }}>
            <Loader2 className="loading-spinner" style={{ borderTopColor: 'var(--primary)' }} />
          </div>
        ) : decisions.length === 0 ? (
          <div className="card text-center" style={{ padding: '3rem', color: 'var(--text-muted)' }}>
            <ListFilter size={48} style={{ margin: '0 auto 1rem', opacity: 0.5 }} />
            <p>No decision sheets saved yet. Create a new matrix to weigh your choices.</p>
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
            {decisions.map((d) => (
              <div
                key={d.id}
                className="card"
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  cursor: 'pointer',
                  transition: 'transform 0.2s',
                }}
                onClick={() => handleSelect(d.id)}
              >
                <div>
                  <h3 style={{ fontWeight: 600, marginBottom: '0.25rem' }}>{d.title || 'Untitled Decision'}</h3>
                  <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                    Options: {d.options.join(', ') || 'none'} • Status: {' '}
                    <span className={`badge ${d.status === 'resolved' ? 'success' : 'warning'}`}>
                      {d.status}
                    </span>
                  </p>
                </div>
                <button
                  className="btn btn-danger"
                  style={{ padding: '0.5rem' }}
                  onClick={(e) => {
                    e.stopPropagation();
                    handleDelete(d.id);
                  }}
                >
                  <Trash2 size={16} />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    );
  }

  const maxScore = getMaxWeightedScore();

  return (
    <div className="matrix-pane">
      {/* Header bar */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <button className="btn btn-secondary" onClick={() => setSelectedId(null)}>
          <ArrowLeft size={16} /> Back to List
        </button>
        <div style={{ display: 'flex', gap: '0.75rem' }}>
          <button className="btn btn-secondary" onClick={handleSave} disabled={isSaving}>
            {isSaving ? <Loader2 size={16} className="loading-spinner" /> : <Save size={16} />} Save Matrix
          </button>
          <button className="btn btn-primary" onClick={handleAnalyze} disabled={isAnalyzing || options.length === 0 || criteria.length === 0}>
            {isAnalyzing ? <Loader2 size={16} className="loading-spinner" /> : <Brain size={16} />} AI Mentor Review
          </button>
        </div>
      </div>

      {/* Decision Config details */}
      <div className="card">
        <div className="form-group">
          <label htmlFor="decision-title">What decision are you facing?</label>
          <input
            id="decision-title"
            type="text"
            className="input-field"
            placeholder="e.g. Should I accept the tech startup job offer?"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            style={{ fontSize: '1.1rem', fontWeight: 600 }}
          />
        </div>
        <div className="form-group">
          <label htmlFor="decision-status">Decision Status</label>
          <select
            id="decision-status"
            className="input-field"
            value={status}
            onChange={(e) => setStatus(e.target.value as 'open' | 'resolved')}
            style={{ width: '150px' }}
          >
            <option value="open">Open Decision</option>
            <option value="resolved">Resolved</option>
          </select>
        </div>
      </div>

      <div className="grid-2col">
        {/* Options Builder */}
        <div className="card">
          <h3 className="card-title">Options / Alternatives</h3>
          <div style={{ display: 'flex', gap: '0.5rem', marginBottom: '1rem' }}>
            <input
              type="text"
              placeholder="e.g. Accept startup offer"
              className="input-field"
              style={{ marginBottom: 0 }}
              value={newOption}
              onChange={(e) => setNewOption(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && handleAddOption()}
            />
            <button className="btn btn-primary" onClick={handleAddOption}>
              <Plus size={18} />
            </button>
          </div>
          <div className="pill-list">
            {options.map((opt) => (
              <span key={opt} className="pill">
                {opt}
                <button onClick={() => handleRemoveOption(opt)}><Trash2 size={12} /></button>
              </span>
            ))}
          </div>
        </div>

        {/* Criteria Weighting */}
        <div className="card">
          <h3 className="card-title">Criteria & Weights (1-5)</h3>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem', marginBottom: '1rem' }}>
            <div style={{ display: 'flex', gap: '0.5rem' }}>
              <input
                type="text"
                placeholder="e.g. Career Growth Potential"
                className="input-field"
                style={{ marginBottom: 0 }}
                value={newCriteria}
                onChange={(e) => setNewCriteria(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && handleAddCriteria()}
              />
              <button className="btn btn-primary" onClick={handleAddCriteria}>
                <Plus size={18} />
              </button>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
              <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>Weight (Importance):</span>
              <input
                type="range"
                min="1"
                max="5"
                value={newWeight}
                onChange={(e) => setNewWeight(parseInt(e.target.value))}
                style={{ flex: 1, accentColor: 'var(--primary)' }}
              />
              <span style={{ fontSize: '0.85rem', fontWeight: 600, width: '15px' }}>{newWeight}</span>
            </div>
          </div>
          <div className="pill-list">
            {criteria.map((c) => (
              <span key={c.name} className="pill" style={{ borderColor: 'var(--primary)', borderStyle: 'dashed' }}>
                {c.name} ({c.weight})
                <button onClick={() => handleRemoveCriteria(c.name)}><Trash2 size={12} /></button>
              </span>
            ))}
          </div>
        </div>
      </div>

      {/* Grid Matrix Table */}
      {options.length > 0 && criteria.length > 0 && (
        <div className="card">
          <h3 className="card-title">Scoring Grid (Rate 1 - 10)</h3>
          <div className="matrix-table-container">
            <table className="matrix-table">
              <thead>
                <tr>
                  <th>Option</th>
                  {criteria.map(c => (
                    <th key={c.name} title={`Weight: ${c.weight}`}>{c.name} <span style={{ color: 'var(--text-muted)', fontSize: '0.75rem' }}>({c.weight}w)</span></th>
                  ))}
                  <th style={{ color: 'var(--primary)' }}>Weighted Total</th>
                </tr>
              </thead>
              <tbody>
                {options.map(opt => {
                  const scoreTotal = getWeightedSum(opt);
                  const isWinner = maxScore > 0 && scoreTotal === maxScore;
                  return (
                    <tr key={opt} style={{ background: isWinner ? 'light-dark(rgba(100, 150, 255, 0.05), rgba(100, 150, 255, 0.05))' : 'transparent' }}>
                      <td style={{ fontWeight: 600, display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                        {opt} {isWinner && <Award size={16} style={{ color: 'var(--primary)' }} />}
                      </td>
                      {criteria.map(c => {
                        const score = scores[opt]?.[c.name] ?? 5;
                        return (
                          <td key={c.name}>
                            <input
                              type="number"
                              min="1"
                              max="10"
                              className="score-input"
                              value={score}
                              onChange={(e) => handleScoreChange(opt, c.name, parseInt(e.target.value) || 0)}
                            />
                          </td>
                        );
                      })}
                      <td style={{ fontWeight: 700, color: isWinner ? 'var(--primary)' : 'var(--text-main)' }}>
                        {scoreTotal}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* AI Analysis Output */}
      {(isAnalyzing || aiAnalysis) && (
        <div className="analysis-box">
          <h3><Brain size={18} /> Mentor Insight Analysis</h3>
          {isAnalyzing ? (
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', padding: '1rem 0' }}>
              <Loader2 className="loading-spinner" style={{ borderTopColor: 'var(--color-accent-purple)' }} />
              <span style={{ color: 'var(--text-muted)' }}>The mentor is reviewing your numbers, looking for biases and critical trade-offs...</span>
            </div>
          ) : (
            <div>{renderAnalysisMarkdown(aiAnalysis)}</div>
          )}
        </div>
      )}
    </div>
  );
}
