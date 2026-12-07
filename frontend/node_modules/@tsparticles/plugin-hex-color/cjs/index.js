"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.loadHexColorPlugin = loadHexColorPlugin;
const HexColorManager_js_1 = require("./HexColorManager.js");
async function loadHexColorPlugin(engine) {
    engine.checkVersion("4.6.0");
    await engine.pluginManager.register(e => {
        e.pluginManager.addColorManager("hex", new HexColorManager_js_1.HexColorManager());
    });
}
