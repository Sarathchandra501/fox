"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.loadOpacityUpdater = loadOpacityUpdater;
const OpacityUpdater_js_1 = require("./OpacityUpdater.js");
async function loadOpacityUpdater(engine) {
    engine.checkVersion("4.6.0");
    await engine.pluginManager.register(e => {
        e.pluginManager.addParticleUpdater("opacity", container => {
            return Promise.resolve(new OpacityUpdater_js_1.OpacityUpdater(container));
        });
    });
}
