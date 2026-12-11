import assert from 'node:assert/strict';
import test from 'node:test';
import { exportIssue } from '../src/lib/publication.ts';

const series = { id: 'TEST', observations: [{value: 0}, {value: 42}] };
const state = {
  series: [series], config: { chartType: 'line' },
  exportSettings: { width: 2400, height: 1350, scale: 3 },
};

test('old presets and valid zero values can be exported', () => {
  assert.equal(exportIssue(state), '');
  assert.equal(exportIssue({...state, series: [{...series, observations: [{value: 0}]}]}), '');
});

test('prevent incomplete charts, including failed refresh with old data', () => {
  for (const patch of [{loading:true}, {error:'failed'}, {observations:[{value:null}]}]) {
    assert.ok(exportIssue({...state, series:[series, {...series, ...patch}]}));
  }
  assert.ok(exportIssue({...state, series:[]}));
  assert.ok(exportIssue({...state, config:{chartType:'dual-axis'}}));
  assert.ok(exportIssue({...state, config:{chartType:'indexed'},
    series:[{...series, observations:[{value:0}]}]}));
});

test('reject invalid dimensions and excessive raster memory, allow scalable output', () => {
  const output = {width:6000, height:6000, scale:3};
  assert.ok(exportIssue({...state, exportSettings:output}));
  assert.equal(exportIssue({...state, exportSettings:{...output, format:'svg'}}), '');
  assert.ok(exportIssue({...state, exportSettings:{...output, width:0, format:'svg'}}));
});
