"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.loadCircleShape = loadCircleShape;
const CircleDrawer_js_1 = require("./CircleDrawer.js");
async function loadCircleShape(engine) {
    engine.checkVersion("4.6.0");
    await engine.pluginManager.register(e => {
        e.pluginManager.addShape(["circle"], () => {
            return Promise.resolve(new CircleDrawer_js_1.CircleDrawer());
        });
    });
}
