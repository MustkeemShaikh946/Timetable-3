import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { timetableApi, divisionsApi, academicYearsApi } from '../api';
import { Loader2, Zap, AlertCircle, CheckCircle } from 'lucide-react';
import toast from 'react-hot-toast';

export default function TimetableGenerator() {
  const [divs, setDivs] = useState([]);
  const [years, setYears] = useState([]);
  const [divId, setDivId] = useState('');
  const [yearId, setYearId] = useState('');
  const [generating, setGenerating] = useState(false);
  const [progress, setProgress] = useState(0);
  const [result, setResult] = useState(null);
  const navigate = useNavigate();

  useEffect(() => { loadData(); }, []);
  async function loadData() {
    try {
      const [d, y] = await Promise.all([divisionsApi.getAll(), academicYearsApi.getAll()]);
      setDivs(d.data); setYears(y.data);
      if (d.data.length) setDivId(d.data[0].division_id);
      if (y.data.length) setYearId(y.data[0].year_id);
    } catch { toast.error('Failed to load data'); }
  }

  async function handleGenerate() {
    if (!divId || !yearId) { toast.error('Select division and year'); return; }
    setGenerating(true); setResult(null); setProgress(0);
    const interval = setInterval(() => setProgress(p => Math.min(p + Math.random() * 15, 90)), 300);
    try {
      const { data } = await timetableApi.generate({ division_id: parseInt(divId), year_id: parseInt(yearId) });
      setProgress(100);
      setResult(data);
      toast.success('Timetable generated!');
    } catch (err) {
      toast.error(err.response?.data?.error || 'Generation failed');
    } finally {
      clearInterval(interval);
      setGenerating(false);
    }
  }

  const inputCls = "w-full px-3 py-2 bg-dark border border-dark-border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary/50";

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Generate Timetable</h1>
        <p className="text-muted mt-1">Run the constraint-based scheduling algorithm</p>
      </div>

      <div className="bg-dark-card border border-dark-border rounded-2xl p-6 space-y-5">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div><label className="block text-sm font-medium text-muted mb-1">Division</label>
            <select value={divId} onChange={e => setDivId(e.target.value)} className={inputCls}>
              {divs.map(d => <option key={d.division_id} value={d.division_id}>{d.division_name}</option>)}
            </select></div>
          <div><label className="block text-sm font-medium text-muted mb-1">Academic Year</label>
            <select value={yearId} onChange={e => setYearId(e.target.value)} className={inputCls}>
              {years.map(y => <option key={y.year_id} value={y.year_id}>{y.label} (Sem {y.semester})</option>)}
            </select></div>
        </div>

        <button onClick={handleGenerate} disabled={generating}
          className="flex items-center gap-2 px-6 py-3 bg-gradient-to-r from-primary to-secondary text-white rounded-xl font-medium shadow-lg shadow-primary/25 hover:shadow-primary/40 transition-all disabled:opacity-50">
          {generating ? <Loader2 size={18} className="animate-spin" /> : <Zap size={18} />}
          {generating ? 'Generating...' : 'Generate Timetable'}
        </button>

        {generating && (
          <div className="space-y-2">
            <div className="flex justify-between text-sm text-muted"><span>Processing...</span><span>{Math.round(progress)}%</span></div>
            <div className="w-full bg-dark rounded-full h-2 overflow-hidden">
              <div className="h-full bg-gradient-to-r from-primary to-secondary rounded-full transition-all duration-300" style={{ width: progress + '%' }} />
            </div>
          </div>
        )}
      </div>

      {result && (
        <div className="bg-dark-card border border-dark-border rounded-2xl p-6 space-y-4">
          <h2 className="text-lg font-semibold">Generation Complete</h2>
          <div className="grid grid-cols-3 gap-4">
            <div className="bg-dark rounded-xl p-4 text-center">
              <p className="text-2xl font-bold text-success">{result.summary?.total_violations === 0 ? '✓' : result.summary?.total_errors}</p>
              <p className="text-sm text-muted">Errors</p>
            </div>
            <div className="bg-dark rounded-xl p-4 text-center">
              <p className="text-2xl font-bold text-warning">{result.summary?.total_warnings || 0}</p>
              <p className="text-sm text-muted">Warnings</p>
            </div>
            <div className="bg-dark rounded-xl p-4 text-center">
              <p className="text-2xl font-bold text-primary-light">#{result.timetable_id}</p>
              <p className="text-sm text-muted">Timetable ID</p>
            </div>
          </div>

          {result.violations?.length > 0 && (
            <div className="space-y-2">
              <h3 className="font-medium text-sm text-muted">Violations</h3>
              {result.violations.map((v, i) => (
                <div key={i} className={'flex items-start gap-2 p-3 rounded-lg text-sm ' + (v.severity === 'ERROR' ? 'bg-danger/10 text-danger' : 'bg-warning/10 text-warning')}>
                  {v.severity === 'ERROR' ? <AlertCircle size={16} className="mt-0.5 shrink-0" /> : <CheckCircle size={16} className="mt-0.5 shrink-0" />}
                  <span>{v.description}</span>
                </div>
              ))}
            </div>
          )}

          <div className="flex gap-3">
            <button onClick={() => navigate('/timetable/' + result.timetable_id)}
              className="px-4 py-2 bg-primary hover:bg-primary-dark text-white rounded-lg text-sm font-medium transition-colors">View Timetable</button>
            <button onClick={async () => { await timetableApi.publish(result.timetable_id); toast.success('Published!'); }}
              className="px-4 py-2 bg-success/15 text-success hover:bg-success/25 rounded-lg text-sm font-medium transition-colors">Publish</button>
            <button onClick={handleGenerate}
              className="px-4 py-2 bg-dark-hover text-muted hover:text-white rounded-lg text-sm font-medium transition-colors">Regenerate</button>
          </div>
        </div>
      )}
    </div>
  );
}
