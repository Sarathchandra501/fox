"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.loadOutModesUpdater = loadOutModesUpdater;
async function loadOutModesUpdater(engine) {
    engine.checkVersion("4.6.0");
    await engine.pluginManager.register(e => {
        e.pluginManager.addParticleUpdater("outModes", async (container) => {
            const { OutOfCanvasUpdater } = await import("./OutOfCanvasUpdater.js");
            return new OutOfCanvasUpdater(container);
        });
    });
}
