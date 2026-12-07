"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.loadSquareShape = loadSquareShape;
async function loadSquareShape(engine) {
    engine.checkVersion("4.6.0");
    await engine.pluginManager.register(async (e) => {
        const { SquareDrawer } = await import("./SquareDrawer.js");
        e.pluginManager.addShape(["edge", "square"], () => Promise.resolve(new SquareDrawer()));
    });
}
