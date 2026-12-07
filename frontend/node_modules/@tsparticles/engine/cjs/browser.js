"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __exportStar = (this && this.__exportStar) || function(m, exports) {
    for (var p in m) if (p !== "default" && !Object.prototype.hasOwnProperty.call(exports, p)) __createBinding(exports, m, p);
};
Object.defineProperty(exports, "__esModule", { value: true });
const LogUtils_js_1 = require("./Utils/LogUtils.js");
const MathUtils_js_1 = require("./Utils/MathUtils.js");
const index_js_1 = require("./index.js");
const globalObject = globalThis;
globalObject.__tsParticlesInternals = globalObject.__tsParticlesInternals ?? {};
globalObject.tsParticles = index_js_1.tsParticles;
globalObject.getParticlesLogger = LogUtils_js_1.getLogger;
globalObject.setParticlesLogger = LogUtils_js_1.setLogger;
globalObject.getParticlesRandom = MathUtils_js_1.getRandom;
globalObject.getParticlesRandomFn = MathUtils_js_1.getRandomFn;
globalObject.setParticlesRandom = MathUtils_js_1.setRandom;
__exportStar(require("./index.js"), exports);
