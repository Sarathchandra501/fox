"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.loadCircleShape = loadCircleShape;
async function loadCircleShape(engine) {
    engine.checkVersion("4.6.0");
    await engine.pluginManager.register(e => {
        e.pluginManager.addShape(["circle"], async () => {
            const { CircleDrawer } = await import("./CircleDrawer.js");
            return new CircleDrawer();
        });
    });
}
