"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.loadParticlesCollisionsInteraction = loadParticlesCollisionsInteraction;
const lazy_1 = require("@tsparticles/engine/lazy");
const ErrorMessages_js_1 = require("./ErrorMessages.js");
async function loadParticlesCollisionsInteraction(engine) {
    engine.checkVersion("4.6.0");
    if (typeof process !== "undefined" && process.env.NODE_ENV !== "production") {
        (0, lazy_1.addErrorMessages)(ErrorMessages_js_1.ErrorMessages);
    }
    await engine.pluginManager.register(async (e) => {
        const [{ ensureInteractivityPluginLoaded }, { OverlapPlugin },] = await Promise.all([
            import("@tsparticles/plugin-interactivity/lazy"),
            import("./OverlapPlugin.js"),
        ]);
        ensureInteractivityPluginLoaded(e);
        e.pluginManager.addPlugin(new OverlapPlugin());
        e.pluginManager.addInteractor?.("particlesCollisions", async (container) => {
            const { Collider } = await import("./Collider.js");
            return new Collider(container);
        });
    });
}
