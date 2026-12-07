import { addErrorMessages } from "@tsparticles/engine/lazy";
import { ErrorMessages } from "./ErrorMessages.js";
export async function loadParticlesCollisionsInteraction(engine) {
    engine.checkVersion("4.6.0");
    if (typeof process !== "undefined" && process.env.NODE_ENV !== "production") {
        addErrorMessages(ErrorMessages);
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
