"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.loadGenericPolygonShape = loadGenericPolygonShape;
exports.loadTriangleShape = loadTriangleShape;
exports.loadPolygonShape = loadPolygonShape;
const PolygonDrawer_js_1 = require("./PolygonDrawer.js");
const TriangleDrawer_js_1 = require("./TriangleDrawer.js");
async function loadGenericPolygonShape(engine) {
    engine.checkVersion("4.6.0");
    await engine.pluginManager.register(e => {
        e.pluginManager.addShape(["polygon"], () => Promise.resolve(new PolygonDrawer_js_1.PolygonDrawer()));
    });
}
async function loadTriangleShape(engine) {
    engine.checkVersion("4.6.0");
    await engine.pluginManager.register(e => {
        e.pluginManager.addShape(["triangle"], () => Promise.resolve(new TriangleDrawer_js_1.TriangleDrawer()));
    });
}
async function loadPolygonShape(engine) {
    engine.checkVersion("4.6.0");
    await Promise.all([
        loadGenericPolygonShape(engine),
        loadTriangleShape(engine),
    ]);
}
