"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.loadMovePlugin = loadMovePlugin;
exports.ensureBaseMoverLoaded = ensureBaseMoverLoaded;
const lazy_1 = require("@tsparticles/engine/lazy");
const ErrorCodes_js_1 = require("./ErrorCodes.js");
const ErrorMessages_js_1 = require("./ErrorMessages.js");
async function loadMovePlugin(engine) {
    engine.checkVersion("4.6.0");
    if (typeof process !== "undefined" && process.env.NODE_ENV !== "production") {
        (0, lazy_1.addErrorMessages)(ErrorMessages_js_1.ErrorMessages);
    }
    await engine.pluginManager.register(async (e) => {
        const moveEngine = e, movePluginManager = moveEngine.pluginManager;
        movePluginManager.initializers.pathGenerators ??= new Map();
        movePluginManager.addPathGenerator = (name, generator) => {
            if (movePluginManager.initialized) {
                return;
            }
            movePluginManager.initializers.pathGenerators ??= new Map();
            movePluginManager.initializers.pathGenerators.set(name, generator);
        };
        const { MovePlugin } = await import("./MovePlugin.js");
        e.pluginManager.addPlugin(new MovePlugin(e.pluginManager));
    });
}
function ensureBaseMoverLoaded(e) {
    if (!e.pluginManager.addPathGenerator) {
        throw new Error((0, lazy_1.getErrorMessage)(ErrorCodes_js_1.ErrorCodes.baseMoverNotLoaded));
    }
}
