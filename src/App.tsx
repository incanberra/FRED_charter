import { exportIssue } from './lib/publication';
import { QUICK_ACCESS_SERIES } from './config/quickAccess';
import { useEffect, useRef, useState } from 'react';
import { ChartCanvas } from './components/ChartCanvas';
import { DatasetExplorer } from './components/DatasetExplorer';
import { Inspector } from './components/Inspector';
import { TopBar } from './components/TopBar';
import type { Aspect, ExportSettings } from './types';
import { useChart } from './state/ChartContext';

const ASPECT_SETTINGS: Record<
  Exclude<Aspect, 'custom'>,
  Pick<ExportSettings, 'aspect' | 'sizePreset' | 'width' | 'height'>
> = {
  '16:9': { aspect: '16:9', sizePreset: 'slide', width: 2400, height: 1350 },
  '4:3': { aspect: '4:3', sizePreset: 'custom', width: 1600, height: 1200 },
  square: { aspect: 'square', sizePreset: 'square', width: 1200, height: 1200 },
};

export function App() {
  const svgRef = useRef<SVGSVGElement>(null);
  const { state, dispatch, addSeries } = useChart();
  const [exporting, setExporting] = useState(false);

  const [proof, setProof] = useState(false);
  const [pending, setPending] = useState('');
  const [error, setError] = useState('');
  const { width, height, scale, format = 'png' } = state.exportSettings;
  const issue = exportIssue(state);

  useEffect(() => {
    const exit = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setProof(false);
    };
    window.addEventListener('keydown', exit);
    return () => window.removeEventListener('keydown', exit);
  }, []);

  async function start(id: string, label: string) {
    setPending(id);
    setError('');
    try {
      await addSeries(id, label);
    } catch {
      setError(`Could not retrieve ${id}. Check the FRED connection and try again.`);
    } finally {
      setPending('');
    }
  }

  return (
    <div className={proof && state.series.length ? 'app-shell proof' : 'app-shell'}>
      <TopBar svgRef={svgRef} exporting={exporting} setExporting={setExporting} />
      <main className="workspace">
        <DatasetExplorer />
        <section className="canvas-column">
          <div className="preview-tools">
          <div className="aspect-switcher" role="group" aria-label="Chart aspect ratio">
            {(['16:9', '4:3', 'square'] as const).map((aspect) => (
              <button
                className={state.exportSettings.aspect === aspect ? 'is-active' : ''}
                aria-pressed={state.exportSettings.aspect === aspect}
                key={aspect}
                onClick={() =>
                  dispatch({ type: 'SET_EXPORT', patch: ASPECT_SETTINGS[aspect] })
                }
              >
                {aspect === 'square' ? 'Square' : aspect}
              </button>
            ))}
            <button
              className={state.exportSettings.aspect === 'custom' ? 'is-active' : ''}
              onClick={() => {
                setProof(false);
                dispatch({ type: 'SET_EXPORT', patch: { aspect: 'custom', sizePreset: 'custom' } });
                requestAnimationFrame(() => {
                  const panel = document.querySelector<HTMLDetailsElement>('#output-settings');
                  if (!panel) return;
                  panel.open = true;
                  panel.scrollIntoView({ block: 'nearest' });
                  panel.querySelector<HTMLInputElement>('input[type=number]')?.select();
                });
              }}
            >
              Custom
            </button>
          </div>
          {!!state.series.length && <button className="proof-toggle" aria-pressed={proof}
            onClick={() => setProof(!proof)}>{proof ? 'Exit preview' : 'Full preview'}</button>}
          </div>
          <div className="canvas-stage">
            {state.series.length ? <ChartCanvas ref={svgRef} /> : (
              <section className="starter">
                <p className="eyebrow">New chart</p>
                <h1>Choose an economic indicator</h1>
                <p>Start with a US series below or search the FRED catalogue.</p>
                {QUICK_ACCESS_SERIES.slice(2, 5).map(({ id, label }) => (
                  <button key={id} disabled={!!pending} onClick={() => void start(id, label)}>
                    <strong>{label}</strong><small>{pending === id ? 'Loading…' : id}</small>
                    <span aria-hidden="true">+</span>
                  </button>
                ))}
                {error && <p role="alert">{error}</p>}
              </section>
            )}
          </div>
          <div className="canvas-status" aria-live="polite">
            <span>{format === 'svg' ? 'SVG · Vector' :
                `${format.toUpperCase()} · ${width * scale} × ${height * scale} px`}</span>
            <span className={issue && state.series.length ? 'issue' : ''}>
              {issue || `${state.series.length} series · Ready to download`}
            </span>
          </div>
        </section>
        <Inspector />
      </main>
    </div>
  );
}
