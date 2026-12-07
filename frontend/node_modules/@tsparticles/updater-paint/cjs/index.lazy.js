"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.loadPaintUpdater = loadPaintUpdater;
async function loadPaintUpdater(engine) {
    engine.checkVersion("4.6.0");
    await engine.pluginManager.register(e => {
        e.pluginManager.addParticleUpdater("paint", async (container) => {
            const { PaintUpdater } = await import("./PaintUpdater.js");
            return new PaintUpdater(e.pluginManager, container);
        });
    });
}
