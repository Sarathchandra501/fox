import { addErrorMessages } from "@tsparticles/engine";
import { ensureInteractivityPluginLoaded } from "@tsparticles/plugin-interactivity";
import { Collider } from "./Collider.js";
import { ErrorMessages } from "./ErrorMessages.js";
import { OverlapPlugin } from "./OverlapPlugin.js";
export async function loadParticlesCollisionsInteraction(engine) {
    engine.checkVersion("4.6.0");
    if (typeof process !== "undefined" && process.env.NODE_ENV !== "production") {
        addErrorMessages(ErrorMessages);
    }
    await engine.pluginManager.register((e) => {
        ensureInteractivityPluginLoaded(e);
        e.pluginManager.addPlugin(new OverlapPlugin());
        e.pluginManager.addInteractor?.("particlesCollisions", container => {
            return Promise.resolve(new Collider(container));
        });
    });
}
