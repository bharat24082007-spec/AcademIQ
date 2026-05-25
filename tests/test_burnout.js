const fs = require('fs');
const path = require('path');

const codePath = path.resolve(__dirname, '../frontend/static/js/ai-engine.js');
const code = fs.readFileSync(codePath, 'utf8');
const script = code + `\nmodule.exports = AIEngine;`;

// Temporary file for testing
const tmpPath = path.resolve(__dirname, './ai-engine-test-burnout.js');
fs.writeFileSync(tmpPath, script);
const AIEngine = require(tmpPath);

const testCases = [
    {
        name: "Insufficient Data (2 sessions)",
        log: [{ date: '2026-03-01', hours: 4 }, { date: '2026-03-02', hours: 4 }],
        expectedRisk: "insufficient_data"
    },
    {
        name: "Healthy Pattern (3 sessions)",
        log: [{ date: '2026-03-01', hours: 4 }, { date: '2026-03-02', hours: 4 }, { date: '2026-03-03', hours: 4 }],
        expectedRisk: "low"
    },
    {
        name: "High Risk Burnout (Significant drop)",
        log: [
            { date: '2026-03-01', hours: 6 },
            { date: '2026-03-02', hours: 6 },
            { date: '2026-03-03', hours: 6 },
            { date: '2026-03-04', hours: 1 }
        ],
        expectedRisk: "high"
    },
    {
        name: "Medium Risk Burnout (Gradual drop)",
        log: [
            { date: '2026-03-01', hours: 8 },
            { date: '2026-03-02', hours: 8 },
            { date: '2026-03-03', hours: 8 },
            { date: '2026-03-04', hours: 5 }
        ],
        expectedRisk: "medium"
    },
    {
        name: "Over-study Risk",
        log: [
            { date: '2026-03-01', hours: 12 },
            { date: '2026-03-02', hours: 12 },
            { date: '2026-03-03', hours: 12 }
        ],
        expectedRisk: "over_study"
    }
];

console.log("--- Burnout Detector Test Results ---");
let passCount = 0;
testCases.forEach(tc => {
    const result = AIEngine.detectBurnout(tc.log);
    const passed = result.risk === tc.expectedRisk;
    console.log(`[${passed ? 'PASS' : 'FAIL'}] ${tc.name}`);
    if (!passed) {
        console.log(`  Expected: ${tc.expectedRisk}, Got: ${result.risk}`);
        console.log(`  Message: ${result.message}`);
        console.log(`  Data: baseline=${result.baseline_avg}, recent=${result.recent_avg}`);
    } else {
        passCount++;
    }
});

console.log(`\nTests Passed: ${passCount}/${testCases.length}`);

// Cleanup temporary file
try { fs.unlinkSync(tmpPath); } catch (e) {}

if (passCount !== testCases.length) {
    process.exit(1);
}
