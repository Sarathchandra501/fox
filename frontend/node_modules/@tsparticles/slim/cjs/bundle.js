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
exports.loadSlim = void 0;
const index_js_1 = require("./index.js");
const engine_1 = require("@tsparticles/engine");
const globalObject = globalThis;
globalObject.loadSlim = index_js_1.loadSlim;
globalObject.tsParticles = engine_1.tsParticles;
var index_js_2 = require("./index.js");
Object.defineProperty(exports, "loadSlim", { enumerable: true, get: function () { return index_js_2.loadSlim; } });
__exportStar(require("@tsparticles/engine"), exports);
