"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.loadRgbColorPlugin = loadRgbColorPlugin;
const RgbColorManager_js_1 = require("./RgbColorManager.js");
async function loadRgbColorPlugin(engine) {
    engine.checkVersion("4.6.0");
    await engine.pluginManager.register(e => {
        e.pluginManager.addColorManager("rgb", new RgbColorManager_js_1.RgbColorManager());
    });
}
