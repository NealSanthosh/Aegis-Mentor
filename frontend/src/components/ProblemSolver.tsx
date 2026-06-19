import { useState, useEffect } from 'react';
import { api, type ProblemFrameworkData } from '../services/api';
import { Plus, Trash2, Brain, Save, ArrowLeft, Loader2, Clipboard, GitCommit, LayoutGrid } from 'lucide-react';

export function ProblemSolver() {
  const [problems, setProblems] = useState<ProblemFrameworkData[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);

  // Active editing state
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [frameworkType, setFrameworkType] = useState<'5whys' | 'swot'>('5whys');
  const [status, setStatus] = useState<'open' | 'resolved'>('open');
  const [aiAnalysis, setAiAnalysis] = useState('');

  // 5 Whys state
  const [whys, setWhys] = useState<string[]>(['', '', '', '', '']);

  // SWOT state
  const [swot, setSwot] = useState({
    s: [] as string[],
    w: [] as string[],
    o: [] as string[],
    t: [] as string[]
  });

  // SWOT input helpers
  const [newItem, setNewItem] = useState('');
  const [targetQuad, setTargetQuad] = useState<'s' | 'w' | 'o' | 't'>('s');

  const [isLoading, setIsLoading] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [isAnalyzing, setIsAnalyzing] = useState(false);

  useEffect(() => {
    loadProblems();
  }, []);

  async function loadProblems() {
    setIsLoading(true);
    try {
      const data = await api.getProblems();
      setProblems(data);
    } catch (err) {
      console.error(err);
    } finally {
      setIsLoading(false);
    }
  }

  function handleCreateNew(type: '5whys' | 'swot') {
    const id = 'prob_' + Date.now();
    setSelectedId(id);
    setTitle('');
    setDescription('');
    setFrameworkType(type);
    setStatus('open');
    setAiAnalysis('');
    
    // reset states
    setWhys(['', '', '', '', '']);
    setSwot({ s: [], w: [], o: [], t: [] });
  }

  async function handleSelect(id: string) {
    setIsLoading(true);
    try {
      const p = await api.getProblem(id);
      setSelectedId(p.id);
      setTitle(p.title);
      setDescription(p.description || '');
      setFrameworkType(p.framework_type);
      setStatus(p.status);
      setAiAnalysis(p.ai_analysis || '');
      
      if (p.framework_type === '5whys') {
        const answers = p.framework_data.answers || ['', '', '', '', ''];
        // Ensure always 5 elements
        while (answers.length < 5) answers.push('');
        setWhys(answers);
      } else {
        setSwot(p.framework_data || { s: [], w: [], o: [], t: [] });
      }
    } catch (err) {
      console.error(err);
    } finally {
      setIsLoading(false);
    }
  }

  function handleAddSwotItem() {
    if (!newItem.trim()) return;
    const currentQuad = swot[targetQuad];
    if (currentQuad.includes(newItem.trim())) return;
    
    setSwot(prev => ({
      ...prev,
      [targetQuad]: [...prev[targetQuad], newItem.trim()]
    }));
    setNewItem('');
  }

  function handleRemoveSwotItem(quad: 's' | 'w' | 'o' | 't', val: string) {
    setSwot(prev => ({
      ...prev,
      [quad]: prev[quad].filter(item => item !== val)
    }));
  }

  function handleWhyChange(index: number, val: string) {
    const updated = [...whys];
    updated[index] = val;
    setWhys(updated);
  }

  async function handleSave() {
    if (!selectedId || !title.trim()) return;
    setIsSaving(true);
    try {
      const problemData: ProblemFrameworkData = {
        id: selectedId,
        title: title.trim(),
        description,
        status,
        framework_type: frameworkType,
        framework_data: frameworkType === '5whys' ? { answers: whys } : swot,
        ai_analysis: aiAnalysis
      };
      await api.saveProblem(problemData);
      await loadProblems();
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
      const analysis = await api.analyzeProblem(selectedId);
      setAiAnalysis(analysis);
    } catch (err) {
      console.error(err);
    } finally {
      setIsAnalyzing(false);
    }
  }

  async function handleDelete(id: string) {
    if (!confirm('Are you sure you want to delete this problem sheet?')) return;
    setIsLoading(true);
    try {
      await api.deleteProblem(id);
      if (selectedId === id) setSelectedId(null);
      await loadProblems();
    } catch (err) {
      console.error(err);
    } finally {
      setIsLoading(false);
    }
  }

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
            <h2 style={{ fontSize: '1.5rem', fontWeight: 700 }}>Problem Solver Board</h2>
            <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem' }}>Deconstruct issues with the "5 Whys" root-cause method or strategic "SWOT" planning.</p>
          </div>
          <div style={{ display: 'flex', gap: '0.75rem' }}>
            <button className="btn btn-secondary" onClick={() => handleCreateNew('5whys')}>
              <GitCommit size={16} /> 5 Whys Solver
            </button>
            <button className="btn btn-primary" onClick={() => handleCreateNew('swot')}>
              <LayoutGrid size={16} /> SWOT Planner
            </button>
          </div>
        </div>

        {isLoading ? (
          <div style={{ display: 'flex', justifyContent: 'center', padding: '3rem' }}>
            <Loader2 className="loading-spinner" style={{ borderTopColor: 'var(--primary)' }} />
          </div>
        ) : problems.length === 0 ? (
          <div className="card text-center" style={{ padding: '3rem', color: 'var(--text-muted)' }}>
            <Clipboard size={48} style={{ margin: '0 auto 1rem', opacity: 0.5 }} />
            <p>No problem solver sheets saved yet. Choose a solver framework above to start.</p>
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
            {problems.map((p) => (
              <div
                key={p.id}
                className="card"
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  cursor: 'pointer',
                  transition: 'transform 0.2s',
                }}
                onClick={() => handleSelect(p.id)}
              >
                <div>
                  <h3 style={{ fontWeight: 600, marginBottom: '0.25rem' }}>{p.title || 'Untitled Problem'}</h3>
                  <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                    Type: <span style={{ fontWeight: 600, color: 'var(--primary)' }}>{p.framework_type === '5whys' ? '5 Whys Root Cause' : 'SWOT Strategic Matrix'}</span> • Status: {' '}
                    <span className={`badge ${p.status === 'resolved' ? 'success' : 'warning'}`}>
                      {p.status}
                    </span>
                  </p>
                </div>
                <button
                  className="btn btn-danger"
                  style={{ padding: '0.5rem' }}
                  onClick={(e) => {
                    e.stopPropagation();
                    handleDelete(p.id);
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

  const isWhySubmitDisabled = frameworkType === '5whys' && !whys[0].trim();
  const isSwotSubmitDisabled = frameworkType === 'swot' && (swot.s.length === 0 && swot.w.length === 0 && swot.o.length === 0 && swot.t.length === 0);

  return (
    <div className="matrix-pane">
      {/* Header bar */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <button className="btn btn-secondary" onClick={() => setSelectedId(null)}>
          <ArrowLeft size={16} /> Back to List
        </button>
        <div style={{ display: 'flex', gap: '0.75rem' }}>
          <button className="btn btn-secondary" onClick={handleSave} disabled={isSaving}>
            {isSaving ? <Loader2 size={16} className="loading-spinner" /> : <Save size={16} />} Save Sheet
          </button>
          <button className="btn btn-primary" onClick={handleAnalyze} disabled={isAnalyzing || isWhySubmitDisabled || isSwotSubmitDisabled}>
            {isAnalyzing ? <Loader2 size={16} className="loading-spinner" /> : <Brain size={16} />} AI Mentor Review
          </button>
        </div>
      </div>

      {/* Title Details Card */}
      <div className="card">
        <div className="form-group">
          <label htmlFor="problem-title">Problem Statement / Topic</label>
          <input
            id="problem-title"
            type="text"
            className="input-field"
            placeholder="e.g. Project deliverable missed the deadline"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            style={{ fontSize: '1.1rem', fontWeight: 600 }}
          />
        </div>
        <div className="form-group">
          <label htmlFor="problem-desc">Background / Context description</label>
          <textarea
            id="problem-desc"
            className="input-field"
            placeholder="Describe what occurred, any contributing factors, or context..."
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            style={{ minHeight: '60px', resize: 'vertical' }}
          />
        </div>
        <div className="form-group">
          <label htmlFor="problem-status">Status</label>
          <select
            id="problem-status"
            className="input-field"
            value={status}
            onChange={(e) => setStatus(e.target.value as 'open' | 'resolved')}
            style={{ width: '150px' }}
          >
            <option value="open">Open</option>
            <option value="resolved">Resolved</option>
          </select>
        </div>
      </div>

      {/* Framework specific layout */}
      {frameworkType === '5whys' ? (
        <div className="card">
          <h3 className="card-title"><GitCommit size={18} style={{ color: 'var(--primary)' }} /> 5 Whys Drill Down</h3>
          <p style={{ color: 'var(--text-muted)', fontSize: '0.85rem', marginBottom: '1.5rem' }}>
            Start with the main problem and ask "Why did this happen?" repeatedly. Write down each answer, then ask "Why" to that answer to dive deeper.
          </p>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
            {whys.map((why, idx) => {
              const prevFilled = idx === 0 || whys[idx - 1].trim().length > 0;
              return (
                <div key={idx} className="why-chain-item" style={{ opacity: prevFilled ? 1 : 0.4 }}>
                  <div className="why-number">{idx + 1}</div>
                  <input
                    type="text"
                    className="input-field"
                    style={{ marginBottom: 0 }}
                    placeholder={idx === 0 ? "Why did the main problem happen?" : `Why did the answer in step ${idx} happen?`}
                    value={why}
                    onChange={(e) => handleWhyChange(idx, e.target.value)}
                    disabled={!prevFilled}
                  />
                </div>
              );
            })}
          </div>
        </div>
      ) : (
        /* SWOT Quadrants */
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
          {/* Swot Builder Form */}
          <div className="card">
            <h3 className="card-title"><LayoutGrid size={18} style={{ color: 'var(--primary)' }} /> SWOT Matrix Builder</h3>
            <div style={{ display: 'flex', gap: '0.75rem', alignItems: 'center' }}>
              <select
                className="input-field"
                value={targetQuad}
                onChange={(e) => setTargetQuad(e.target.value as 's' | 'w' | 'o' | 't')}
                style={{ width: '160px', marginBottom: 0 }}
              >
                <option value="s">Strengths</option>
                <option value="w">Weaknesses</option>
                <option value="o">Opportunities</option>
                <option value="t">Threats</option>
              </select>
              <input
                type="text"
                className="input-field"
                style={{ marginBottom: 0, flex: 1 }}
                placeholder={`Add item to ${targetQuad === 's' ? 'Strengths' : targetQuad === 'w' ? 'Weaknesses' : targetQuad === 'o' ? 'Opportunities' : 'Threats'}...`}
                value={newItem}
                onChange={(e) => setNewItem(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && handleAddSwotItem()}
              />
              <button className="btn btn-primary" onClick={handleAddSwotItem}>
                <Plus size={18} /> Add
              </button>
            </div>
          </div>

          {/* SWOT Grid */}
          <div className="swot-grid">
            <div className="swot-quadrant s">
              <h4>S • STRENGTHS</h4>
              <div className="pill-list">
                {swot.s.map((x) => (
                  <span key={x} className="pill">
                    {x}
                    <button onClick={() => handleRemoveSwotItem('s', x)}><Trash2 size={12} /></button>
                  </span>
                ))}
              </div>
            </div>

            <div className="swot-quadrant w">
              <h4>W • WEAKNESSES</h4>
              <div className="pill-list">
                {swot.w.map((x) => (
                  <span key={x} className="pill">
                    {x}
                    <button onClick={() => handleRemoveSwotItem('w', x)}><Trash2 size={12} /></button>
                  </span>
                ))}
              </div>
            </div>

            <div className="swot-quadrant o">
              <h4>O • OPPORTUNITIES</h4>
              <div className="pill-list">
                {swot.o.map((x) => (
                  <span key={x} className="pill">
                    {x}
                    <button onClick={() => handleRemoveSwotItem('o', x)}><Trash2 size={12} /></button>
                  </span>
                ))}
              </div>
            </div>

            <div className="swot-quadrant t">
              <h4>T • THREATS</h4>
              <div className="pill-list">
                {swot.t.map((x) => (
                  <span key={x} className="pill">
                    {x}
                    <button onClick={() => handleRemoveSwotItem('t', x)}><Trash2 size={12} /></button>
                  </span>
                ))}
              </div>
            </div>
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
              <span style={{ color: 'var(--text-muted)' }}>The mentor is running strategic diagnostics, formulating actionable root solutions...</span>
            </div>
          ) : (
            <div>{renderAnalysisMarkdown(aiAnalysis)}</div>
          )}
        </div>
      )}
    </div>
  );
}
