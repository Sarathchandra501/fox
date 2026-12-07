"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.bounce = bounce;
const engine_1 = require("@tsparticles/engine");
const boundsMin = 0;
const bounceAxisConfigs = {
    [engine_1.OutModeDirection.left]: {
        axis: "x",
        canvas: "width",
        bounce: "horizontal",
        negativeEdge: "right",
        positiveEdge: "left",
        negative: true,
    },
    [engine_1.OutModeDirection.right]: {
        axis: "x",
        canvas: "width",
        bounce: "horizontal",
        negativeEdge: "right",
        positiveEdge: "left",
        negative: false,
    },
    [engine_1.OutModeDirection.top]: {
        axis: "y",
        canvas: "height",
        bounce: "vertical",
        negativeEdge: "bottom",
        positiveEdge: "top",
        negative: true,
    },
    [engine_1.OutModeDirection.bottom]: {
        axis: "y",
        canvas: "height",
        bounce: "vertical",
        negativeEdge: "bottom",
        positiveEdge: "top",
        negative: false,
    },
};
function bounce(data) {
    if ((data.outMode !== engine_1.OutMode.bounce && data.outMode !== engine_1.OutMode.split) || !(data.direction in bounceAxisConfigs)) {
        return;
    }
    const config = bounceAxisConfigs[data.direction], bounds = data.bounds, canvasDim = data.canvasSize[config.canvas], position = data.particle.position, velocity = data.particle.velocity[config.axis];
    if (config.negative && bounds[config.negativeEdge] < boundsMin) {
        position[config.axis] = data.size + data.offset[config.axis];
    }
    else if (!config.negative && bounds[config.positiveEdge] > canvasDim) {
        position[config.axis] = canvasDim - data.size - data.offset[config.axis];
    }
    if (data.outOfCanvas &&
        ((config.negative && velocity < engine_1.minVelocity) || (!config.negative && velocity > engine_1.minVelocity))) {
        data.particle.velocity[config.axis] *= -(0, engine_1.getRangeValue)(data.particle.options.bounce[config.bounce].value);
    }
    else {
        return;
    }
    const minPos = data.offset[config.axis] + data.size;
    position[config.axis] = config.negative ? minPos : canvasDim - minPos;
    if (data.outMode === engine_1.OutMode.split) {
        data.particle.destroy();
    }
}
