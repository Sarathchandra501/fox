"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.loadSizeUpdater = loadSizeUpdater;
async function loadSizeUpdater(engine) {
    engine.checkVersion("4.6.0");
    await engine.pluginManager.register(e => {
        e.pluginManager.addParticleUpdater("size", async (container) => {
            const { SizeUpdater } = await import("./SizeUpdater.js");
            return new SizeUpdater(container);
        });
    });
}
