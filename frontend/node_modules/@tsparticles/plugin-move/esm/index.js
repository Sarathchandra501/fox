import { addErrorMessages, getErrorMessage } from "@tsparticles/engine";
import { ErrorCodes } from "./ErrorCodes.js";
import { ErrorMessages } from "./ErrorMessages.js";
import { MovePlugin } from "./MovePlugin.js";
export async function loadMovePlugin(engine) {
    engine.checkVersion("4.6.0");
    if (typeof process !== "undefined" && process.env.NODE_ENV !== "production") {
        addErrorMessages(ErrorMessages);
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
        e.pluginManager.addPlugin(new MovePlugin(e.pluginManager));
    });
}
export function ensureBaseMoverLoaded(e) {
    if (!e.pluginManager.addPathGenerator) {
        throw new Error(getErrorMessage(ErrorCodes.baseMoverNotLoaded));
    }
}
