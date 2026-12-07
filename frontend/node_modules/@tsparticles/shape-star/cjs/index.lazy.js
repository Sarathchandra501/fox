"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.loadStarShape = loadStarShape;
async function loadStarShape(engine) {
    engine.checkVersion("4.6.0");
    await engine.pluginManager.register(e => {
        e.pluginManager.addShape(["star"], async () => {
            const { StarDrawer } = await import("./StarDrawer.js");
            return new StarDrawer();
        });
    });
}
