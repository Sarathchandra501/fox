"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.PaintUpdater = void 0;
const engine_1 = require("@tsparticles/engine");
const defaultOpacity = 1;
class PaintUpdater {
    #container;
    #pluginManager;
    constructor(pluginManager, container) {
        this.#container = container;
        this.#pluginManager = pluginManager;
    }
    init(particle) {
        const container = this.#container, options = particle.options, paint = (0, engine_1.itemFromSingleOrMultiple)(options.paint, particle.id, options.reduceDuplicates);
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
        (0, engine_1.updateColor)(particle.fillColor, delta, this.#container.hdr);
        (0, engine_1.updateColor)(particle.strokeColor, delta, this.#container.hdr);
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
        const fillColor = engine_1.AnimatableColor.create(paintColor === undefined ? undefined : engine_1.AnimatableColor.create(undefined, paintColor), fill.color);
        particle.fillEnabled = fill.enable;
        particle.fillOpacity = (0, engine_1.getRangeValue)(fill.opacity);
        particle.fillAnimation = fillColor.animation;
        const fillHslColor = (0, engine_1.rangeColorToHsl)(this.#pluginManager, fillColor);
        if (!fillHslColor) {
            return;
        }
        particle.fillColor = (0, engine_1.getHslAnimationFromHsl)(fillHslColor, particle.fillAnimation, container.retina.reduceFactor);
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
        const strokeColor = engine_1.AnimatableColor.create(paintColor === undefined ? undefined : engine_1.AnimatableColor.create(undefined, paintColor), stroke.color);
        particle.strokeWidth = (0, engine_1.getRangeValue)(stroke.width) * container.retina.pixelRatio;
        particle.strokeOpacity = (0, engine_1.getRangeValue)(stroke.opacity ?? defaultOpacity);
        particle.strokeAnimation = strokeColor.animation;
        const strokeHslColor = (0, engine_1.rangeColorToHsl)(this.#pluginManager, strokeColor) ?? particle.getFillColor();
        if (!strokeHslColor) {
            return;
        }
        particle.strokeColor = (0, engine_1.getHslAnimationFromHsl)(strokeHslColor, particle.strokeAnimation, container.retina.reduceFactor);
    }
}
exports.PaintUpdater = PaintUpdater;
