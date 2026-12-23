import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = (relativePath) => readFileSync(new URL(relativePath, import.meta.url), 'utf8');

const projects = read('../src/routes/pages/ProjectsPage.jsx');
assert.doesNotMatch(projects, /\bmockProjects\b/, 'ProjectsPage must not reference undefined mock projects.');
assert.doesNotMatch(projects, /\bmockTrees\b/, 'ProjectsPage must not reference undefined mock trees.');
assert.doesNotMatch(projects, /project\.country/, 'ProjectsPage must not render an undefined country field.');
assert.match(projects, /project\.location/);
assert.match(projects, /to=\{`\/projects\/\$\{project\.id\}`\}/);

const leaderboard = read('../src/routes/pages/LeaderboardPage.jsx');
assert.match(leaderboard, /const leaderboardData = buildLeaderboardData\(\[\]\);/, 'Leaderboard data must be defined before render.');
assert.doesNotMatch(leaderboard, /\bauthService\b/, 'LeaderboardPage must not import unused auth code.');

const adopt = read('../src/routes/pages/AdoptPage.jsx');
const inventoryBlock = adopt.match(/Promise\.all\(\[([\s\S]*?)\]\)/)?.[1] || '';
assert.doesNotMatch(inventoryBlock, /getAdoptions/, 'Anonymous visitors must not trigger the authenticated adoptions request.');
assert.match(adopt, /authService\.subscribe/);
assert.match(adopt, /Sign in to adopt/);
assert.doesNotMatch(adopt, /label="Your name"/, 'The unused name field must not collect data the API ignores.');

const government = read('../src/routes/pages/GovernmentOperationsPage.jsx');
assert.match(government, /formatSensor\(reading, 'oxygen'\)/);
assert.match(government, /formatSensor\(reading, 'airQuality'\)/);
assert.doesNotMatch(government, /reading\.oxygen \?\?/, 'Historical telemetry objects must not be rendered directly.');

console.log('Frontend audit regression tests passed.');
