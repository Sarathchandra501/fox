"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.loadSizeUpdater = loadSizeUpdater;
const SizeUpdater_js_1 = require("./SizeUpdater.js");
async function loadSizeUpdater(engine) {
    engine.checkVersion("4.6.0");
    await engine.pluginManager.register(e => {
        e.pluginManager.addParticleUpdater("size", container => {
            return Promise.resolve(new SizeUpdater_js_1.SizeUpdater(container));
        });
    });
}
