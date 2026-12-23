import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = (relativePath) => readFileSync(new URL(relativePath, import.meta.url), 'utf8');

const summary = read('../src/features/monitoring/MonitoringSummary.jsx');
assert.match(summary, /const hasOxygen = oxygen\?\.value !== undefined;/, 'Oxygen presence must be detected, not assumed.');
assert.match(summary, /\{hasOxygen && \(/, 'The oxygen card must only render when a reading exists.');
assert.match(summary, /const isAqiReading = \/aqi\/i\.test/, 'Air quality must be interpreted as AQI only when the payload says so.');
assert.match(summary, /isAqiReading \? 'Air Quality Index' : 'Air Quality'/, 'Raw MQ135 ADC readings must not be labelled as an AQI.');
assert.match(summary, /'Measurement type:'/, 'Non-AQI readings must expose their actual metric label.');
assert.doesNotMatch(summary, /unit="AQI"|unit: 'AQI'/, 'Air quality unit must come from the payload, not a hardcoded AQI label.');

const chart = read('../src/features/monitoring/HistoricalChart.jsx');
assert.match(chart, /const hasOxygen = chartPoints\.some\(\(point\) => point\.oxygen != null\);/, 'Chart must derive oxygen availability from data.');
assert.match(chart, /\{hasOxygen && \(/, 'Oxygen chart controls must be hidden when no oxygen data exists.');
assert.match(chart, /const airQualityLabel = airQualityMetric/, 'Air quality series label must use the reported metric.');
assert.match(chart, /const activeMetric = !hasOxygen && selectedMetric !== 'airQuality'/, 'Metric selection must fall back to air quality without oxygen.');
assert.doesNotMatch(chart, /unit="AQI"|'AQI'/, 'Chart must not hardcode an AQI unit.');

const page = read('../src/routes/pages/AdopterMonitoringPage.jsx');
assert.match(page, /const hasOxygen = liveLatest\?\.latestReading\?\.oxygen\?\.value !== undefined;/, 'Live oxygen card must be conditional.');
assert.match(page, /const hasOxygenHistory = readings\.some/, 'Oxygen history trend must be conditional.');

const dashboard = read('../src/routes/pages/AdopterDashboardPage.jsx');
assert.match(dashboard, /latest\.latestReading\.oxygen\?\.value !== undefined \?/, 'Dashboard must not print an undefined oxygen value.');

console.log('Optional oxygen telemetry UI tests passed.');
