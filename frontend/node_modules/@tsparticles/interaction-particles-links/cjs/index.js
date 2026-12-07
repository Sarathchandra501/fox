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
exports.loadParticlesLinksInteraction = loadParticlesLinksInteraction;
const plugin_interactivity_1 = require("@tsparticles/plugin-interactivity");
const Linker_js_1 = require("./Linker.js");
const LinksPlugin_js_1 = require("./LinksPlugin.js");
async function loadParticlesLinksInteraction(engine) {
    engine.checkVersion("4.6.0");
    await engine.pluginManager.register((e) => {
        const pluginManager = e.pluginManager;
        (0, plugin_interactivity_1.ensureInteractivityPluginLoaded)(e);
        pluginManager.addPlugin(new LinksPlugin_js_1.LinksPlugin(pluginManager));
        pluginManager.addInteractor?.("particlesLinks", container => {
            return Promise.resolve(new Linker_js_1.Linker(pluginManager, container));
        });
    });
}
__exportStar(require("./Options/Classes/Links.js"), exports);
__exportStar(require("./Options/Classes/LinksShadow.js"), exports);
__exportStar(require("./Options/Classes/LinksTriangle.js"), exports);
