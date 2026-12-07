"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.initEngine = initEngine;
const Engine_js_1 = require("./Core/Engine.js");
function initEngine() {
    const existing = globalThis.tsParticles;
    if (existing?.pluginManager) {
        return existing;
    }
    return new Engine_js_1.Engine();
}
