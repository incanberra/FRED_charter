import type { ChartState } from '../types';

export function exportIssue({ series, config, exportSettings }: ChartState): string {
  if (!series.length) return 'Choose a series to start';
  if (series.some(s => s.loading)) return 'Loading observations…';
  if (config.chartType === 'dual-axis' && series.length !== 2)
    return 'Dual axis requires exactly two series';
  for (const item of series) {
    if (item.error) return `Could not load ${item.id}`;
    if (!item.observations.some(p => Number.isFinite(p.value)))
      return `No values for ${item.id} in this period`;
    if (config.chartType === 'indexed' && !item.observations.some(p => p.value))
      return `No non-zero base for ${item.id}`;
  }
  const { width, height, scale, format } = exportSettings;
  if (![width, height].every(Number.isInteger) || width < 600 || height < 400 ||
      width > 6000 || height > 6000) return 'Use 600–6000 px wide and 400–6000 px high';
  if (format !== 'svg' && width * height * scale ** 2 > 40000000)
    return 'Reduce pixel density or choose SVG';
  return '';
}
