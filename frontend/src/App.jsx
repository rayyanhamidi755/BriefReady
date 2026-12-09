import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertCircle, ArrowRight, ArrowUpRight, BadgeCheck, Bell, BookOpen,
  Check, CheckCircle2, ChevronDown, ChevronRight, CircleHelp, ClipboardCheck,
  Copy, Download, FileText, FolderKanban, Lightbulb, ListChecks,
  LoaderCircle, LockKeyhole, Menu, MessageCircleQuestion, Plus, RefreshCw,
  ShieldCheck, Sparkles, Target, WandSparkles, X,
} from 'lucide-react';
import { analyzeProject, checkBackendHealth, regenerateSection } from './services/api';
import {
  SAMPLE_REQUEST, countByStatus, formatDate, getErrorMessage,
  getHighlightedSegments, titleCase, toBriefText,
} from './utils/analysis';

const FILTERS = [
  { id: 'ALL', label: 'All requirements' },
  { id: 'CONFIRMED', label: 'Confirmed' },
  { id: 'UNCLEAR', label: 'Unclear' },
  { id: 'MISSING', label: 'Missing' },
];

const REGENERATE_LABELS = {
  PROJECT_BRIEF: 'Project brief',
  DELIVERABLES: 'Deliverables',
  CLIENT_QUESTIONS: 'Client questions',
  VAGUE_TERMS: 'Vague terms',
};

function BrandMark() {
  return (
    <div className="brand-lockup">
      <div className="brand-mark"><span /><span /><span /><span /></div>
      <div className="brand-wordmark">Brief<span>Ready</span><small>PROJECT CLARITY, BUILT IN</small></div>
    </div>
  );
}

function IconButton({ children, label, onClick, className = '', disabled = false, title }) {
  return <button className={`icon-button ${className}`} type="button" aria-label={label} title={title || label} onClick={onClick} disabled={disabled}>{children}</button>;
}

function Button({ children, variant = 'secondary', className = '', type = 'button', ...props }) {
  return <button type={type} className={`button button-${variant} ${className}`} {...props}>{children}</button>;
}

function StatusPill({ status }) {
  const value = String(status || 'UNCLEAR').toLowerCase();
  return <span className={`status-pill status-${value}`}>{titleCase(value)}</span>;
}

function TinyTag({ children, tone = 'neutral' }) {
  return <span className={`tiny-tag tiny-${tone}`}>{children}</span>;
}

function MetricCard({ icon: Icon, label, value, note, tone }) {
  return (
    <div className={`metric-card metric-${tone}`}>
      <div className="metric-top"><span className="metric-icon"><Icon size={17} /></span><span className="metric-label">{label}</span></div>
      <div className="metric-value">{value}</div>
      <div className="metric-note">{note}</div>
    </div>
  );
}

function SectionHeading({ eyebrow, title, subtitle, action }) {
  return (
    <div className="section-heading">
      <div><div className="eyebrow">{eyebrow}</div><h2>{title}</h2>{subtitle && <p>{subtitle}</p>}</div>
      {action}
    </div>
  );
}

function RegenerateComposer({ section, value, onChange, onCancel, onSubmit, busy }) {
  return (
    <div className="regenerate-composer">
      <div className="regenerate-title"><WandSparkles size={15} /> Refine this section with AI</div>
      <textarea value={value} onChange={(event) => onChange(event.target.value)} rows={2} placeholder="Example: Make the questions shorter and prioritise payment decisions…" maxLength={2000} />
      <div className="regenerate-footer"><span>{value.length}/2000 characters · Leave blank for a fresh version</span><div><Button onClick={onCancel}>Cancel</Button><Button variant="primary" onClick={() => onSubmit(section)} disabled={busy}>{busy ? <LoaderCircle className="spin" size={15} /> : <Sparkles size={15} />} Regenerate</Button></div></div>
    </div>
  );
}

