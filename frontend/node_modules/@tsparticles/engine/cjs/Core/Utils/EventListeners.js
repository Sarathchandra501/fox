"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.EventListeners = void 0;
const Utils_js_1 = require("../../Utils/Utils.js");
const Constants_js_1 = require("./Constants.js");
class EventListeners {
    #container;
    #handlers;
    #resizeObserver;
    #resizeTimeout;
    constructor(container) {
        this.#container = container;
        this.#handlers = {
            visibilityChange: () => {
                this.#handleVisibilityChange();
            },
            resize: () => {
                this.#handleWindowResize();
            },
        };
    }
    addListeners() {
        this.#manageListeners(true);
    }
    removeListeners() {
        if (this.#resizeTimeout !== undefined) {
            clearTimeout(this.#resizeTimeout);
            this.#resizeTimeout = undefined;
        }
        this.#manageListeners(false);
    }
    #handleVisibilityChange() {
        const container = this.#container, options = container.actualOptions;
        if (!options.pauseOnBlur) {
            return;
        }
        if ((0, Utils_js_1.safeDocument)().hidden) {
            container.pageHidden = true;
            container.pause();
        }
        else {
            container.pageHidden = false;
            if (container.animationStatus) {
                container.play(true);
            }
            else {
                container.draw(true);
            }
        }
    }
    #handleWindowResize() {
        if (this.#resizeTimeout) {
            clearTimeout(this.#resizeTimeout);
            this.#resizeTimeout = undefined;
        }
        const handleResize = async () => {
            await this.#container.canvas.windowResize();
        };
        this.#resizeTimeout = setTimeout(() => void handleResize(), this.#container.actualOptions.resize.delay * Constants_js_1.millisecondsToSeconds);
    }
    #manageListeners(add) {
        const handlers = this.#handlers;
        this.#manageResize(add);
        if (typeof document !== "undefined") {
            (0, Utils_js_1.manageListener)(document, Constants_js_1.visibilityChangeEvent, handlers.visibilityChange, add, false);
        }
    }
    #manageResize(add) {
        const handlers = this.#handlers, container = this.#container, options = container.actualOptions;
        if (!options.resize.enable) {
            return;
        }
        if (typeof ResizeObserver === "undefined") {
            (0, Utils_js_1.manageListener)(globalThis, Constants_js_1.resizeEvent, handlers.resize, add);
            return;
        }
        const canvasEl = container.canvas.domElement;
        if (this.#resizeObserver && !add) {
            if (canvasEl) {
                this.#resizeObserver.unobserve(canvasEl);
            }
            this.#resizeObserver.disconnect();
            this.#resizeObserver = undefined;
        }
        else if (!this.#resizeObserver && add && canvasEl) {
            this.#resizeObserver = new ResizeObserver((entries) => {
                const res = entries.some(e => e.target === canvasEl);
                if (!res) {
                    return;
                }
                this.#handleWindowResize();
            });
            this.#resizeObserver.observe(canvasEl);
        }
    }
}
exports.EventListeners = EventListeners;
