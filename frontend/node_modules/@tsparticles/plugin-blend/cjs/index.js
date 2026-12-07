"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.loadBlendPlugin = loadBlendPlugin;
const BlendPlugin_js_1 = require("./BlendPlugin.js");
async function loadBlendPlugin(engine) {
    engine.checkVersion("4.6.0");
    await engine.pluginManager.register(e => {
        e.pluginManager.addPlugin(new BlendPlugin_js_1.BlendPlugin());
    });
}
