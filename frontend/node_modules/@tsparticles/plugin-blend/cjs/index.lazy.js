"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.loadBlendPlugin = loadBlendPlugin;
async function loadBlendPlugin(engine) {
    engine.checkVersion("4.6.0");
    await engine.pluginManager.register(async (e) => {
        const { BlendPlugin } = await import("./BlendPlugin.js");
        e.pluginManager.addPlugin(new BlendPlugin());
    });
}
