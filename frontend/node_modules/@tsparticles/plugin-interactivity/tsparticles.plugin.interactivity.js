(function(g){g.__tsParticlesInternals=g.__tsParticlesInternals||{};g.__tsParticlesInternals.bundles=g.__tsParticlesInternals.bundles||{};g.__tsParticlesInternals.effects=g.__tsParticlesInternals.effects||{};g.__tsParticlesInternals.engine=g.__tsParticlesInternals.engine||{};g.__tsParticlesInternals.interactions=g.__tsParticlesInternals.interactions||{};g.__tsParticlesInternals.palettes=g.__tsParticlesInternals.palettes||{};g.__tsParticlesInternals.paths=g.__tsParticlesInternals.paths||{};g.__tsParticlesInternals.plugins=g.__tsParticlesInternals.plugins||{};g.__tsParticlesInternals.plugins=g.__tsParticlesInternals.plugins||{};g.__tsParticlesInternals.plugins.emittersShapes=g.__tsParticlesInternals.plugins.emittersShapes||{};g.__tsParticlesInternals.presets=g.__tsParticlesInternals.presets||{};g.__tsParticlesInternals.shapes=g.__tsParticlesInternals.shapes||{};g.__tsParticlesInternals.updaters=g.__tsParticlesInternals.updaters||{};g.__tsParticlesInternals.utils=g.__tsParticlesInternals.utils||{};g.__tsParticlesInternals.canvas=g.__tsParticlesInternals.canvas||{};g.__tsParticlesInternals.canvas=g.__tsParticlesInternals.canvas||{};g.__tsParticlesInternals.canvas.utils=g.__tsParticlesInternals.canvas.utils||{};g.__tsParticlesInternals.path=g.__tsParticlesInternals.path||{};g.__tsParticlesInternals.path=g.__tsParticlesInternals.path||{};g.__tsParticlesInternals.path.utils=g.__tsParticlesInternals.path.utils||{};var __tsProxyFactory=typeof Proxy!=="undefined"?function(obj){return new Proxy(obj,{get:function(target,key){if(!(key in target)){target[key]={};}return target[key];}});}:function(obj){return obj;};g.__tsParticlesInternals.bundles=__tsProxyFactory(g.__tsParticlesInternals.bundles);g.__tsParticlesInternals.effects=__tsProxyFactory(g.__tsParticlesInternals.effects);g.__tsParticlesInternals.interactions=__tsProxyFactory(g.__tsParticlesInternals.interactions);g.__tsParticlesInternals.palettes=__tsProxyFactory(g.__tsParticlesInternals.palettes);g.__tsParticlesInternals.paths=__tsProxyFactory(g.__tsParticlesInternals.paths);g.__tsParticlesInternals.plugins=__tsProxyFactory(g.__tsParticlesInternals.plugins);g.__tsParticlesInternals.plugins.emittersShapes=__tsProxyFactory(g.__tsParticlesInternals.plugins.emittersShapes);g.__tsParticlesInternals.presets=__tsProxyFactory(g.__tsParticlesInternals.presets);g.__tsParticlesInternals.shapes=__tsProxyFactory(g.__tsParticlesInternals.shapes);g.__tsParticlesInternals.updaters=__tsProxyFactory(g.__tsParticlesInternals.updaters);g.__tsParticlesInternals.utils=__tsProxyFactory(g.__tsParticlesInternals.utils);g.__tsParticlesInternals.canvas=__tsProxyFactory(g.__tsParticlesInternals.canvas);g.__tsParticlesInternals.path=__tsProxyFactory(g.__tsParticlesInternals.path);})(typeof globalThis!=="undefined"?globalThis:typeof window!=="undefined"?window:this);
(function (g) {
/* Plugin v4.6.0 */
g.__tsParticlesInternals = g.__tsParticlesInternals || {};
g.__tsParticlesInternals.plugins = g.__tsParticlesInternals.plugins || {};
(function (exports, engine) {
    'use strict';

    const ErrorCodes = {
        interactivityPluginNotLoaded: "TSP-3201",
        interactivityClickHandlerNotSet: "TSP-3202",
    };

    const ErrorMessages = {
        [ErrorCodes.interactivityPluginNotLoaded]: "tsParticles Interactivity Plugin is not loaded",
        [ErrorCodes.interactivityClickHandlerNotSet]: "Click handlers can only be set after calling tsParticles.load()",
    };

    class ClickEvent {
        enable = false;
        mode = [];
        load(data) {
            if (engine.isNull(data)) {
                return;
            }
            engine.loadProperty(this, "enable", data.enable);
            engine.loadProperty(this, "mode", data.mode);
        }
    }

    exports.DivType = void 0;
    (function (DivType) {
        DivType["circle"] = "circle";
        DivType["rectangle"] = "rectangle";
    })(exports.DivType || (exports.DivType = {}));

    class DivEvent {
        enable = false;
        mode = [];
        selectors = [];
        type = exports.DivType.circle;
        load(data) {
            if (engine.isNull(data)) {
                return;
            }
            engine.loadProperty(this, "selectors", data.selectors);
            engine.loadProperty(this, "enable", data.enable);
            engine.loadProperty(this, "mode", data.mode);
            engine.loadProperty(this, "type", data.type);
        }
    }

    class HoverEvent {
        enable = false;
        mode = [];
        load(data) {
            if (engine.isNull(data)) {
                return;
            }
            engine.loadProperty(this, "enable", data.enable);
            engine.loadProperty(this, "mode", data.mode);
        }
    }

    class Events {
        onClick = new ClickEvent();
        onDiv = new DivEvent();
        onHover = new HoverEvent();
        load(data) {
            if (engine.isNull(data)) {
                return;
            }
            this.onClick.load(data.onClick);
            const onDiv = data.onDiv;
            if (onDiv !== undefined) {
                this.onDiv = engine.executeOnSingleOrMultiple(onDiv, t => {
                    const tmp = new DivEvent();
                    tmp.load(t);
                    return tmp;
                });
            }
            this.onHover.load(data.onHover);
        }
    }

    exports.InteractivityDetect = void 0;
    (function (InteractivityDetect) {
        InteractivityDetect["canvas"] = "canvas";
        InteractivityDetect["parent"] = "parent";
        InteractivityDetect["window"] = "window";
    })(exports.InteractivityDetect || (exports.InteractivityDetect = {}));

    class Modes {
        #container;
        constructor(container) {
            this.#container = container;
        }
        load(data) {
            if (engine.isNull(data)) {
                return;
            }
            if (!this.#container) {
                return;
            }
            const interactors = this.#container.interactionManager?.interactors ?? [];
            for (const interactor of interactors) {
                if (!interactor.loadModeOptions) {
                    continue;
                }
                interactor.loadModeOptions(this, data);
            }
        }
    }

    class Interactivity {
        detectsOn = exports.InteractivityDetect.window;
        events = new Events();
        modes;
        constructor(container) {
            this.modes = new Modes(container);
        }
        load(data) {
            if (engine.isNull(data)) {
                return;
            }
            const detectsOn = data.detectsOn;
            if (detectsOn !== undefined) {
                this.detectsOn = detectsOn;
            }
            this.events.load(data.events);
            this.modes.load(data.modes);
        }
    }

    class InteractivityPlugin {
        id = "interactivity";
        #pluginManager;
        constructor(pluginManager) {
            this.#pluginManager = pluginManager;
        }
        async getPlugin(container) {
            const { InteractivityPluginInstance } = await Promise.resolve().then(function () { return InteractivityPluginInstance$1; });
            return new InteractivityPluginInstance(this.#pluginManager, container);
        }
        loadOptions(container, options, source) {
            if (!this.needsPlugin()) {
                return;
            }
            let interactivityOptions = options.interactivity;
            if (!interactivityOptions?.load) {
                options.interactivity = interactivityOptions = new Interactivity(container);
            }
            interactivityOptions.load(source?.interactivity);
            const interactors = container.interactionManager?.interactors;
            if (!interactors) {
                return;
            }
            for (const interactor of interactors) {
                if (interactor.loadOptions) {
                    interactor.loadOptions(options, source);
                }
            }
        }
        loadParticlesOptions(container, options, source) {
            if (source?.interactivity) {
                options.interactivity = engine.deepExtend({}, source.interactivity);
            }
            const interactors = container.interactionManager?.interactors;
            if (!interactors) {
                return;
            }
            for (const interactor of interactors) {
                interactor.loadParticlesOptions?.(options, source);
            }
        }
        needsPlugin() {
            return true;
        }
    }

    exports.InteractorType = void 0;
    (function (InteractorType) {
        InteractorType["external"] = "external";
        InteractorType["particles"] = "particles";
    })(exports.InteractorType || (exports.InteractorType = {}));

    class ExternalInteractorBase {
        type = exports.InteractorType.external;
        container;
        constructor(container) {
            this.container = container;
        }
    }

    class ParticlesInteractorBase {
        type = exports.InteractorType.particles;
        container;
        constructor(container) {
            this.container = container;
        }
    }

    const clickEvent = "click", mouseDownEvent = "pointerdown", mouseUpEvent = "pointerup", mouseLeaveEvent = "pointerleave", mouseMoveEvent = "pointermove", touchStartEvent = "touchstart", touchEndEvent = "touchend", touchMoveEvent = "touchmove", touchCancelEvent = "touchcancel";

    function findItemFromSingleOrMultiple(obj, callback) {
        if (engine.isArray(obj)) {
            return obj.find((t, index) => callback(t, index));
        }
        const defaultIndex = 0;
        return callback(obj, defaultIndex) ? obj : undefined;
    }
    function checkSelector(element, selectors) {
        const res = engine.executeOnSingleOrMultiple(selectors, selector => {
            return element.matches(selector);
        });
        return engine.isArray(res) ? res.some(t => t) : res;
    }
    function isDivModeEnabled(mode, divs) {
        return !!findItemFromSingleOrMultiple(divs, t => t.enable && engine.isInArray(mode, t.mode));
    }
    function divModeExecute(mode, divs, callback) {
        engine.executeOnSingleOrMultiple(divs, div => {
            const divMode = div.mode, divEnabled = div.enable;
            if (divEnabled && engine.isInArray(mode, divMode)) {
                singleDivModeExecute(div, callback);
            }
        });
    }
    function singleDivModeExecute(div, callback) {
        const selectors = div.selectors;
        engine.executeOnSingleOrMultiple(selectors, selector => {
            callback(selector, div);
        });
    }
    function divMode(divs, element) {
        if (!element || !divs) {
            return;
        }
        return findItemFromSingleOrMultiple(divs, div => {
            return checkSelector(element, div.selectors);
        });
    }

    async function loadInteractivityPlugin(engine$1) {
        engine$1.checkVersion("4.6.0");
        if (typeof process !== "undefined" && process.env.NODE_ENV !== "production") {
            engine.addErrorMessages(ErrorMessages);
        }
        await engine$1.pluginManager.register(e => {
            const interactivityEngine = e, interactivityPluginManager = interactivityEngine.pluginManager;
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
                    throw new Error(engine.getErrorMessage(ErrorCodes.interactivityClickHandlerNotSet));
                }
                items.forEach(item => {
                    const interactivityContainer = item;
                    interactivityContainer.addClickHandler?.(callback);
                });
            };
        });
    }
    function ensureInteractivityPluginLoaded(e) {
        if (!e.pluginManager.addInteractor) {
            throw new Error(engine.getErrorMessage(ErrorCodes.interactivityPluginNotLoaded));
        }
    }

    const globalObject = globalThis;
    globalObject.__tsParticlesInternals = globalObject.__tsParticlesInternals ?? {};
    globalObject.loadInteractivityPlugin = loadInteractivityPlugin;

    const touchDelay = 500;
    class InteractivityEventListeners {
        #canPush = true;
        #clickPositionPlugins;
        #container;
        #handlers;
        #interactionManager;
        #touches;
        constructor(container, interactionManager) {
            this.#container = container;
            this.#clickPositionPlugins = [];
            this.#interactionManager = interactionManager;
            this.#touches = new Map();
            this.#handlers = {
                mouseDown: () => {
                    this.#mouseDown();
                },
                mouseLeave: () => {
                    this.#mouseTouchFinish();
                },
                mouseMove: (e) => {
                    this.#mouseTouchMove(e);
                },
                mouseUp: (e) => {
                    this.#mouseTouchClick(e);
                },
                touchStart: (e) => {
                    this.#touchStart(e);
                },
                touchMove: (e) => {
                    this.#mouseTouchMove(e);
                },
                touchEnd: (e) => {
                    this.#touchEnd(e);
                },
                touchCancel: (e) => {
                    this.#touchEnd(e);
                },
                touchEndClick: (e) => {
                    this.#touchEndClick(e);
                },
                visibilityChange: () => {
                    this.#handleVisibilityChange();
                },
            };
        }
        addListeners() {
            this.#manageListeners(true);
        }
        init() {
            this.#clickPositionPlugins.length = 0;
            for (const plugin of this.#container.plugins.filter(p => !!p.clickPositionValid)) {
                this.#clickPositionPlugins.push(plugin);
            }
        }
        removeListeners() {
            this.#manageListeners(false);
        }
        #doMouseTouchClick(e) {
            const container = this.#container, interactionManager = this.#interactionManager, options = container.actualOptions;
            if (this.#canPush) {
                const mouseInteractivity = interactionManager.interactivityData.mouse, mousePos = mouseInteractivity.position;
                if (!mousePos) {
                    return;
                }
                mouseInteractivity.clickPosition = { ...mousePos };
                mouseInteractivity.clickTime = performance.now();
                const onClick = options.interactivity?.events.onClick;
                if (!onClick?.mode) {
                    return;
                }
                engine.executeOnSingleOrMultiple(onClick.mode, mode => {
                    interactionManager.handleClickMode(mode);
                });
            }
            if (e.type === "touchend") {
                setTimeout(() => {
                    this.#mouseTouchFinish();
                }, touchDelay);
            }
        }
        #handleVisibilityChange() {
            this.#mouseTouchFinish();
        }
        #manageInteractivityListeners(add) {
            const handlers = this.#handlers, container = this.#container, interactionManager = this.#interactionManager, options = container.actualOptions, interactivityEl = interactionManager.interactivityData.element;
            if (!interactivityEl) {
                return;
            }
            const html = interactivityEl, canvas = container.canvas;
            canvas.setPointerEvents(html === canvas.domElement ? "initial" : "none");
            engine.manageListener(interactivityEl, mouseMoveEvent, handlers.mouseMove, add);
            engine.manageListener(interactivityEl, touchStartEvent, handlers.touchStart, add);
            engine.manageListener(interactivityEl, touchMoveEvent, handlers.touchMove, add);
            const onClickEnabled = !!options.interactivity?.events.onClick.enable;
            engine.manageListener(interactivityEl, touchEndEvent, handlers.touchEndClick, add && onClickEnabled);
            engine.manageListener(interactivityEl, touchEndEvent, handlers.touchEnd, add && !onClickEnabled);
            engine.manageListener(interactivityEl, mouseUpEvent, handlers.mouseUp, add);
            engine.manageListener(interactivityEl, mouseDownEvent, handlers.mouseDown, add);
            engine.manageListener(interactivityEl, mouseLeaveEvent, handlers.mouseLeave, add);
            engine.manageListener(interactivityEl, touchCancelEvent, handlers.touchCancel, add);
        }
        #manageListeners(add) {
            const handlers = this.#handlers, container = this.#container, interactionManager = this.#interactionManager, options = container.actualOptions, detectType = options.interactivity?.detectsOn, canvasEl = container.canvas.domElement;
            if (detectType === exports.InteractivityDetect.window) {
                interactionManager.interactivityData.element = engine.safeDocument();
            }
            else if (detectType === exports.InteractivityDetect.parent && canvasEl) {
                interactionManager.interactivityData.element = canvasEl.parentElement ?? canvasEl.parentNode;
            }
            else {
                interactionManager.interactivityData.element = canvasEl;
            }
            this.#manageInteractivityListeners(add);
            engine.manageListener(document, engine.visibilityChangeEvent, handlers.visibilityChange, add, false);
        }
        #mouseDown() {
            const { interactivityData } = this.#interactionManager, { mouse } = interactivityData;
            mouse.clicking = true;
            mouse.downPosition = mouse.position;
        }
        #mouseTouchClick(e) {
            const container = this.#container, interactionManager = this.#interactionManager, options = container.actualOptions, { mouse } = interactionManager.interactivityData;
            mouse.inside = true;
            const mousePosition = mouse.position;
            if (mousePosition && options.interactivity?.events.onClick.enable) {
                let handled = false;
                for (const plugin of this.#clickPositionPlugins) {
                    handled = plugin.clickPositionValid?.(mousePosition) ?? false;
                    if (handled) {
                        break;
                    }
                }
                if (!handled) {
                    this.#doMouseTouchClick(e);
                }
            }
            mouse.clicking = false;
        }
        #mouseTouchFinish() {
            const { interactivityData } = this.#interactionManager, { mouse } = interactivityData;
            delete mouse.position;
            delete mouse.clickPosition;
            delete mouse.downPosition;
            interactivityData.status = mouseLeaveEvent;
            mouse.inside = false;
            mouse.clicking = false;
        }
        #mouseTouchMove(e) {
            const container = this.#container, interactionManager = this.#interactionManager, options = container.actualOptions, interactivity = interactionManager.interactivityData, canvasEl = container.canvas.domElement;
            if (!interactivity.element) {
                return;
            }
            interactivity.mouse.inside = true;
            let pos;
            if (e.type.startsWith("pointer")) {
                this.#canPush = true;
                const mouseEvent = e;
                if (interactivity.element === engine.safeDocument()) {
                    if (canvasEl) {
                        const clientRect = canvasEl.getBoundingClientRect();
                        pos = {
                            x: mouseEvent.clientX - clientRect.left,
                            y: mouseEvent.clientY - clientRect.top,
                        };
                    }
                }
                else if (options.interactivity?.detectsOn === exports.InteractivityDetect.parent) {
                    const source = mouseEvent.target, target = mouseEvent.currentTarget;
                    if (canvasEl) {
                        const sourceRect = source.getBoundingClientRect(), targetRect = target.getBoundingClientRect(), canvasRect = canvasEl.getBoundingClientRect();
                        pos = {
                            x: mouseEvent.offsetX + engine.double * sourceRect.left - (targetRect.left + canvasRect.left),
                            y: mouseEvent.offsetY + engine.double * sourceRect.top - (targetRect.top + canvasRect.top),
                        };
                    }
                    else {
                        pos = {
                            x: mouseEvent.offsetX,
                            y: mouseEvent.offsetY,
                        };
                    }
                }
                else if (mouseEvent.target === canvasEl) {
                    pos = {
                        x: mouseEvent.offsetX,
                        y: mouseEvent.offsetY,
                    };
                }
            }
            else {
                this.#canPush = e.type !== "touchmove";
                if (canvasEl) {
                    const touchEvent = e, lastTouch = touchEvent.touches[touchEvent.touches.length - engine.lengthOffset], canvasRect = canvasEl.getBoundingClientRect();
                    if (!lastTouch) {
                        return;
                    }
                    pos = {
                        x: lastTouch.clientX - canvasRect.left,
                        y: lastTouch.clientY - canvasRect.top,
                    };
                }
            }
            const pxRatio = container.retina.pixelRatio;
            if (pos) {
                pos.x *= pxRatio;
                pos.y *= pxRatio;
            }
            interactivity.mouse.position = pos;
            interactivity.status = mouseMoveEvent;
        }
        #touchEnd(e) {
            const evt = e, touches = Array.from(evt.changedTouches);
            for (const touch of touches) {
                this.#touches.delete(touch.identifier);
            }
            this.#mouseTouchFinish();
        }
        #touchEndClick(e) {
            const evt = e, touches = Array.from(evt.changedTouches);
            for (const touch of touches) {
                this.#touches.delete(touch.identifier);
            }
            this.#mouseTouchClick(e);
        }
        #touchStart(e) {
            const evt = e, touches = Array.from(evt.changedTouches);
            for (const touch of touches) {
                this.#touches.set(touch.identifier, performance.now());
            }
            this.#mouseTouchMove(e);
            const { mouse } = this.#interactionManager.interactivityData;
            mouse.clicking = true;
            mouse.downPosition = mouse.position;
        }
    }

    const clickRadius = 1, touchEndLengthOffset = 1, minCoordinate = 0;
    function safeIntersectionObserver(callback) {
        if (typeof IntersectionObserver === "undefined") {
            return;
        }
        return new IntersectionObserver(callback);
    }
    class InteractionManager {
        interactivityData;
        interactors;
        #clickHandlers;
        #container;
        #eventListeners;
        #externalInteractors;
        #intersectionObserver;
        #particleInteractors;
        #pluginManager;
        constructor(pluginManager, container) {
            this.#container = container;
            this.#pluginManager = pluginManager;
            this.interactors = [];
            this.#externalInteractors = [];
            this.#particleInteractors = [];
            this.#clickHandlers = new Map();
            this.#eventListeners = new InteractivityEventListeners(container, this);
            this.interactivityData = {
                mouse: {
                    clicking: false,
                    inside: false,
                },
            };
            this.#intersectionObserver = safeIntersectionObserver(entries => {
                this.#intersectionManager(entries);
            });
        }
        addClickHandler(callback) {
            const container = this.#container, interactivityData = this.interactivityData;
            if (container.destroyed) {
                return;
            }
            const el = interactivityData.element;
            if (!el) {
                return;
            }
            const clickOrTouchHandler = (e, pos, radius) => {
                if (container.destroyed) {
                    return;
                }
                const pxRatio = container.retina.pixelRatio, posRetina = {
                    x: pos.x * pxRatio,
                    y: pos.y * pxRatio,
                }, particles = container.particles.grid.queryCircle(posRetina, radius * pxRatio);
                callback(e, particles);
            }, clickHandler = (e) => {
                if (container.destroyed) {
                    return;
                }
                const mouseEvent = e, pos = {
                    x: mouseEvent.offsetX,
                    y: mouseEvent.offsetY,
                };
                clickOrTouchHandler(e, pos, clickRadius);
            }, touchStartHandler = () => {
                if (container.destroyed) {
                    return;
                }
                touched = true;
                touchMoved = false;
            }, touchMoveHandler = () => {
                if (container.destroyed) {
                    return;
                }
                touchMoved = true;
            }, touchEndHandler = (e) => {
                if (container.destroyed) {
                    return;
                }
                if (touched && !touchMoved) {
                    const touchEvent = e, lastTouch = touchEvent.touches[touchEvent.touches.length - touchEndLengthOffset];
                    if (!lastTouch) {
                        return;
                    }
                    const element = container.canvas.domElement, canvasRect = element ? element.getBoundingClientRect() : undefined, pos = {
                        x: lastTouch.clientX - (canvasRect ? canvasRect.left : minCoordinate),
                        y: lastTouch.clientY - (canvasRect ? canvasRect.top : minCoordinate),
                    };
                    clickOrTouchHandler(e, pos, Math.max(lastTouch.radiusX, lastTouch.radiusY));
                }
                touched = false;
                touchMoved = false;
            }, touchCancelHandler = () => {
                if (container.destroyed) {
                    return;
                }
                touched = false;
                touchMoved = false;
            };
            let touched = false, touchMoved = false;
            this.#clickHandlers.set(clickEvent, clickHandler);
            this.#clickHandlers.set(touchStartEvent, touchStartHandler);
            this.#clickHandlers.set(touchMoveEvent, touchMoveHandler);
            this.#clickHandlers.set(touchEndEvent, touchEndHandler);
            this.#clickHandlers.set(touchCancelEvent, touchCancelHandler);
            for (const [key, handler] of this.#clickHandlers) {
                el.addEventListener(key, handler);
            }
        }
        addListeners() {
            this.#eventListeners.addListeners();
        }
        clearClickHandlers() {
            const container = this.#container, interactivityData = this.interactivityData;
            if (container.destroyed) {
                return;
            }
            for (const [key, handler] of this.#clickHandlers) {
                interactivityData.element?.removeEventListener(key, handler);
            }
            this.#clickHandlers.clear();
        }
        externalInteract(delta) {
            for (const interactor of this.#externalInteractors) {
                const interactivityData = this.interactivityData;
                if (interactor.isEnabled(interactivityData)) {
                    interactor.interact(interactivityData, delta);
                }
            }
        }
        handleClickMode(mode) {
            if (this.#container.destroyed) {
                return;
            }
            const interactivityData = this.interactivityData;
            for (const interactor of this.#externalInteractors) {
                interactor.handleClickMode?.(mode, interactivityData);
            }
        }
        init() {
            this.#eventListeners.init();
            for (const interactor of this.interactors) {
                switch (interactor.type) {
                    case exports.InteractorType.external:
                        this.#externalInteractors.push(interactor);
                        break;
                    case exports.InteractorType.particles:
                        this.#particleInteractors.push(interactor);
                        break;
                }
                interactor.init();
            }
        }
        async initInteractors() {
            const pluginManager = this.#pluginManager;
            if (!pluginManager.initializers.interactors) {
                return;
            }
            this.interactors = await engine.getItemsFromInitializer(this.#container, pluginManager.initializers.interactors);
            this.#externalInteractors = [];
            this.#particleInteractors = [];
        }
        particlesInteract(particle, delta) {
            const interactivityData = this.interactivityData;
            for (const interactor of this.#externalInteractors) {
                interactor.clear(particle, delta);
            }
            for (const interactor of this.#particleInteractors) {
                if (interactor.isEnabled(particle, interactivityData)) {
                    interactor.interact(particle, interactivityData, delta);
                }
            }
        }
        removeListeners() {
            this.#eventListeners.removeListeners();
        }
        reset(particle) {
            const interactivityData = this.interactivityData;
            for (const interactor of this.#externalInteractors) {
                if (interactor.isEnabled(interactivityData)) {
                    interactor.reset(interactivityData, particle);
                }
            }
            for (const interactor of this.#particleInteractors) {
                if (interactor.isEnabled(particle, interactivityData)) {
                    interactor.reset(interactivityData, particle);
                }
            }
        }
        startObserving() {
            const interactivityData = this.interactivityData;
            if (interactivityData.element instanceof HTMLElement && this.#intersectionObserver) {
                this.#intersectionObserver.observe(interactivityData.element);
            }
        }
        stopObserving() {
            const interactivityData = this.interactivityData;
            if (interactivityData.element instanceof HTMLElement && this.#intersectionObserver) {
                this.#intersectionObserver.unobserve(interactivityData.element);
            }
        }
        updateMaxDistance() {
            let maxTotalDistance = 0;
            for (const interactor of this.interactors) {
                if (interactor.maxDistance > maxTotalDistance) {
                    maxTotalDistance = interactor.maxDistance;
                }
            }
            const container = this.#container;
            container.particles.grid.cellSize = maxTotalDistance * container.retina.pixelRatio;
        }
        #intersectionManager(entries) {
            const container = this.#container;
            if (container.destroyed || !container.actualOptions.pauseOnOutsideViewport) {
                return;
            }
            for (const entry of entries) {
                if (entry.target !== this.interactivityData.element) {
                    continue;
                }
                if (entry.isIntersecting) {
                    container.play();
                }
                else {
                    container.pause();
                }
            }
        }
    }

    class InteractivityPluginInstance {
        #container;
        constructor(pluginManager, container) {
            container.addClickHandler = (callback) => {
                container.interactionManager?.addClickHandler(callback);
            };
            container.interactionManager = new InteractionManager(pluginManager, container);
            this.#container = container;
        }
        addClickHandler(callback) {
            this.#container.interactionManager?.addClickHandler(callback);
        }
        clearClickHandlers() {
            this.#container.interactionManager?.clearClickHandlers();
        }
        destroy() {
            this.clearClickHandlers();
        }
        particleCreated(particle) {
            const interactivityParticle = particle, container = this.#container, interactivity = new Interactivity(container);
            interactivity.load(container.actualOptions.interactivity);
            interactivity.load(interactivityParticle.options.interactivity);
            interactivityParticle.interactivity = interactivity;
        }
        particleReset(particle) {
            this.#container.interactionManager?.reset(particle);
        }
        postParticleUpdate(particle, delta) {
            this.#container.interactionManager?.particlesInteract(particle, delta);
        }
        postUpdate(delta) {
            const container = this.#container;
            container.interactionManager?.externalInteract(delta);
            container.interactionManager?.updateMaxDistance();
        }
        async preInit() {
            const container = this.#container;
            await container.interactionManager?.initInteractors();
            container.interactionManager?.init();
        }
        async redrawInit() {
            const container = this.#container;
            await container.interactionManager?.initInteractors();
            container.interactionManager?.init();
        }
        start() {
            const container = this.#container;
            container.interactionManager?.addListeners();
            container.interactionManager?.startObserving();
            return Promise.resolve();
        }
        stop() {
            this.#container.interactionManager?.removeListeners();
            this.#container.interactionManager?.stopObserving();
        }
    }

    var InteractivityPluginInstance$1 = /*#__PURE__*/Object.freeze({
        __proto__: null,
        InteractivityPluginInstance: InteractivityPluginInstance
    });

    exports.DivEvent = DivEvent;
    exports.ExternalInteractorBase = ExternalInteractorBase;
    exports.Modes = Modes;
    exports.ParticlesInteractorBase = ParticlesInteractorBase;
    exports.clickEvent = clickEvent;
    exports.divMode = divMode;
    exports.divModeExecute = divModeExecute;
    exports.ensureInteractivityPluginLoaded = ensureInteractivityPluginLoaded;
    exports.isDivModeEnabled = isDivModeEnabled;
    exports.loadInteractivityPlugin = loadInteractivityPlugin;
    exports.mouseDownEvent = mouseDownEvent;
    exports.mouseLeaveEvent = mouseLeaveEvent;
    exports.mouseMoveEvent = mouseMoveEvent;
    exports.mouseUpEvent = mouseUpEvent;
    exports.singleDivModeExecute = singleDivModeExecute;
    exports.touchCancelEvent = touchCancelEvent;
    exports.touchEndEvent = touchEndEvent;
    exports.touchMoveEvent = touchMoveEvent;
    exports.touchStartEvent = touchStartEvent;

})(g.__tsParticlesInternals.plugins.interactivity = g.__tsParticlesInternals.plugins.interactivity || {}, g.__tsParticlesInternals.engine);
})(typeof globalThis !== "undefined" ? globalThis : typeof window !== "undefined" ? window : self);

Object.assign(globalThis.window || globalThis, { loadInteractivityPlugin: (globalThis.__tsParticlesInternals.plugins.interactivity || {}).loadInteractivityPlugin });
