"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.loadParticlesCollisionsInteraction = loadParticlesCollisionsInteraction;
const engine_1 = require("@tsparticles/engine");
const plugin_interactivity_1 = require("@tsparticles/plugin-interactivity");
const Collider_js_1 = require("./Collider.js");
const ErrorMessages_js_1 = require("./ErrorMessages.js");
const OverlapPlugin_js_1 = require("./OverlapPlugin.js");
async function loadParticlesCollisionsInteraction(engine) {
    engine.checkVersion("4.6.0");
    if (typeof process !== "undefined" && process.env.NODE_ENV !== "production") {
        (0, engine_1.addErrorMessages)(ErrorMessages_js_1.ErrorMessages);
    }
    await engine.pluginManager.register((e) => {
        (0, plugin_interactivity_1.ensureInteractivityPluginLoaded)(e);
        e.pluginManager.addPlugin(new OverlapPlugin_js_1.OverlapPlugin());
        e.pluginManager.addInteractor?.("particlesCollisions", container => {
            return Promise.resolve(new Collider_js_1.Collider(container));
        });
    });
}
