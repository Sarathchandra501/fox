(function(g){g.__tsParticlesInternals=g.__tsParticlesInternals||{};g.__tsParticlesInternals.bundles=g.__tsParticlesInternals.bundles||{};g.__tsParticlesInternals.effects=g.__tsParticlesInternals.effects||{};g.__tsParticlesInternals.engine=g.__tsParticlesInternals.engine||{};g.__tsParticlesInternals.interactions=g.__tsParticlesInternals.interactions||{};g.__tsParticlesInternals.palettes=g.__tsParticlesInternals.palettes||{};g.__tsParticlesInternals.paths=g.__tsParticlesInternals.paths||{};g.__tsParticlesInternals.plugins=g.__tsParticlesInternals.plugins||{};g.__tsParticlesInternals.plugins=g.__tsParticlesInternals.plugins||{};g.__tsParticlesInternals.plugins.emittersShapes=g.__tsParticlesInternals.plugins.emittersShapes||{};g.__tsParticlesInternals.presets=g.__tsParticlesInternals.presets||{};g.__tsParticlesInternals.shapes=g.__tsParticlesInternals.shapes||{};g.__tsParticlesInternals.updaters=g.__tsParticlesInternals.updaters||{};g.__tsParticlesInternals.utils=g.__tsParticlesInternals.utils||{};g.__tsParticlesInternals.canvas=g.__tsParticlesInternals.canvas||{};g.__tsParticlesInternals.canvas=g.__tsParticlesInternals.canvas||{};g.__tsParticlesInternals.canvas.utils=g.__tsParticlesInternals.canvas.utils||{};g.__tsParticlesInternals.path=g.__tsParticlesInternals.path||{};g.__tsParticlesInternals.path=g.__tsParticlesInternals.path||{};g.__tsParticlesInternals.path.utils=g.__tsParticlesInternals.path.utils||{};var __tsProxyFactory=typeof Proxy!=="undefined"?function(obj){return new Proxy(obj,{get:function(target,key){if(!(key in target)){target[key]={};}return target[key];}});}:function(obj){return obj;};g.__tsParticlesInternals.bundles=__tsProxyFactory(g.__tsParticlesInternals.bundles);g.__tsParticlesInternals.effects=__tsProxyFactory(g.__tsParticlesInternals.effects);g.__tsParticlesInternals.interactions=__tsProxyFactory(g.__tsParticlesInternals.interactions);g.__tsParticlesInternals.palettes=__tsProxyFactory(g.__tsParticlesInternals.palettes);g.__tsParticlesInternals.paths=__tsProxyFactory(g.__tsParticlesInternals.paths);g.__tsParticlesInternals.plugins=__tsProxyFactory(g.__tsParticlesInternals.plugins);g.__tsParticlesInternals.plugins.emittersShapes=__tsProxyFactory(g.__tsParticlesInternals.plugins.emittersShapes);g.__tsParticlesInternals.presets=__tsProxyFactory(g.__tsParticlesInternals.presets);g.__tsParticlesInternals.shapes=__tsProxyFactory(g.__tsParticlesInternals.shapes);g.__tsParticlesInternals.updaters=__tsProxyFactory(g.__tsParticlesInternals.updaters);g.__tsParticlesInternals.utils=__tsProxyFactory(g.__tsParticlesInternals.utils);g.__tsParticlesInternals.canvas=__tsProxyFactory(g.__tsParticlesInternals.canvas);g.__tsParticlesInternals.path=__tsProxyFactory(g.__tsParticlesInternals.path);})(typeof globalThis!=="undefined"?globalThis:typeof window!=="undefined"?window:this);
(function (g) {
/* Updater v4.6.0 */
g.__tsParticlesInternals = g.__tsParticlesInternals || {};
g.__tsParticlesInternals.updaters = g.__tsParticlesInternals.updaters || {};
(function (exports, engine) {
    'use strict';

    const defaultOpacity = 1;
    class PaintUpdater {
        #container;
        #pluginManager;
        constructor(pluginManager, container) {
            this.#container = container;
            this.#pluginManager = pluginManager;
        }
        init(particle) {
            const container = this.#container, options = particle.options, paint = engine.itemFromSingleOrMultiple(options.paint, particle.id, options.reduceDuplicates);
            this.#initFill(paint, particle, container);
            this.#initStroke(paint, particle, container);
        }
        isEnabled(particle) {
            const { fillAnimation, fillColor, strokeAnimation, strokeColor } = particle, fillEnabled = !!fillAnimation &&
                ((fillColor?.h.value !== undefined && fillColor.h.enable) ||
                    (fillColor?.s.value !== undefined && fillColor.s.enable) ||
                    (fillColor?.l.value !== undefined && fillColor.l.enable)), strokeEnabled = !!strokeAnimation &&
                ((strokeColor?.h.value !== undefined && strokeColor.h.enable) ||
                    (strokeColor?.s.value !== undefined && strokeColor.s.enable) ||
                    (strokeColor?.l.value !== undefined && strokeColor.l.enable));
            return !particle.destroyed && !particle.spawning && (fillEnabled || strokeEnabled);
        }
        update(particle, delta) {
            if (!this.isEnabled(particle)) {
                return;
            }
            engine.updateColor(particle.fillColor, delta, this.#container.hdr);
            engine.updateColor(particle.strokeColor, delta, this.#container.hdr);
        }
        #initFill(paint, particle, container) {
            const fill = paint?.fill, color = paint?.color, paintColor = color ?? undefined;
            if (!fill) {
                particle.fillEnabled = false;
                particle.fillAnimation = undefined;
                particle.fillColor = undefined;
                particle.fillOpacity = defaultOpacity;
                return;
            }
            const fillColor = engine.AnimatableColor.create(paintColor === undefined ? undefined : engine.AnimatableColor.create(undefined, paintColor), fill.color);
            particle.fillEnabled = fill.enable;
            particle.fillOpacity = engine.getRangeValue(fill.opacity);
            particle.fillAnimation = fillColor.animation;
            const fillHslColor = engine.rangeColorToHsl(this.#pluginManager, fillColor);
            if (!fillHslColor) {
                return;
            }
            particle.fillColor = engine.getHslAnimationFromHsl(fillHslColor, particle.fillAnimation, container.retina.reduceFactor);
        }
        #initStroke(paint, particle, container) {
            const stroke = paint?.stroke, color = paint?.color, paintColor = color ?? undefined;
            if (!stroke) {
                particle.strokeAnimation = undefined;
                particle.strokeColor = undefined;
                particle.strokeOpacity = defaultOpacity;
                particle.strokeWidth = 0;
                return;
            }
            const strokeColor = engine.AnimatableColor.create(paintColor === undefined ? undefined : engine.AnimatableColor.create(undefined, paintColor), stroke.color);
            particle.strokeWidth = engine.getRangeValue(stroke.width) * container.retina.pixelRatio;
            particle.strokeOpacity = engine.getRangeValue(stroke.opacity ?? defaultOpacity);
            particle.strokeAnimation = strokeColor.animation;
            const strokeHslColor = engine.rangeColorToHsl(this.#pluginManager, strokeColor) ?? particle.getFillColor();
            if (!strokeHslColor) {
                return;
            }
            particle.strokeColor = engine.getHslAnimationFromHsl(strokeHslColor, particle.strokeAnimation, container.retina.reduceFactor);
        }
    }

    async function loadPaintUpdater(engine) {
        engine.checkVersion("4.6.0");
        await engine.pluginManager.register(e => {
            e.pluginManager.addParticleUpdater("paint", container => {
                return Promise.resolve(new PaintUpdater(e.pluginManager, container));
            });
        });
    }

    const globalObject = globalThis;
    globalObject.__tsParticlesInternals = globalObject.__tsParticlesInternals ?? {};
    globalObject.loadPaintUpdater = loadPaintUpdater;

    exports.loadPaintUpdater = loadPaintUpdater;

})(g.__tsParticlesInternals.updaters.paint = g.__tsParticlesInternals.updaters.paint || {}, g.__tsParticlesInternals.engine);
})(typeof globalThis !== "undefined" ? globalThis : typeof window !== "undefined" ? window : self);

Object.assign(globalThis.window || globalThis, { loadPaintUpdater: (globalThis.__tsParticlesInternals.updaters.paint || {}).loadPaintUpdater });
