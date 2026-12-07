"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.loadHslColorPlugin = loadHslColorPlugin;
const HslColorManager_js_1 = require("./HslColorManager.js");
async function loadHslColorPlugin(engine) {
    engine.checkVersion("4.6.0");
    await engine.pluginManager.register(e => {
        e.pluginManager.addColorManager("hsl", new HslColorManager_js_1.HslColorManager());
    });
}
