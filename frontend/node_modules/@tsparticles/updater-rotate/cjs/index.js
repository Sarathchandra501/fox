"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.loadRotateUpdater = loadRotateUpdater;
const RotateUpdater_js_1 = require("./RotateUpdater.js");
async function loadRotateUpdater(engine) {
    engine.checkVersion("4.6.0");
    await engine.pluginManager.register(e => {
        e.pluginManager.addParticleUpdater("rotate", container => {
            return Promise.resolve(new RotateUpdater_js_1.RotateUpdater(container));
        });
    });
}
