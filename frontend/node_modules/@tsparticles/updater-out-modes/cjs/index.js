"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.loadOutModesUpdater = loadOutModesUpdater;
const OutOfCanvasUpdater_js_1 = require("./OutOfCanvasUpdater.js");
async function loadOutModesUpdater(engine) {
    engine.checkVersion("4.6.0");
    await engine.pluginManager.register(e => {
        e.pluginManager.addParticleUpdater("outModes", container => {
            return Promise.resolve(new OutOfCanvasUpdater_js_1.OutOfCanvasUpdater(container));
        });
    });
}
