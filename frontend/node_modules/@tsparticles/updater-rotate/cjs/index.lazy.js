"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.loadRotateUpdater = loadRotateUpdater;
async function loadRotateUpdater(engine) {
    engine.checkVersion("4.6.0");
    await engine.pluginManager.register(e => {
        e.pluginManager.addParticleUpdater("rotate", async (container) => {
            const { RotateUpdater } = await import("./RotateUpdater.js");
            return new RotateUpdater(container);
        });
    });
}
