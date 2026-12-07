"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.loadMovePlugin = loadMovePlugin;
exports.ensureBaseMoverLoaded = ensureBaseMoverLoaded;
const engine_1 = require("@tsparticles/engine");
const ErrorCodes_js_1 = require("./ErrorCodes.js");
const ErrorMessages_js_1 = require("./ErrorMessages.js");
const MovePlugin_js_1 = require("./MovePlugin.js");
async function loadMovePlugin(engine) {
    engine.checkVersion("4.6.0");
    if (typeof process !== "undefined" && process.env.NODE_ENV !== "production") {
        (0, engine_1.addErrorMessages)(ErrorMessages_js_1.ErrorMessages);
    }
    await engine.pluginManager.register(e => {
        const moveEngine = e, movePluginManager = moveEngine.pluginManager;
        movePluginManager.initializers.pathGenerators ??= new Map();
        movePluginManager.addPathGenerator = (name, generator) => {
            if (movePluginManager.initialized) {
                return;
            }
            movePluginManager.initializers.pathGenerators ??= new Map();
            movePluginManager.initializers.pathGenerators.set(name, generator);
        };
        e.pluginManager.addPlugin(new MovePlugin_js_1.MovePlugin(e.pluginManager));
    });
}
function ensureBaseMoverLoaded(e) {
    if (!e.pluginManager.addPathGenerator) {
        throw new Error((0, engine_1.getErrorMessage)(ErrorCodes_js_1.ErrorCodes.baseMoverNotLoaded));
    }
}
