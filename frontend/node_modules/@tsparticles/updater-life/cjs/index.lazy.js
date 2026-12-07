"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.loadLifeUpdater = loadLifeUpdater;
async function loadLifeUpdater(engine) {
    engine.checkVersion("4.6.0");
    await engine.pluginManager.register(e => {
        e.pluginManager.addParticleUpdater("life", async (container) => {
            const { LifeUpdater } = await import("./LifeUpdater.js");
            return new LifeUpdater(container);
        });
    });
}
