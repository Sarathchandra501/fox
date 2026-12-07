"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.loadStarShape = loadStarShape;
const StarDrawer_js_1 = require("./StarDrawer.js");
async function loadStarShape(engine) {
    engine.checkVersion("4.6.0");
    await engine.pluginManager.register(e => {
        e.pluginManager.addShape(["star"], () => Promise.resolve(new StarDrawer_js_1.StarDrawer()));
    });
}
