"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.loadParticlesAttractInteraction = loadParticlesAttractInteraction;
const plugin_interactivity_1 = require("@tsparticles/plugin-interactivity");
const Attractor_js_1 = require("./Attractor.js");
async function loadParticlesAttractInteraction(engine) {
    engine.checkVersion("4.6.0");
    await engine.pluginManager.register((e) => {
        (0, plugin_interactivity_1.ensureInteractivityPluginLoaded)(e);
        e.pluginManager.addInteractor?.("particlesAttract", container => {
            return Promise.resolve(new Attractor_js_1.Attractor(container));
        });
    });
}
