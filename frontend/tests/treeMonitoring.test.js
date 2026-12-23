import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = (relativePath) => readFileSync(new URL(relativePath, import.meta.url), 'utf8');

const section = read('../src/features/monitoring/TreeMonitoringSection.jsx');
const chart = read('../src/features/monitoring/HistoricalChart.jsx');

assert.match(section, /Promise\.allSettled\(/, 'Latest and history requests must settle independently');
assert.doesNotMatch(section, /historyRes\?\.history/, 'History payload is returned at the top level, not nested under history');
assert.match(section, /setHistoryData\(historyResult\.value \|\| null\)/, 'History data must come from the API payload');
assert.match(section, /setHistoryError\(/, 'A history failure must be tracked separately from a latest failure');
assert.match(section, /historyError=\{historyError\}/, 'The chart must receive the history error');
assert.match(section, /customRangeIncomplete/, 'A custom range without both dates must not issue an invalid history request');

assert.match(chart, /historyError = null/, 'The chart must accept a history error');
assert.match(chart, /Historical telemetry unavailable/, 'The chart must explain a history failure without hiding the latest reading');
assert.match(chart, /onRetry/, 'A failed history must offer a retry action');

const adopterPage = read('../src/routes/pages/AdopterMonitoringPage.jsx');
assert.match(adopterPage, /Promise\.allSettled\(/, 'The adopter monitoring page must not fail when only history fails');
assert.match(adopterPage, /setHistoryError\(historyResult\.reason\)/, 'History failures must be surfaced separately');
assert.match(adopterPage, /Historical telemetry unavailable/, 'The adopter page must explain a history-only failure');
assert.match(adopterPage, /field="temperature"/, 'Latest measurements must include DHT11 temperature');
assert.match(adopterPage, /field="humidity"/, 'Latest measurements must include DHT11 humidity');
assert.match(adopterPage, /dataKey="temperature"/, 'The temperature trend must be charted');
assert.match(adopterPage, /dataKey="humidity"/, 'The humidity trend must be charted');
assert.match(adopterPage, /'Temperature', 'Humidity'/, 'The history table must include temperature and humidity columns');
assert.match(adopterPage, /reading\.temperature\?\.value \?\? '—'/, 'Missing temperature values must not be fabricated');

const apiClient = read('../src/services/api/apiClient.js');
assert.match(apiClient, /authStateReady\(\)/, 'API calls must wait for a restored Firebase session before sending a token');

console.log('Tree monitoring regression tests passed.');
