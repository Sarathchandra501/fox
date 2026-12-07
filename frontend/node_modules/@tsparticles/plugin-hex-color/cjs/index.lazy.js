"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.loadHexColorPlugin = loadHexColorPlugin;
async function loadHexColorPlugin(engine) {
    engine.checkVersion("4.6.0");
    await engine.pluginManager.register(async (e) => {
        const { HexColorManager } = await import("./HexColorManager.js");
        e.pluginManager.addColorManager("hex", new HexColorManager());
    });
}
