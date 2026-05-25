const fs = require('fs');
const path = require('path');

const codePath = path.resolve(__dirname, '../frontend/static/js/ai-engine.js');
const code = fs.readFileSync(codePath, 'utf8');
const script = code + `\nmodule.exports = AIEngine;`;

// Temporary file for testing
const tmpPath = path.resolve(__dirname, './ai-engine-test.js');
fs.writeFileSync(tmpPath, script);
const AIEngine = require(tmpPath);

try {
    const plan = AIEngine.generateStudyPlan([{ name: 'OS', credits: 3, difficulty: 'hard' }], 42, false);
    console.log("Success:", plan);
} catch (e) {
    console.error("Error:", e);
} finally {
    try { fs.unlinkSync(tmpPath); } catch (e) {}
}
