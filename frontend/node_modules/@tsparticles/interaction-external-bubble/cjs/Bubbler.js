"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.Bubbler = void 0;
const engine_1 = require("@tsparticles/engine");
const plugin_interactivity_1 = require("@tsparticles/plugin-interactivity");
const Bubble_js_1 = require("./Options/Classes/Bubble.js");
const BubbleModifier_js_1 = require("./BubbleModifier.js");
const Enums_js_1 = require("./Enums.js");
const Utils_js_1 = require("./Utils.js");
const bubbleMode = "bubble", minDistance = 0, defaultClickTime = 0, defaultOpacity = 1, ratioOffset = 1, defaultBubbleValue = 0, minRatio = 0;
class Bubbler extends plugin_interactivity_1.ExternalInteractorBase {
    handleClickMode;
    #maxDistance;
    #modifiers = new WeakMap();
    #pluginManager;
    constructor(pluginManager, container) {
        super(container);
        this.#pluginManager = pluginManager;
        this.#maxDistance = 0;
        container.bubble ??= {};
        this.handleClickMode = (mode) => {
            if (mode !== bubbleMode) {
                return;
            }
            container.bubble ??= {};
            container.bubble.clicking = true;
        };
    }
    get maxDistance() {
        return this.#maxDistance;
    }
    clear(particle, _delta, force) {
        const mod = this.#modifiers.get(particle);
        if (mod?.inRange && !force) {
            return;
        }
        particle.removeModifier(bubbleMode);
        this.#modifiers.delete(particle);
    }
    getOrCreateModifier(particle) {
        let mod = this.#modifiers.get(particle);
        if (!mod) {
            mod = new BubbleModifier_js_1.BubbleModifier();
            this.#modifiers.set(particle, mod);
        }
        if (particle.getModifier(mod.id) !== mod) {
            particle.addModifier(mod);
        }
        return mod;
    }
    init() {
        const container = this.container, bubble = container.actualOptions.interactivity?.modes.bubble;
        if (!bubble) {
            return;
        }
        this.#maxDistance = bubble.distance;
        container.retina.bubbleModeDistance = bubble.distance * container.retina.pixelRatio;
        if (bubble.size !== undefined) {
            container.retina.bubbleModeSize = bubble.size * container.retina.pixelRatio;
        }
    }
    interact(interactivityData, delta) {
        const options = this.container.actualOptions, events = options.interactivity?.events;
        if (!events) {
            return;
        }
        const onHover = events.onHover, onClick = events.onClick, hoverEnabled = onHover.enable, hoverMode = onHover.mode, clickEnabled = onClick.enable, clickMode = onClick.mode, divs = events.onDiv;
        if (hoverEnabled && (0, engine_1.isInArray)(bubbleMode, hoverMode)) {
            this.#hoverBubble(interactivityData);
        }
        else if (clickEnabled && (0, engine_1.isInArray)(bubbleMode, clickMode)) {
            this.#clickBubble(interactivityData);
        }
        else {
            (0, plugin_interactivity_1.divModeExecute)(bubbleMode, divs, (selector, div) => {
                this.#singleSelectorHover(interactivityData, delta, selector, div);
            });
        }
    }
    isEnabled(interactivityData, particle) {
        const container = this.container, options = container.actualOptions, mouse = interactivityData.mouse, events = (particle?.interactivity ?? options.interactivity)?.events;
        if (!events) {
            return false;
        }
        const { onClick, onDiv, onHover } = events, divBubble = (0, plugin_interactivity_1.isDivModeEnabled)(bubbleMode, onDiv);
        if (!(divBubble || (onHover.enable && !!mouse.position) || (onClick.enable && mouse.clickPosition))) {
            return false;
        }
        return (0, engine_1.isInArray)(bubbleMode, onHover.mode) || (0, engine_1.isInArray)(bubbleMode, onClick.mode) || divBubble;
    }
    loadModeOptions(options, ...sources) {
        (0, engine_1.loadOptionProperty)(options, "bubble", Bubble_js_1.Bubble, ...sources);
    }
    reset(_interactivityData, particle) {
        const mod = this.#modifiers.get(particle);
        if (mod) {
            mod.enabled = false;
            mod.inRange = false;
        }
    }
    #clickBubble(interactivityData) {
        const container = this.container, options = container.actualOptions, mouseClickPos = interactivityData.mouse.clickPosition, bubbleOptions = options.interactivity?.modes.bubble;
        if (!bubbleOptions || !mouseClickPos) {
            return;
        }
        container.bubble ??= {};
        const distance = container.retina.bubbleModeDistance;
        if (!distance || distance < minDistance) {
            return;
        }
        const distanceSq = distance * distance, query = container.particles.grid.queryCircle(mouseClickPos, distance, p => this.isEnabled(interactivityData, p)), { bubble } = container;
        for (const particle of query) {
            if (!bubble.clicking) {
                continue;
            }
            const mod = this.getOrCreateModifier(particle);
            mod.enabled = !bubble.durationEnd;
            mod.inRange = !bubble.durationEnd;
            const pos = particle.getPosition(), mouseDistanceSq = (0, engine_1.getDistanceSq)(pos, mouseClickPos), timeSpent = (performance.now() - (interactivityData.mouse.clickTime ?? defaultClickTime)) / engine_1.millisecondsToSeconds;
            if (timeSpent > bubbleOptions.duration) {
                bubble.durationEnd = true;
            }
            if (timeSpent > bubbleOptions.duration * engine_1.double) {
                bubble.clicking = false;
                bubble.durationEnd = false;
            }
            const sizeData = {
                bubbleObj: {
                    optValue: container.retina.bubbleModeSize,
                    value: mod.radius,
                },
                particlesObj: {
                    optValue: particle.size.max,
                    value: particle.size.value,
                },
                type: Enums_js_1.ProcessBubbleType.size,
            };
            this.#process(particle, mouseDistanceSq, timeSpent, sizeData);
            const opacityData = {
                bubbleObj: {
                    optValue: bubbleOptions.opacity,
                    value: mod.opacity,
                },
                particlesObj: {
                    optValue: particle.opacity?.max ?? defaultOpacity,
                    value: particle.opacity?.value ?? defaultOpacity,
                },
                type: Enums_js_1.ProcessBubbleType.opacity,
            };
            this.#process(particle, mouseDistanceSq, timeSpent, opacityData);
            if (!bubble.durationEnd && mouseDistanceSq <= distanceSq) {
                this.#hoverBubbleColor(particle, Math.sqrt(mouseDistanceSq));
            }
            else {
                mod.fillColor = undefined;
                mod.strokeColor = undefined;
            }
        }
    }
    #hoverBubble(interactivityData) {
        const container = this.container, mousePos = interactivityData.mouse.position, distance = container.retina.bubbleModeDistance;
        if (!distance || distance < minDistance || !mousePos) {
            return;
        }
        const query = container.particles.grid.queryCircle(mousePos, distance, p => this.isEnabled(interactivityData, p));
        for (const particle of query) {
            const mod = this.getOrCreateModifier(particle);
            mod.enabled = true;
            mod.inRange = true;
            const pos = particle.getPosition(), pointDistance = (0, engine_1.getDistance)(pos, mousePos), ratio = ratioOffset - pointDistance / distance;
            if (pointDistance <= distance) {
                if (ratio >= minRatio && interactivityData.status === plugin_interactivity_1.mouseMoveEvent) {
                    this.#hoverBubbleSize(particle, ratio);
                    this.#hoverBubbleOpacity(particle, ratio);
                    this.#hoverBubbleColor(particle, ratio);
                }
            }
            else {
                this.reset(interactivityData, particle);
            }
            if (interactivityData.status === plugin_interactivity_1.mouseLeaveEvent) {
                this.reset(interactivityData, particle);
            }
        }
    }
    #hoverBubbleColor(particle, ratio, divBubble) {
        const options = this.container.actualOptions, bubbleOptions = divBubble ?? options.interactivity?.modes.bubble, mod = this.getOrCreateModifier(particle);
        if (!bubbleOptions) {
            return;
        }
        if (!mod.finalColor) {
            const modeColor = bubbleOptions.color;
            if (!modeColor) {
                return;
            }
            const bubbleColor = (0, engine_1.itemFromSingleOrMultiple)(modeColor);
            mod.finalColor = (0, engine_1.rangeColorToHsl)(this.#pluginManager, bubbleColor);
        }
        if (!mod.finalColor) {
            return;
        }
        if (bubbleOptions.mix) {
            mod.fillColor = undefined;
            mod.strokeColor = undefined;
            const pColor = particle.getFillColor();
            if (pColor) {
                const mixedColor = (0, engine_1.rgbToHsl)((0, engine_1.colorMix)(pColor, mod.finalColor, ratioOffset - ratio, ratio, this.container.hdr));
                mod.fillColor = mixedColor;
                mod.strokeColor = mixedColor;
            }
            else {
                mod.fillColor = mod.finalColor;
                mod.strokeColor = mod.finalColor;
            }
        }
        else {
            mod.fillColor = mod.finalColor;
            mod.strokeColor = mod.finalColor;
        }
    }
    #hoverBubbleOpacity(particle, ratio, divBubble) {
        const container = this.container, options = container.actualOptions, modeOpacity = divBubble?.opacity ?? options.interactivity?.modes.bubble?.opacity;
        if (!modeOpacity) {
            return;
        }
        const pOpacity = particle.opacity?.value ?? defaultOpacity, opacity = (0, Utils_js_1.calculateBubbleValue)(pOpacity, modeOpacity, particle.opacity?.max ?? defaultOpacity, ratio);
        if (opacity !== undefined) {
            const mod = this.getOrCreateModifier(particle);
            mod.opacity = opacity;
        }
    }
    #hoverBubbleSize(particle, ratio, divBubble) {
        const container = this.container, modeSize = divBubble?.size ? divBubble.size * container.retina.pixelRatio : container.retina.bubbleModeSize;
        if (modeSize === undefined) {
            return;
        }
        const pSize = particle.size.value, size = (0, Utils_js_1.calculateBubbleValue)(pSize, modeSize, particle.size.max, ratio);
        if (size !== undefined) {
            const mod = this.getOrCreateModifier(particle);
            mod.radius = size;
        }
    }
    #process(particle, mouseDistanceSq, timeSpent, data) {
        const container = this.container, bubbleParam = data.bubbleObj.optValue, options = container.actualOptions, bubbleOptions = options.interactivity?.modes.bubble;
        if (!bubbleOptions || bubbleParam === undefined) {
            return;
        }
        const bubbleDuration = bubbleOptions.duration, bubbleDistance = container.retina.bubbleModeDistance, particlesParam = data.particlesObj.optValue, pObjBubble = data.bubbleObj.value, pObj = data.particlesObj.value ?? defaultBubbleValue, type = data.type;
        if (!bubbleDistance || bubbleDistance < minDistance || bubbleParam === particlesParam) {
            return;
        }
        container.bubble ??= {};
        const mod = this.getOrCreateModifier(particle);
        if (container.bubble.durationEnd) {
            if (pObjBubble) {
                if (type === Enums_js_1.ProcessBubbleType.size) {
                    mod.radius = undefined;
                }
                if (type === Enums_js_1.ProcessBubbleType.opacity) {
                    mod.opacity = undefined;
                }
            }
        }
        else {
            if (mouseDistanceSq <= bubbleDistance * bubbleDistance) {
                const obj = pObjBubble ?? pObj;
                if (obj !== bubbleParam) {
                    const value = pObj - (timeSpent * (pObj - bubbleParam)) / bubbleDuration;
                    if (type === Enums_js_1.ProcessBubbleType.size) {
                        mod.radius = value;
                    }
                    if (type === Enums_js_1.ProcessBubbleType.opacity) {
                        mod.opacity = value;
                    }
                }
            }
            else {
                if (type === Enums_js_1.ProcessBubbleType.size) {
                    mod.radius = undefined;
                }
                if (type === Enums_js_1.ProcessBubbleType.opacity) {
                    mod.opacity = undefined;
                }
            }
        }
    }
    #singleSelectorHover(interactivityData, delta, selector, div) {
        const container = this.container, selectors = (0, engine_1.safeDocument)().querySelectorAll(selector), bubble = container.actualOptions.interactivity?.modes.bubble;
        if (!bubble || !selectors.length) {
            return;
        }
        selectors.forEach(item => {
            const elem = item, pxRatio = container.retina.pixelRatio, pos = {
                x: (elem.offsetLeft + elem.offsetWidth * engine_1.half) * pxRatio,
                y: (elem.offsetTop + elem.offsetHeight * engine_1.half) * pxRatio,
            }, repulseRadius = elem.offsetWidth * engine_1.half * pxRatio, area = div.type === plugin_interactivity_1.DivType.circle
                ? new engine_1.Circle(pos.x, pos.y, repulseRadius)
                : new engine_1.Rectangle(elem.offsetLeft * pxRatio, elem.offsetTop * pxRatio, elem.offsetWidth * pxRatio, elem.offsetHeight * pxRatio), query = container.particles.grid.query(area, p => this.isEnabled(interactivityData, p));
            for (const particle of query) {
                if (!area.contains(particle.getPosition())) {
                    continue;
                }
                let mod = this.getOrCreateModifier(particle);
                mod.enabled = true;
                mod.inRange = true;
                const divs = bubble.divs, divBubble = (0, plugin_interactivity_1.divMode)(divs, elem);
                if (!mod.div || mod.div !== elem) {
                    this.clear(particle, delta, true);
                    mod = this.getOrCreateModifier(particle);
                    mod.enabled = true;
                    mod.inRange = true;
                    mod.div = elem;
                }
                this.#hoverBubbleSize(particle, engine_1.defaultRatio, divBubble);
                this.#hoverBubbleOpacity(particle, engine_1.defaultRatio, divBubble);
                this.#hoverBubbleColor(particle, engine_1.defaultRatio, divBubble);
            }
        });
    }
}
exports.Bubbler = Bubbler;
