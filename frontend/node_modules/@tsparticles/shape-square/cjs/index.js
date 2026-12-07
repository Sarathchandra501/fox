"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.loadSquareShape = loadSquareShape;
const SquareDrawer_js_1 = require("./SquareDrawer.js");
async function loadSquareShape(engine) {
    engine.checkVersion("4.6.0");
    await engine.pluginManager.register(e => {
        e.pluginManager.addShape(["edge", "square"], () => Promise.resolve(new SquareDrawer_js_1.SquareDrawer()));
    });
}
