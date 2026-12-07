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
exports.loadExternalRepulseInteraction = loadExternalRepulseInteraction;
const plugin_interactivity_1 = require("@tsparticles/plugin-interactivity");
const Repulser_js_1 = require("./Repulser.js");
async function loadExternalRepulseInteraction(engine) {
    engine.checkVersion("4.6.0");
    await engine.pluginManager.register((e) => {
        (0, plugin_interactivity_1.ensureInteractivityPluginLoaded)(e);
        const pluginManager = e.pluginManager;
        pluginManager.addInteractor?.("externalRepulse", container => {
            return Promise.resolve(new Repulser_js_1.Repulser(pluginManager, container));
        });
    });
}
__exportStar(require("./Options/Classes/RepulseBase.js"), exports);
__exportStar(require("./Options/Classes/RepulseDiv.js"), exports);
__exportStar(require("./Options/Classes/Repulse.js"), exports);
