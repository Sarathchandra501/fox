"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.Retina = void 0;
const Constants_js_1 = require("./Utils/Constants.js");
const MathUtils_js_1 = require("../Utils/MathUtils.js");
class Retina {
    pixelRatio;
    reduceFactor;
    #container;
    constructor(container) {
        this.#container = container;
        this.pixelRatio = Constants_js_1.defaultRatio;
        this.reduceFactor = Constants_js_1.defaultReduceFactor;
    }
    init() {
        const container = this.#container, options = container.actualOptions;
        this.pixelRatio = options.detectRetina ? devicePixelRatio : Constants_js_1.defaultRatio;
        this.reduceFactor = Constants_js_1.defaultReduceFactor;
        const ratio = this.pixelRatio, canvas = container.canvas, element = canvas.domElement;
        if (element) {
            canvas.size.width = element.offsetWidth * ratio;
            canvas.size.height = element.offsetHeight * ratio;
        }
    }
    initParticle(particle) {
        const options = particle.options, ratio = this.pixelRatio, moveOptions = options.move, moveDistance = moveOptions.distance, props = particle.retina;
        props.maxSpeed = (0, MathUtils_js_1.getRangeValue)(moveOptions.gravity.maxSpeed) * ratio;
        props.moveDrift = (0, MathUtils_js_1.getRangeValue)(moveOptions.drift) * ratio;
        props.moveSpeed = (0, MathUtils_js_1.getRangeValue)(moveOptions.speed) * ratio;
        const maxDistance = props.maxDistance;
        maxDistance.horizontal = moveDistance.horizontal === undefined ? undefined : moveDistance.horizontal * ratio;
        maxDistance.vertical = moveDistance.vertical === undefined ? undefined : moveDistance.vertical * ratio;
    }
}
exports.Retina = Retina;
