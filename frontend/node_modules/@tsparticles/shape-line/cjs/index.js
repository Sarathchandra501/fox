"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.loadLineShape = loadLineShape;
const LineDrawer_js_1 = require("./LineDrawer.js");
async function loadLineShape(engine) {
    engine.checkVersion("4.6.0");
    await engine.pluginManager.register(e => {
        e.pluginManager.addShape(["line"], () => Promise.resolve(new LineDrawer_js_1.LineDrawer()));
    });
}
