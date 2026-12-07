import { addErrorMessages, getErrorMessage } from "@tsparticles/engine/lazy";
import { ErrorCodes } from "./ErrorCodes.js";
import { ErrorMessages } from "./ErrorMessages.js";
export async function loadInteractivityPlugin(engine) {
    engine.checkVersion("4.6.0");
    if (typeof process !== "undefined" && process.env.NODE_ENV !== "production") {
        addErrorMessages(ErrorMessages);
    }
    await engine.pluginManager.register(async (e) => {
        const interactivityEngine = e, interactivityPluginManager = interactivityEngine.pluginManager, { InteractivityPlugin } = await import("./InteractivityPlugin.js");
        interactivityPluginManager.addPlugin(new InteractivityPlugin(interactivityPluginManager));
        interactivityPluginManager.initializers.interactors ??= new Map();
        interactivityPluginManager.addInteractor = (name, interactorInitializer) => {
            if (interactivityPluginManager.initialized) {
                return;
            }
            interactivityPluginManager.initializers.interactors ??= new Map();
            interactivityPluginManager.initializers.interactors.set(name, interactorInitializer);
        };
        interactivityPluginManager.setOnClickHandler = (callback) => {
            const { items } = interactivityEngine;
            if (!items.length) {
                throw new Error(getErrorMessage(ErrorCodes.interactivityClickHandlerNotSet));
            }
            items.forEach(item => {
                const interactivityContainer = item;
                interactivityContainer.addClickHandler?.(callback);
            });
        };
    });
}
export function ensureInteractivityPluginLoaded(e) {
    if (!e.pluginManager.addInteractor) {
        throw new Error(getErrorMessage(ErrorCodes.interactivityPluginNotLoaded));
    }
}
export * from "./BaseClasses/ExternalInteractorBase.js";
export * from "./BaseClasses/ParticlesInteractorBase.js";
export * from "./InteractivityConstants.js";
export * from "./Enums/DivType.js";
export * from "./Enums/InteractivityDetect.js";
export * from "./Enums/InteractorType.js";
export * from "./utils.js";
export * from "./Options/Classes/Events/DivEvent.js";
export * from "./Options/Classes/Modes/Modes.js";