function App() {
  const [requestText, setRequestText] = useState('');
  const [result, setResult] = useState(null);
  const [busy, setBusy] = useState(false);
  const [regenerating, setRegenerating] = useState('');
  const [regenSection, setRegenSection] = useState('');
  const [regenInstruction, setRegenInstruction] = useState('');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [backendStatus, setBackendStatus] = useState('checking');
  const [filter, setFilter] = useState('ALL');
  const [selectedRequirement, setSelectedRequirement] = useState(null);
  const [briefEditing, setBriefEditing] = useState(false);
  const [checkedDeliverables, setCheckedDeliverables] = useState({});
  const [mobileMenu, setMobileMenu] = useState(false);
  const [copying, setCopying] = useState('');

  const analysis = result?.analysis;
  const requirements = analysis?.requirements || [];
  const counts = useMemo(() => countByStatus(requirements), [requirements]);
  const filteredRequirements = useMemo(() => requirements.filter((item) => filter === 'ALL' || item.status === filter), [requirements, filter]);
  const deliverables = analysis?.deliverables || [];
  const questions = analysis?.clientQuestions || [];
  const vagueTerms = analysis?.vagueTerms || [];
  const brief = analysis?.projectBrief || {};
  const checklistDone = deliverables.filter((item) => checkedDeliverables[item.id]).length;
  const completionPercent = deliverables.length ? Math.round((checklistDone / deliverables.length) * 100) : 0;

  const refreshHealth = useCallback(async () => {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 4000);
    try {
      const health = await checkBackendHealth(controller.signal);
      setBackendStatus(health?.status === 'UP' ? 'online' : 'offline');
    } catch {
      setBackendStatus('offline');
    } finally {
      clearTimeout(timeout);
    }
  }, []);

  useEffect(() => {
    refreshHealth();
    const interval = setInterval(refreshHealth, 25000);
    return () => clearInterval(interval);
  }, [refreshHealth]);

  useEffect(() => {
    if (!notice) return undefined;
    const timer = setTimeout(() => setNotice(''), 2800);
    return () => clearTimeout(timer);
  }, [notice]);

  const handleAnalyze = async (event) => {
    event?.preventDefault();
    if (!requestText.trim()) {
      setError('Paste a client request before starting the analysis.');
      return;
    }
    if (requestText.trim().length > 12000) {
      setError('Your request is longer than the 12,000 character limit.');
      return;
    }
    setBusy(true);
    setError('');
    setNotice('');
    setSelectedRequirement(null);
    setBriefEditing(false);
    setRegenSection('');
    setCheckedDeliverables({});
    try {
      const data = await analyzeProject(requestText.trim());
      if (!data?.analysis) throw new Error('The backend returned an unexpected analysis response.');
      setResult(data);
      setFilter('ALL');
      setNotice('Analysis complete. Review the draft before sharing it.');
      window.setTimeout(() => document.getElementById('analysis-results')?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 120);
    } catch (requestError) {
      setError(getErrorMessage(requestError));
      refreshHealth();
    } finally {
      setBusy(false);
    }
  };

  const copyText = async (key, text) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopying(key);
      setNotice('Copied to clipboard.');
      setTimeout(() => setCopying(''), 1500);
    } catch {
      setError('Clipboard access is unavailable in this browser. Select and copy the text manually.');
    }
  };

  const updateBriefField = (field, value) => {
    setResult((current) => ({ ...current, analysis: { ...current.analysis, projectBrief: { ...current.analysis.projectBrief, [field]: value } } }));
  };

  const regenerate = async (section) => {
    if (!result) return;
    const currentContent = {
      PROJECT_BRIEF: result.analysis.projectBrief,
      DELIVERABLES: result.analysis.deliverables,
      CLIENT_QUESTIONS: result.analysis.clientQuestions,
      VAGUE_TERMS: result.analysis.vagueTerms,
    }[section];
    setRegenerating(section);
    setError('');
    try {
      const response = await regenerateSection({
        originalRequest: result.originalRequest,
        section,
        currentContent,
        additionalInstruction: regenInstruction.trim(),
      });
      const field = {
        PROJECT_BRIEF: 'projectBrief',
        DELIVERABLES: 'deliverables',
        CLIENT_QUESTIONS: 'clientQuestions',
        VAGUE_TERMS: 'vagueTerms',
      }[section];
      setResult((current) => ({
        ...current,
        analysisMode: response.analysisMode || current.analysisMode,
        analysis: { ...current.analysis, [field]: response.content },
      }));
      setRegenSection('');
      setRegenInstruction('');
      setNotice(response.note || `${REGENERATE_LABELS[section]} regenerated. Review the result.`);
    } catch (requestError) {
      setError(getErrorMessage(requestError));
    } finally {
      setRegenerating('');
    }
  };

  const openRegenerate = (section) => {
    setRegenSection((current) => current === section ? '' : section);
    setRegenInstruction('');
  };

  const toggleDeliverable = (id) => setCheckedDeliverables((current) => ({ ...current, [id]: !current[id] }));

  const selectRequirement = (item) => {
    setSelectedRequirement((current) => current === item.id ? null : item.id);
    if (item.evidenceQuote) {
      window.setTimeout(() => document.getElementById('source-card')?.scrollIntoView({ behavior: 'smooth', block: 'nearest' }), 60);
    }
  };

  const startNew = () => {
    setResult(null);
    setRequestText('');
    setError('');
    setNotice('Workspace cleared. Add a new client request when ready.');
    setFilter('ALL');
    setBriefEditing(false);
    setSelectedRequirement(null);
    setCheckedDeliverables({});
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const evidenceSegments = useMemo(() => getHighlightedSegments(result?.originalRequest || '', requirements, vagueTerms, selectedRequirement), [result?.originalRequest, requirements, vagueTerms, selectedRequirement]);

  return (
    <div className="app-shell">
      <aside className={`sidebar ${mobileMenu ? 'sidebar-open' : ''}`}>
        <div className="sidebar-top"><BrandMark /><IconButton label="Close navigation" className="mobile-close" onClick={() => setMobileMenu(false)}><X size={18} /></IconButton></div>
        <div className="workspace-switcher"><div className="workspace-avatar">BR</div><div><strong>Workspace</strong><span>Personal workspace</span></div><ChevronDown size={15} /></div>
        <div className="sidebar-section-label">WORKSPACE</div>
        <nav className="side-nav" aria-label="Main navigation">
          <button className="side-link active" type="button" onClick={() => { setMobileMenu(false); window.scrollTo({ top: 0, behavior: 'smooth' }); }}><FolderKanban size={18} /><span>Analysis workspace</span><span className="nav-dot" /></button>
          <button className="side-link" type="button" onClick={startNew}><Plus size={18} /><span>New analysis</span><kbd>⌘ N</kbd></button>
          <button className="side-link" type="button" onClick={() => document.getElementById('how-it-works')?.scrollIntoView({ behavior: 'smooth' })}><BookOpen size={18} /><span>How it works</span></button>
        </nav>
        <div className="sidebar-section-label sidebar-label-spaced">TOOLS</div>
        <nav className="side-nav">
          <button className="side-link" type="button" onClick={() => result && document.getElementById('brief-card')?.scrollIntoView({ behavior: 'smooth' })}><FileText size={18} /><span>Project brief</span></button>
          <button className="side-link" type="button" onClick={() => result && document.getElementById('deliverables-card')?.scrollIntoView({ behavior: 'smooth' })}><ListChecks size={18} /><span>Deliverables</span></button>
          <button className="side-link" type="button" onClick={() => result && document.getElementById('questions-card')?.scrollIntoView({ behavior: 'smooth' })}><MessageCircleQuestion size={18} /><span>Client questions</span></button>
        </nav>
        <div className="sidebar-spacer" />
        <div className="sidebar-ai-card">
          <div className="ai-card-icon"><Sparkles size={17} /></div>
          <div className="ai-card-title">Built for clearer starts</div>
          <p>Turn a conversation into a scope everyone can agree on.</p>
          <button type="button" onClick={() => document.getElementById('request-input')?.focus()}>Start an analysis <ArrowUpRight size={14} /></button>
        </div>
        <div className="sidebar-status"><span className={`connection-dot ${backendStatus}`} /><div><strong>Backend connection</strong><small>{backendStatus === 'online' ? 'Connected · API online' : backendStatus === 'checking' ? 'Checking service…' : 'Not reachable'}</small></div><IconButton label="Refresh backend status" onClick={refreshHealth}><RefreshCw size={14} /></IconButton></div>
        <div className="sidebar-footer"><span>BRIEFREADY · BETA</span><span>v1.0</span></div>
      </aside>

      {mobileMenu && <button className="mobile-scrim" aria-label="Close navigation" onClick={() => setMobileMenu(false)} />}

      <main className="main-panel">
        <header className="topbar">
          <div className="topbar-left"><IconButton label="Open navigation" className="mobile-menu-button" onClick={() => setMobileMenu(true)}><Menu size={20} /></IconButton><div className="breadcrumbs"><span>Workspace</span><ChevronRight size={14} /><strong>Analysis</strong></div></div>
          <div className="topbar-right"><div className={`topbar-health ${backendStatus}`}><span className="connection-dot" />{backendStatus === 'online' ? 'All systems operational' : backendStatus === 'checking' ? 'Checking connection' : 'Backend offline'}</div><IconButton label="Notifications" className="topbar-icon"><Bell size={17} /><i /></IconButton><div className="topbar-divider" /><div className="user-profile"><div className="user-avatar">TO</div><div><strong>The Optimizer</strong><span>Project team</span></div><ChevronDown size={14} /></div></div>
        </header>

        <div className="page-content">
          <section className="page-intro">
            <div>
              <div className="intro-kicker"><span className="kicker-line" /> AI-POWERED REQUIREMENT ANALYSIS</div>
              <h1>Make the brief clear.<br /><span>Make the build better.</span></h1>
              <p>Turn loose client messages into a scope your team can actually deliver.</p>
            </div>
            <div className="intro-actions"><div className="privacy-note"><ShieldCheck size={16} /><span>Your request stays in your workspace</span></div>{result && <Button onClick={() => window.print()}><Download size={16} /> Export PDF</Button>}</div>
          </section>

          <section className="intake-card" aria-labelledby="request-heading">
            <div className="intake-header">
              <div className="intake-heading-wrap"><div className="intake-icon"><WandSparkles size={19} /></div><div><div className="card-overline">START WITH THE CLIENT'S WORDS</div><h2 id="request-heading">What are they asking you to build?</h2><p>Paste the request exactly as you received it. BriefReady will separate facts from assumptions.</p></div></div>
              <div className="intake-header-meta"><span className="secure-tag"><LockKeyhole size={12} /> Private by design</span></div>
            </div>
            <form onSubmit={handleAnalyze}>
              <div className="textarea-shell"><textarea id="request-input" value={requestText} onChange={(event) => { setRequestText(event.target.value); if (error) setError(''); }} maxLength={12000} placeholder="Paste a client message, email or project description here…\n\nExample: We need a modern website for our new brand. It should be fast, simple and ready soon." aria-label="Client project request" /><div className="textarea-bottom"><span className="input-hint"><span className="input-hint-dot" /> Keep the original wording for traceable evidence</span><span className={requestText.length > 11000 ? 'char-count warning' : 'char-count'}>{requestText.length.toLocaleString()} / 12,000</span></div></div>
              {error && <div className="error-banner"><AlertCircle size={17} /><span>{error}</span><button type="button" onClick={() => setError('')} aria-label="Dismiss error"><X size={15} /></button></div>}
              <div className="intake-footer"><div className="sample-actions"><span>Try an example</span><button type="button" onClick={() => { setRequestText(SAMPLE_REQUEST); setError(''); }}>E-commerce website</button><button type="button" onClick={() => { setRequestText('We need a customer support chatbot for our website. It should answer common questions, be smart and connect with our existing system. Launch it quickly.'); setError(''); }}>Customer support bot</button></div><Button type="submit" variant="primary" className="analyze-button" disabled={busy || backendStatus === 'offline'}>{busy ? <><LoaderCircle size={17} className="spin" /> Analysing request…</> : <><Sparkles size={17} /> Analyse request <ArrowRight size={16} /></>}</Button></div>
            </form>
          </section>

          {!result && (
            <section className="welcome-grid" id="how-it-works">
              <div className="welcome-card">
                <div className="welcome-copy"><span className="welcome-label">YOUR CLARITY WORKFLOW</span><h2>From a vague message<br />to a confident starting point.</h2><p>BriefReady reads the request, traces what it finds back to the source, and prepares the questions that move work forward.</p></div>
                <div className="workflow-steps">
                  <div className="workflow-step"><div className="step-number">01</div><div className="step-icon blue"><FileText size={17} /></div><div><strong>Paste the request</strong><span>Keep the client's original words intact.</span></div></div>
                  <div className="step-connector" />
                  <div className="workflow-step"><div className="step-number">02</div><div className="step-icon violet"><Sparkles size={17} /></div><div><strong>Separate fact from uncertainty</strong><span>Find confirmed, unclear and missing details.</span></div></div>
                  <div className="step-connector" />
                  <div className="workflow-step"><div className="step-number">03</div><div className="step-icon green"><ClipboardCheck size={17} /></div><div><strong>Leave with a usable brief</strong><span>Edit the scope, checklist and client questions.</span></div></div>
                </div>
              </div>
              <div className="principle-card"><div className="principle-orbit orbit-one" /><div className="principle-orbit orbit-two" /><div className="principle-icon"><ShieldCheck size={23} /></div><span className="welcome-label">THE BRIEFREADY PRINCIPLE</span><h3>Never turn an assumption into a fact.</h3><p>Every confirmed or unclear requirement should point back to the words that support it. Anything not provided stays marked for confirmation.</p><div className="principle-foot"><BadgeCheck size={15} /> Evidence-led analysis</div></div>
            </section>
          )}

          {result && (
            <div id="analysis-results" className="results-area">
              <div className="result-heading-row">
                <div><div className="result-eyebrow"><span className="success-pulse" /> ANALYSIS COMPLETE <span className="result-separator">/</span> {formatDate(result.generatedAt)}</div><h2>{brief.projectTitle || 'Project analysis'}</h2><p>{analysis.summary || 'Your project request has been structured into reviewable requirements.'}</p></div>
                <div className="result-actions"><TinyTag tone={String(result.analysisMode || '').toLowerCase().includes('demo') ? 'warning' : 'success'}>{String(result.analysisMode || 'LIVE_AI').replaceAll('_', ' ')}</TinyTag><Button onClick={() => copyText('source', result.originalRequest)}><Copy size={15} /> Copy request</Button><Button variant="primary" onClick={() => window.print()}><Download size={15} /> Export PDF</Button></div>
              </div>

              <div className="metrics-grid">
                <MetricCard icon={CheckCircle2} label="Confirmed" value={counts.CONFIRMED} note="Explicitly stated" tone="confirmed" />
                <MetricCard icon={AlertCircle} label="Needs clarity" value={counts.UNCLEAR} note="Mentioned, but vague" tone="unclear" />
                <MetricCard icon={CircleHelp} label="Missing" value={counts.MISSING} note="Not provided yet" tone="missing" />
                <MetricCard icon={ClipboardCheck} label="Deliverables" value={deliverables.length} note={`${checklistDone} marked complete`} tone="deliverables" />
              </div>

              {analysis.warnings?.length > 0 && <div className="warning-strip"><div className="warning-strip-icon"><AlertCircle size={16} /></div><div><strong>Worth reviewing before you commit</strong><span>{analysis.warnings.join(' ')}</span></div></div>}

              <section className="brief-card panel-card" id="brief-card">
                <div className="panel-header"><div className="panel-title-group"><div className="panel-icon brief-icon"><FileText size={17} /></div><div><div className="card-overline">THE WORKING DOCUMENT</div><h3>Project brief</h3><p>A structured draft built from the client's request.</p></div></div><div className="panel-actions"><Button onClick={() => copyText('brief', toBriefText(brief))}><Copy size={14} /> {copying === 'brief' ? 'Copied' : 'Copy brief'}</Button><Button onClick={() => openRegenerate('PROJECT_BRIEF')} disabled={Boolean(regenerating)}><RefreshCw size={14} /> Regenerate</Button><Button variant="primary" onClick={() => setBriefEditing((current) => !current)}>{briefEditing ? <Check size={15} /> : <FileText size={15} />}{briefEditing ? 'Done editing' : 'Edit brief'}</Button></div></div>
                {regenSection === 'PROJECT_BRIEF' && <RegenerateComposer section="PROJECT_BRIEF" value={regenInstruction} onChange={setRegenInstruction} onCancel={() => setRegenSection('')} onSubmit={regenerate} busy={regenerating === 'PROJECT_BRIEF'} />}
                <div className="brief-form-grid">
                  <BriefField label="Project title" value={brief.projectTitle} editing={briefEditing} onChange={(value) => updateBriefField('projectTitle', value)} />
                  <BriefField label="Timeline" value={brief.timeline} editing={briefEditing} onChange={(value) => updateBriefField('timeline', value)} />
                  <BriefField label="Budget" value={brief.budget} editing={briefEditing} onChange={(value) => updateBriefField('budget', value)} />
                  <BriefField label="Overview" value={brief.overview} editing={briefEditing} onChange={(value) => updateBriefField('overview', value)} wide multiline />
                  <BriefListField label="Objectives" value={brief.objectives} editing={briefEditing} onChange={(value) => updateBriefField('objectives', value)} />
                  <BriefListField label="Confirmed scope" value={brief.confirmedScope} editing={briefEditing} onChange={(value) => updateBriefField('confirmedScope', value)} />
                  <BriefListField label="To be confirmed" value={brief.toBeConfirmed} editing={briefEditing} onChange={(value) => updateBriefField('toBeConfirmed', value)} accent="amber" />
                  <BriefListField label="Constraints" value={brief.constraints} editing={briefEditing} onChange={(value) => updateBriefField('constraints', value)} />
                  <BriefListField label="Responsibilities" value={brief.responsibilities} editing={briefEditing} onChange={(value) => updateBriefField('responsibilities', value)} />
                  <BriefListField label="Acceptance criteria" value={brief.acceptanceCriteria} editing={briefEditing} onChange={(value) => updateBriefField('acceptanceCriteria', value)} />
                </div>
                {briefEditing && <div className="editing-note"><CheckCircle2 size={14} /> Your edits are held in this browser session and included in Copy / PDF exports. They do not alter the original client message.</div>}
              </section>

              <div className="analysis-grid">
                <div className="analysis-column">
                  <section className="panel-card requirements-card" id="requirements-card">
                    <div className="panel-header requirements-header"><div className="panel-title-group"><div className="panel-icon requirements-icon"><Target size={17} /></div><div><div className="card-overline">WHAT THE CLIENT ACTUALLY SAID</div><h3>Requirements analysis</h3><p>Each item is classified and tied to source evidence.</p></div></div><div className="requirement-count">{requirements.length} items</div></div>
                    <div className="filter-row" role="tablist" aria-label="Filter requirements">{FILTERS.map((item) => <button type="button" key={item.id} role="tab" aria-selected={filter === item.id} className={filter === item.id ? 'filter-tab active' : 'filter-tab'} onClick={() => setFilter(item.id)}>{item.label}<span>{item.id === 'ALL' ? requirements.length : counts[item.id]}</span></button>)}</div>
                    <div className="requirement-list">
                      {filteredRequirements.length === 0 && <div className="empty-list">No requirements in this category.</div>}
                      {filteredRequirements.map((item) => <RequirementRow key={item.id || item.title} item={item} selected={selectedRequirement === item.id} onSelect={() => selectRequirement(item)} />)}
                    </div>
                    <div className="requirements-foot"><ShieldCheck size={15} /><span>Evidence is checked against the original request. Review every draft before treating it as agreed scope.</span></div>
                  </section>

                  <section className="panel-card source-card" id="source-card">
                    <div className="panel-header"><div className="panel-title-group"><div className="panel-icon source-icon"><BookOpen size={17} /></div><div><div className="card-overline">SOURCE OF TRUTH</div><h3>Original client request</h3><p>Highlighted phrases show where analysis items came from.</p></div></div><Button onClick={() => copyText('source', result.originalRequest)}><Copy size={14} /> Copy</Button></div>
                    <div className="source-legend"><span><i className="legend-dot legend-confirmed" /> Confirmed</span><span><i className="legend-dot legend-unclear" /> Unclear</span><span><i className="legend-dot legend-vague" /> Vague wording</span></div>
                    <div className="source-text">{evidenceSegments.map((segment, index) => segment.type === 'plain' ? <span key={index}>{segment.text}</span> : <mark key={`${segment.id}-${index}`} className={`evidence-mark mark-${segment.type} ${segment.selected ? 'mark-selected' : ''}`} title="Evidence from the original request">{segment.text}</mark>)}</div>
                    {selectedRequirement && <div className="selected-evidence-note"><span className="selected-evidence-dot" /> Selected requirement evidence is highlighted above.<button type="button" onClick={() => setSelectedRequirement(null)}>Clear selection</button></div>}
                  </section>
                </div>

                <div className="analysis-column">
                  <section className="panel-card vague-card">
                    <div className="panel-header"><div className="panel-title-group"><div className="panel-icon vague-icon"><Lightbulb size={17} /></div><div><div className="card-overline">AMBIGUITY CHECK</div><h3>Vague terms</h3><p>Words that need a shared, measurable meaning.</p></div></div><span className="count-badge">{vagueTerms.length}</span></div>
                    {regenSection === 'VAGUE_TERMS' && <RegenerateComposer section="VAGUE_TERMS" value={regenInstruction} onChange={setRegenInstruction} onCancel={() => setRegenSection('')} onSubmit={regenerate} busy={regenerating === 'VAGUE_TERMS'} />}
                    {vagueTerms.length ? <div className="vague-list">{vagueTerms.map((item) => <div className="vague-item" key={item.id || item.term}><div className="vague-term-row"><span className="vague-term">“{item.term}”</span><TinyTag tone="warning">Needs definition</TinyTag></div><p>{item.explanation}</p><div className="suggested-question"><MessageCircleQuestion size={14} /><span>{item.suggestedQuestion}</span><IconButton label="Copy suggested question" onClick={() => copyText(`vague-${item.id}`, item.suggestedQuestion)}><Copy size={13} /></IconButton></div></div>)}</div> : <div className="empty-state-small"><CheckCircle2 size={18} /><span>No vague terms were detected in this request.</span></div>}
                    <div className="panel-bottom-action"><Button onClick={() => openRegenerate('VAGUE_TERMS')} disabled={Boolean(regenerating)}><RefreshCw size={14} /> Regenerate terms</Button></div>
                  </section>

                  <section className="panel-card deliverables-card" id="deliverables-card">
                    <div className="panel-header"><div className="panel-title-group"><div className="panel-icon deliverables-icon"><ListChecks size={17} /></div><div><div className="card-overline">SCOPE TO TRACK</div><h3>Deliverables checklist</h3><p>Tick items as your team confirms or completes them.</p></div></div><span className="count-badge">{deliverables.length}</span></div>
                    {regenSection === 'DELIVERABLES' && <RegenerateComposer section="DELIVERABLES" value={regenInstruction} onChange={setRegenInstruction} onCancel={() => setRegenSection('')} onSubmit={regenerate} busy={regenerating === 'DELIVERABLES'} />}
                    {deliverables.length ? <><div className="checklist-progress"><div className="progress-copy"><span>{checklistDone} of {deliverables.length} completed</span><strong>{completionPercent}%</strong></div><div className="progress-track"><span style={{ width: `${completionPercent}%` }} /></div></div><div className="deliverable-list">{deliverables.map((item) => <label className={`deliverable-row ${checkedDeliverables[item.id] ? 'is-checked' : ''}`} key={item.id || item.title}><input type="checkbox" checked={Boolean(checkedDeliverables[item.id])} onChange={() => toggleDeliverable(item.id)} /><span className="custom-check"><Check size={12} /></span><span className="deliverable-copy"><strong>{item.title}</strong><small>{item.description}</small></span><TinyTag tone={item.origin === 'EXPLICIT' ? 'success' : 'neutral'}>{titleCase(item.origin)}</TinyTag></label>)}</div></> : <div className="empty-state-small"><ClipboardCheck size={18} /><span>No deliverables were returned. Regenerate this section or review the brief.</span></div>}
                    <div className="panel-bottom-action"><Button onClick={() => openRegenerate('DELIVERABLES')} disabled={Boolean(regenerating)}><RefreshCw size={14} /> Regenerate list</Button><Button onClick={() => copyText('deliverables', deliverables.map((item) => `- ${item.title}: ${item.description}`).join('\n'))}><Copy size={14} /> Copy list</Button></div>
                  </section>

                  <section className="panel-card questions-card" id="questions-card">
                    <div className="panel-header"><div className="panel-title-group"><div className="panel-icon questions-icon"><MessageCircleQuestion size={17} /></div><div><div className="card-overline">MOVE THE CONVERSATION FORWARD</div><h3>Ask the client</h3><p>Prioritised questions to close the gaps.</p></div></div><span className="count-badge">{questions.length}</span></div>
                    {regenSection === 'CLIENT_QUESTIONS' && <RegenerateComposer section="CLIENT_QUESTIONS" value={regenInstruction} onChange={setRegenInstruction} onCancel={() => setRegenSection('')} onSubmit={regenerate} busy={regenerating === 'CLIENT_QUESTIONS'} />}
                    {questions.length ? <div className="question-list">{questions.map((item, index) => <div className="question-item" key={item.id || item.question}><div className="question-number">{String(index + 1).padStart(2, '0')}</div><div className="question-main"><div className="question-meta"><TinyTag tone={item.priority === 'HIGH' ? 'danger' : item.priority === 'MEDIUM' ? 'warning' : 'neutral'}>{titleCase(item.priority)} priority</TinyTag></div><strong>{item.question}</strong><small>{item.reason}</small></div><IconButton label="Copy client question" onClick={() => copyText(`question-${item.id}`, item.question)}><Copy size={14} /></IconButton></div>)}</div> : <div className="empty-state-small"><CheckCircle2 size={18} /><span>No clarification questions were generated.</span></div>}
                    <div className="panel-bottom-action"><Button onClick={() => openRegenerate('CLIENT_QUESTIONS')} disabled={Boolean(regenerating)}><RefreshCw size={14} /> Regenerate questions</Button><Button onClick={() => copyText('questions', questions.map((item, index) => `${index + 1}. [${item.priority}] ${item.question}`).join('\n'))}><Copy size={14} /> Copy all</Button></div>
                  </section>
                </div>
              </div>
              <div className="review-footer"><div className="review-footer-icon"><ShieldCheck size={18} /></div><div><strong>Review before you commit.</strong><span>AI-generated analysis is a working draft. Confirm scope, priorities and client decisions with the people involved before estimating or starting development.</span></div><Button onClick={() => window.print()}><Download size={14} /> Save project report</Button></div>
            </div>
          )}

          <footer className="page-footer"><span>© 2026 BriefReady</span><span>Clear requirements. Better delivery.</span><a href="#request-heading">Back to top <ArrowUpRight size={12} /></a></footer>
        </div>
      </main>
      {notice && <div className="toast"><CheckCircle2 size={16} />{notice}<button type="button" onClick={() => setNotice('')} aria-label="Dismiss notification"><X size={14} /></button></div>}
    </div>
  );
}

