(function(g){g.__tsParticlesInternals=g.__tsParticlesInternals||{};g.__tsParticlesInternals.bundles=g.__tsParticlesInternals.bundles||{};g.__tsParticlesInternals.effects=g.__tsParticlesInternals.effects||{};g.__tsParticlesInternals.engine=g.__tsParticlesInternals.engine||{};g.__tsParticlesInternals.interactions=g.__tsParticlesInternals.interactions||{};g.__tsParticlesInternals.palettes=g.__tsParticlesInternals.palettes||{};g.__tsParticlesInternals.paths=g.__tsParticlesInternals.paths||{};g.__tsParticlesInternals.plugins=g.__tsParticlesInternals.plugins||{};g.__tsParticlesInternals.plugins=g.__tsParticlesInternals.plugins||{};g.__tsParticlesInternals.plugins.emittersShapes=g.__tsParticlesInternals.plugins.emittersShapes||{};g.__tsParticlesInternals.presets=g.__tsParticlesInternals.presets||{};g.__tsParticlesInternals.shapes=g.__tsParticlesInternals.shapes||{};g.__tsParticlesInternals.updaters=g.__tsParticlesInternals.updaters||{};g.__tsParticlesInternals.utils=g.__tsParticlesInternals.utils||{};g.__tsParticlesInternals.canvas=g.__tsParticlesInternals.canvas||{};g.__tsParticlesInternals.canvas=g.__tsParticlesInternals.canvas||{};g.__tsParticlesInternals.canvas.utils=g.__tsParticlesInternals.canvas.utils||{};g.__tsParticlesInternals.path=g.__tsParticlesInternals.path||{};g.__tsParticlesInternals.path=g.__tsParticlesInternals.path||{};g.__tsParticlesInternals.path.utils=g.__tsParticlesInternals.path.utils||{};var __tsProxyFactory=typeof Proxy!=="undefined"?function(obj){return new Proxy(obj,{get:function(target,key){if(!(key in target)){target[key]={};}return target[key];}});}:function(obj){return obj;};g.__tsParticlesInternals.bundles=__tsProxyFactory(g.__tsParticlesInternals.bundles);g.__tsParticlesInternals.effects=__tsProxyFactory(g.__tsParticlesInternals.effects);g.__tsParticlesInternals.interactions=__tsProxyFactory(g.__tsParticlesInternals.interactions);g.__tsParticlesInternals.palettes=__tsProxyFactory(g.__tsParticlesInternals.palettes);g.__tsParticlesInternals.paths=__tsProxyFactory(g.__tsParticlesInternals.paths);g.__tsParticlesInternals.plugins=__tsProxyFactory(g.__tsParticlesInternals.plugins);g.__tsParticlesInternals.plugins.emittersShapes=__tsProxyFactory(g.__tsParticlesInternals.plugins.emittersShapes);g.__tsParticlesInternals.presets=__tsProxyFactory(g.__tsParticlesInternals.presets);g.__tsParticlesInternals.shapes=__tsProxyFactory(g.__tsParticlesInternals.shapes);g.__tsParticlesInternals.updaters=__tsProxyFactory(g.__tsParticlesInternals.updaters);g.__tsParticlesInternals.utils=__tsProxyFactory(g.__tsParticlesInternals.utils);g.__tsParticlesInternals.canvas=__tsProxyFactory(g.__tsParticlesInternals.canvas);g.__tsParticlesInternals.path=__tsProxyFactory(g.__tsParticlesInternals.path);})(typeof globalThis!=="undefined"?globalThis:typeof window!=="undefined"?window:this);
(function (g) {
/* Plugin v4.6.0 */
g.__tsParticlesInternals = g.__tsParticlesInternals || {};
g.__tsParticlesInternals.plugins = g.__tsParticlesInternals.plugins || {};
(function (exports, engine) {
    'use strict';

    class Blend {
        enable = false;
        mode = "destination-out";
        load(data) {
            if (engine.isNull(data)) {
                return;
            }
            engine.loadProperty(this, "mode", data.mode);
            engine.loadProperty(this, "enable", data.enable);
        }
    }

    function hasEnabledBlend(particleOptions) {
        if (!particleOptions || typeof particleOptions !== "object" || !("blend" in particleOptions)) {
            return false;
        }
        const blend = particleOptions.blend;
        return !!blend && typeof blend === "object" && "enable" in blend && !!blend.enable;
    }
    class BlendPlugin {
        id = "blend";
        async getPlugin(container) {
            const { BlendPluginInstance } = await Promise.resolve().then(function () { return BlendPluginInstance$1; });
            return new BlendPluginInstance(container);
        }
        loadOptions(_container, options, source) {
            if (!this.needsPlugin(options) && !this.needsPlugin(source)) {
                return;
            }
            let blendOptions = options.blend;
            if (!blendOptions?.load) {
                options.blend = blendOptions = new Blend();
            }
            blendOptions.load(source?.blend);
        }
        loadParticlesOptions(_container, options, source) {
            options.blend ??= new Blend();
            options.blend.load(source?.blend);
        }
        needsPlugin(options) {
            if (options?.blend?.enable ||
                options?.particles?.blend?.enable ||
                Object.values(options?.particles?.groups ?? {}).some(hasEnabledBlend)) {
                return true;
            }
            const emitters = options?.["emitters"];
            let emitterList = [];
            if (Array.isArray(emitters)) {
                emitterList = emitters;
            }
            else if (emitters) {
                emitterList = [emitters];
            }
            return emitterList.some(emitter => {
                if (!emitter || typeof emitter !== "object" || !("particles" in emitter)) {
                    return false;
                }
                const particles = emitter.particles;
                return Array.isArray(particles) ? particles.some(hasEnabledBlend) : hasEnabledBlend(particles);
            });
        }
    }

    async function loadBlendPlugin(engine) {
        engine.checkVersion("4.6.0");
        await engine.pluginManager.register(e => {
            e.pluginManager.addPlugin(new BlendPlugin());
        });
    }

    const globalObject = globalThis;
    globalObject.__tsParticlesInternals = globalObject.__tsParticlesInternals ?? {};
    globalObject.loadBlendPlugin = loadBlendPlugin;

    class BlendPluginInstance {
        layer = engine.DrawLayer.CanvasSetup;
        #container;
        #defaultCompositeValue;
        constructor(container) {
            this.#container = container;
        }
        drawParticleCleanup(context, particle) {
            if (!particle.options.blend?.enable) {
                return;
            }
            context.globalCompositeOperation = particle.originalBlendMode ?? engine.defaultCompositeValue;
            particle.originalBlendMode = undefined;
        }
        drawParticleSetup(context, particle) {
            if (!particle.options.blend?.enable) {
                return;
            }
            particle.originalBlendMode = context.globalCompositeOperation;
            context.globalCompositeOperation = particle.options.blend.mode;
        }
        drawSettingsCleanup(context) {
            if (!this.#defaultCompositeValue) {
                return;
            }
            context.globalCompositeOperation = this.#defaultCompositeValue;
        }
        drawSettingsSetup(context) {
            const previousComposite = context.globalCompositeOperation, blend = this.#container.actualOptions.blend;
            this.#defaultCompositeValue = previousComposite;
            context.globalCompositeOperation = blend?.enable ? blend.mode : previousComposite;
        }
    }

    var BlendPluginInstance$1 = /*#__PURE__*/Object.freeze({
        __proto__: null,
        BlendPluginInstance: BlendPluginInstance
    });

    exports.loadBlendPlugin = loadBlendPlugin;

})(g.__tsParticlesInternals.plugins.blend = g.__tsParticlesInternals.plugins.blend || {}, g.__tsParticlesInternals.engine);
})(typeof globalThis !== "undefined" ? globalThis : typeof window !== "undefined" ? window : self);

Object.assign(globalThis.window || globalThis, { loadBlendPlugin: (globalThis.__tsParticlesInternals.plugins.blend || {}).loadBlendPlugin });
