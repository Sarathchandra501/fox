"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.loadGenericPolygonShape = loadGenericPolygonShape;
exports.loadTriangleShape = loadTriangleShape;
exports.loadPolygonShape = loadPolygonShape;
async function loadGenericPolygonShape(engine) {
    engine.checkVersion("4.6.0");
    await engine.pluginManager.register(async (e) => {
        const { PolygonDrawer } = await import("./PolygonDrawer.js");
        e.pluginManager.addShape(["polygon"], () => Promise.resolve(new PolygonDrawer()));
    });
}
async function loadTriangleShape(engine) {
    engine.checkVersion("4.6.0");
    await engine.pluginManager.register(async (e) => {
        const { TriangleDrawer } = await import("./TriangleDrawer.js");
        e.pluginManager.addShape(["triangle"], () => Promise.resolve(new TriangleDrawer()));
    });
}
async function loadPolygonShape(engine) {
    engine.checkVersion("4.6.0");
    await Promise.all([
        loadGenericPolygonShape(engine),
        loadTriangleShape(engine),
    ]);
}