function BriefField({ label, value, editing, onChange, wide = false, multiline = false }) {
  return <div className={`brief-field ${wide ? 'brief-field-wide' : ''}`}><label>{label}</label>{editing ? (multiline ? <textarea value={value || ''} onChange={(event) => onChange(event.target.value)} rows={3} /> : <input value={value || ''} onChange={(event) => onChange(event.target.value)} />) : <p>{value || <span className="muted-value">To be confirmed</span>}</p>}</div>;
}

function BriefListField({ label, value = [], editing, onChange, accent = 'blue' }) {
  return <div className={`brief-list-field brief-list-${accent}`}><label>{label}</label>{editing ? <textarea value={(value || []).join('\n')} onChange={(event) => onChange(event.target.value.split('\n').map((item) => item.trim()).filter(Boolean))} rows={Math.max(3, Math.min(6, (value || []).length + 1))} placeholder="Add one item per line" /> : (value?.length ? <ul>{value.map((item, index) => <li key={`${index}-${item}`}>{item}</li>)}</ul> : <p className="muted-value">Nothing listed yet</p>)}</div>;
}

function RequirementRow({ item, selected, onSelect }) {
  const confidence = Math.round(Math.max(0, Math.min(1, Number(item.confidenceScore || 0))) * 100);
  return (
    <button type="button" className={`requirement-row ${selected ? 'requirement-selected' : ''}`} onClick={onSelect}>
      <div className="requirement-main"><div className="requirement-title-line"><strong>{item.title}</strong><StatusPill status={item.status} /></div><p>{item.description}</p>
        <div className="requirement-evidence"><span className="evidence-label"><ShieldCheck size={12} /> SOURCE</span>{item.evidenceQuote ? <span className="evidence-quote">“{item.evidenceQuote}”</span> : <span className="evidence-missing">No supporting phrase supplied</span>}</div>
        {item.clarification && <div className="clarification-line"><CircleHelp size={12} />{item.clarification}</div>}
        <div className="requirement-meta"><TinyTag>{titleCase(item.category)}</TinyTag><span className="confidence-label">{titleCase(item.confidence)} confidence</span><span className="confidence-meter"><i style={{ width: `${confidence}%` }} /></span><span className="confidence-number">{confidence}%</span><span className={`severity-tag severity-${String(item.severity || 'LOW').toLowerCase()}`}>{titleCase(item.severity)} impact</span></div>
      </div>
      <ChevronRight size={16} className="requirement-chevron" />
    </button>
  );
}

export default App;
