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
async function loadParticlesLinksInteraction(engine) {
    engine.checkVersion("4.6.0");
    await engine.pluginManager.register(async (e) => {
        const pluginManager = e.pluginManager, [{ ensureInteractivityPluginLoaded }, { LinksPlugin },] = await Promise.all([
            import("@tsparticles/plugin-interactivity/lazy"),
            import("./LinksPlugin.js"),
        ]);
        ensureInteractivityPluginLoaded(e);
        pluginManager.addPlugin(new LinksPlugin(pluginManager));
        pluginManager.addInteractor?.("particlesLinks", async (container) => {
            const { Linker } = await import("./Linker.js");
            return new Linker(pluginManager, container);
        });
    });
}
__exportStar(require("./Options/Classes/Links.js"), exports);
__exportStar(require("./Options/Classes/LinksShadow.js"), exports);
__exportStar(require("./Options/Classes/LinksTriangle.js"), exports);
