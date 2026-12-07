"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.loadRgbColorPlugin = loadRgbColorPlugin;
async function loadRgbColorPlugin(engine) {
    engine.checkVersion("4.6.0");
    await engine.pluginManager.register(async (e) => {
        const { RgbColorManager } = await import("./RgbColorManager.js");
        e.pluginManager.addColorManager("rgb", new RgbColorManager());
    });
}
