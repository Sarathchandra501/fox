"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.loadPaintUpdater = loadPaintUpdater;
const PaintUpdater_js_1 = require("./PaintUpdater.js");
async function loadPaintUpdater(engine) {
    engine.checkVersion("4.6.0");
    await engine.pluginManager.register(e => {
        e.pluginManager.addParticleUpdater("paint", container => {
            return Promise.resolve(new PaintUpdater_js_1.PaintUpdater(e.pluginManager, container));
        });
    });
}
