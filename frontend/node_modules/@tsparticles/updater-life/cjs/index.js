"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.loadLifeUpdater = loadLifeUpdater;
const LifeUpdater_js_1 = require("./LifeUpdater.js");
async function loadLifeUpdater(engine) {
    engine.checkVersion("4.6.0");
    await engine.pluginManager.register(e => {
        e.pluginManager.addParticleUpdater("life", container => {
            return Promise.resolve(new LifeUpdater_js_1.LifeUpdater(container));
        });
    });
}
