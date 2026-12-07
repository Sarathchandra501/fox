"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.loadParticlesAttractInteraction = loadParticlesAttractInteraction;
async function loadParticlesAttractInteraction(engine) {
    engine.checkVersion("4.6.0");
    await engine.pluginManager.register(async (e) => {
        const { ensureInteractivityPluginLoaded } = await import("@tsparticles/plugin-interactivity/lazy");
        ensureInteractivityPluginLoaded(e);
        e.pluginManager.addInteractor?.("particlesAttract", async (container) => {
            const { Attractor } = await import("./Attractor.js");
            return new Attractor(container);
        });
    });
}
