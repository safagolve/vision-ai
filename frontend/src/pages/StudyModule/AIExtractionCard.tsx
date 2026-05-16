import { useState, useRef, useCallback } from 'react';
import {
  Upload, FileText, Sparkles, Loader2,
  Trash2, PlusCircle, Layers, ChevronDown, ChevronUp,
} from 'lucide-react';
import { useStudy } from '../../StudyContext';
import MarkdownContent from '../../components/MarkdownContent';

const fileCache = new Map<string, File>();

export default function AIExtractionCard() {
  const { results, addResult, removeResult, wordLimit, setWordLimit, maxWordCount } = useStudy();

  const [pendingFiles, setPendingFiles] = useState<File[]>([]);
  const [isLoading, setIsLoading]       = useState(false);
  const [dragOver, setDragOver]         = useState(false);
  const [expandedPdf, setExpandedPdf]   = useState<string | null>(null);
  const [sliderVal, setSliderVal]       = useState(wordLimit || maxWordCount || 0);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const debounceRef  = useRef<ReturnType<typeof setTimeout> | null>(null);

  const hasResults = results.length > 0;

  const uploadFiles = useCallback(async (files: File[], together = false, wLimit = 0) => {
    setIsLoading(true);
    try {
      if (together && files.length > 1) {
        const fd = new FormData();
        files.forEach(f => fd.append('files', f));
        fd.append('word_limit', String(wLimit));
        const res = await fetch('http://localhost:8000/api/study/upload-together', { method: 'POST', body: fd });
        if (!res.ok) { const e = await res.json().catch(() => ({ detail: 'Error' })); throw new Error(e.detail); }
        addResult(await res.json());
      } else {
        for (const file of files) {
          const fd = new FormData();
          fd.append('file', file); fd.append('word_limit', String(wLimit));
          const res = await fetch('http://localhost:8000/api/study/upload', { method: 'POST', body: fd });
          if (!res.ok) { const e = await res.json().catch(() => ({ detail: 'Error' })); throw new Error(e.detail); }
          const data = await res.json();
          addResult(data); fileCache.set(data.filename, file); setExpandedPdf(data.filename);
        }
      }
    } catch (e: unknown) {
      alert(`Upload failed: ${e instanceof Error ? e.message : 'Unknown error'}`);
    } finally { setIsLoading(false); setPendingFiles([]); }
  }, [addResult]);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
      const newFiles = Array.from(e.target.files).filter(f => f.name.endsWith('.pdf') || f.name.endsWith('.pptx'));
      setPendingFiles(prev => { const names = new Set(prev.map(f => f.name)); return [...prev, ...newFiles.filter(f => !names.has(f.name))]; });
    }
    e.target.value = '';
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault(); setDragOver(false);
    const dropped = Array.from(e.dataTransfer.files).filter(f => f.name.endsWith('.pdf') || f.name.endsWith('.pptx'));
    if (dropped.length) setPendingFiles(prev => { const names = new Set(prev.map(f => f.name)); return [...prev, ...dropped.filter(f => !names.has(f.name))]; });
  };

  const handleSliderChange = (val: number) => {
    setSliderVal(val); setWordLimit(val === maxWordCount ? 0 : val);
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(async () => {
      const cached = results.map(r => fileCache.get(r.filename)).filter(Boolean) as File[];
      if (cached.length > 0) await uploadFiles(cached, false, val === maxWordCount ? 0 : val);
    }, 1000);
  };

  return (
    <div className="study-row-card">
      <input type="file" ref={fileInputRef} onChange={handleFileChange} accept=".pdf,.pptx" multiple style={{ display: 'none' }} />

      {/* ── EMPTY: big upload zone ── */}
      {!hasResults && !pendingFiles.length && !isLoading && (
        <div
          className={`upload-zone-hero ${dragOver ? 'drag-over' : ''}`}
          onClick={() => fileInputRef.current?.click()}
          onDragOver={e => { e.preventDefault(); setDragOver(true); }}
          onDragLeave={() => setDragOver(false)}
          onDrop={handleDrop}
        >
          <div className="upload-zone-glow" />
          <div className="upload-zone-inner">
            <div className="upload-zone-icon-wrap"><Upload size={32} /></div>
            <h3 className="upload-zone-title">Drop your study materials here</h3>
            <p className="upload-zone-sub">PDF & PPTX files · Up to 50 MB each · AI extracts key insights instantly</p>
            <button className="upload-zone-cta" onClick={e => { e.stopPropagation(); fileInputRef.current?.click(); }}>
              <Upload size={14} /> Browse Files
            </button>
          </div>
        </div>
      )}

      {/* ── HAS FILES: grid + controls ── */}
      {(hasResults || pendingFiles.length > 0) && (
        <div style={{ padding: '20px 24px 28px', display: 'flex', flexDirection: 'column', gap: '18px' }}>

          {/* Depth slider */}
          {hasResults && (
            <div className="word-slider-section">
              <span className="word-slider-label">Depth</span>
              <div className="word-slider-wrap">
                <span className="word-slider-edge">1</span>
                <input type="range" min={1} max={maxWordCount > 0 ? maxWordCount : 100}
                  value={sliderVal > 0 ? sliderVal : (maxWordCount > 0 ? maxWordCount : 100)}
                  onChange={e => handleSliderChange(Number(e.target.value))} className="word-slider" />
                <span className="word-slider-edge">{maxWordCount > 0 ? maxWordCount.toLocaleString() : '—'} words</span>
              </div>
              <span className="word-slider-current">
                {sliderVal > 0 && sliderVal < maxWordCount ? `${sliderVal.toLocaleString()} words` : 'Full text'}
              </span>
            </div>
          )}

          {/* Document card grid */}
          <div className="doc-card-grid">
            {results.map(r => {
              const isOpen = expandedPdf === r.filename;
              return (
                <div key={r.filename} className={`doc-card${isOpen ? ' doc-card--expanded' : ''}`}>
                  <div className="doc-card-top">
                    <div className="doc-card-file-icon"><FileText size={18} /></div>
                    <div className="doc-card-info">
                      <div className="doc-card-name">{r.filename}</div>
                      <div className="doc-card-words">{r.total_word_count > 0 ? `${r.total_word_count.toLocaleString()} words` : 'Analysed'}</div>
                    </div>
                    <button className="doc-card-delete" title="Remove"
                      onClick={() => { removeResult(r.filename); fileCache.delete(r.filename); if (isOpen) setExpandedPdf(null); }}>
                      <Trash2 size={13} />
                    </button>
                  </div>
                  <div className="doc-card-divider" />
                  <div className={isOpen ? "doc-card-full" : "doc-card-preview"}>
                    <MarkdownContent content={r.text_preview} />
                  </div>
                  <button className="doc-card-toggle" onClick={() => setExpandedPdf(isOpen ? null : r.filename)}>
                    {isOpen ? <><ChevronUp size={12} /> Collapse</> : <><ChevronDown size={12} /> Read Summary</>}
                  </button>
                </div>
              );
            })}

            {/* Pending cards */}
            {pendingFiles.map((f, i) => (
              <div key={i} className="doc-card" style={{ opacity: 0.65 }}>
                <div className="doc-card-top">
                  <div className="doc-card-file-icon" style={{ background: 'rgba(99,102,241,0.1)', borderColor: 'rgba(99,102,241,0.22)', color: '#818cf8' }}>
                    <FileText size={18} />
                  </div>
                  <div className="doc-card-info">
                    <div className="doc-card-name">{f.name}</div>
                    <div className="doc-card-words">{(f.size / 1024).toFixed(0)} KB · pending</div>
                  </div>
                  <button className="doc-card-delete" onClick={() => setPendingFiles(prev => prev.filter((_, j) => j !== i))}>
                    <Trash2 size={13} />
                  </button>
                </div>
              </div>
            ))}
          </div>

          {/* Add PDF — below the grid */}
          <div className="doc-card-add doc-card-add--bar"
            onClick={() => fileInputRef.current?.click()}
            onDragOver={e => { e.preventDefault(); setDragOver(true); }}
            onDragLeave={() => setDragOver(false)}
            onDrop={handleDrop}>
            <PlusCircle size={16} />
            <span>Add PDF</span>
          </div>

          {/* Analyse buttons */}
          {pendingFiles.length > 0 && !isLoading && (
            <div className="upload-action-bar">
              {pendingFiles.length === 1
                ? <button className="btn" onClick={() => uploadFiles(pendingFiles)}><Sparkles size={14} /> Analyse</button>
                : <>
                    <button className="btn" onClick={() => uploadFiles(pendingFiles, false)}><Sparkles size={14} /> Analyse Separately</button>
                    <button className="btn btn-purple" onClick={() => uploadFiles(pendingFiles, true)}><Layers size={14} /> Analyse Together</button>
                  </>}
              <button className="btn btn-secondary" onClick={() => setPendingFiles([])}><Trash2 size={14} /> Clear</button>
            </div>
          )}
        </div>
      )}

      {/* ── Loading ── */}
      {isLoading && (
        <div className="extraction-loading">
          <Loader2 size={28} className="animate-spin" style={{ color: 'var(--orange)' }} />
          <p style={{ color: 'var(--text-muted)', fontSize: '0.88rem' }}>
            Reading document{pendingFiles.length > 1 ? 's' : ''} and extracting insights…
          </p>
        </div>
      )}
    </div>
  );
}
