"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.loadHslColorPlugin = loadHslColorPlugin;
async function loadHslColorPlugin(engine) {
    engine.checkVersion("4.6.0");
    await engine.pluginManager.register(async (e) => {
        const { HslColorManager } = await import("./HslColorManager.js");
        e.pluginManager.addColorManager("hsl", new HslColorManager());
    });
}
