"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.loadOpacityUpdater = loadOpacityUpdater;
async function loadOpacityUpdater(engine) {
    engine.checkVersion("4.6.0");
    await engine.pluginManager.register(e => {
        e.pluginManager.addParticleUpdater("opacity", async (container) => {
            const { OpacityUpdater } = await import("./OpacityUpdater.js");
            return new OpacityUpdater(container);
        });
    });
}
