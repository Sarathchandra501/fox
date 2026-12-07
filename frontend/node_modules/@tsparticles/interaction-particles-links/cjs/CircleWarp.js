"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.CircleWarp = void 0;
const engine_1 = require("@tsparticles/engine");
class CircleWarp extends engine_1.Circle {
    #canvasSize;
    constructor(x, y, radius, canvasSize) {
        super(x, y, radius);
        this.#canvasSize = canvasSize;
    }
    contains(point) {
        const center = this.position, dx = point.x - center.x, dy = point.y - center.y, dxSq = dx * dx, dySq = dy * dy, radiusSq = this.radius * this.radius;
        if (dxSq + dySq <= radiusSq) {
            return true;
        }
        const { width, height } = this.#canvasSize, left = point.x - width - center.x, right = point.x + width - center.x, top = point.y - height - center.y, bottom = point.y + height - center.y;
        return Math.min(dxSq, left * left, right * right) + Math.min(dySq, top * top, bottom * bottom) <= radiusSq;
    }
    intersects(range) {
        if (super.intersects(range)) {
            return true;
        }
        const { width, height } = this.#canvasSize, pos = range.position, shifts = [
            { x: -width, y: 0 },
            { x: width, y: 0 },
            { x: 0, y: -height },
            { x: 0, y: height },
            { x: -width, y: -height },
            { x: width, y: height },
            { x: -width, y: height },
            { x: width, y: -height },
        ];
        for (const shift of shifts) {
            const shiftedPos = { x: pos.x + shift.x, y: pos.y + shift.y };
            let shiftedRange;
            if (range instanceof engine_1.Circle) {
                shiftedRange = new engine_1.Circle(shiftedPos.x, shiftedPos.y, range.radius);
            }
            else {
                const rect = range;
                shiftedRange = new engine_1.Rectangle(shiftedPos.x, shiftedPos.y, rect.size.width, rect.size.height);
            }
            if (super.intersects(shiftedRange)) {
                return true;
            }
        }
        return false;
    }
    query(grid) {
        const { x, y } = this.position, { width, height } = this.#canvasSize, radius = this.radius, crossesLeft = x - radius <= engine_1.originPoint.x, crossesRight = x + radius >= width, crossesTop = y - radius <= engine_1.originPoint.y, crossesBottom = y + radius >= height;
        if (!crossesLeft && !crossesRight && !crossesTop && !crossesBottom) {
            return grid.query(this);
        }
        const xShifts = [engine_1.originPoint.x], yShifts = [engine_1.originPoint.y];
        if (crossesLeft) {
            xShifts.push(width);
        }
        if (crossesRight) {
            xShifts.push(-width);
        }
        if (crossesTop) {
            yShifts.push(height);
        }
        if (crossesBottom) {
            yShifts.push(-height);
        }
        const particles = new Set();
        for (const dx of xShifts) {
            for (const dy of yShifts) {
                for (const particle of grid.queryCircle({ x: x + dx, y: y + dy }, radius)) {
                    particles.add(particle);
                }
            }
        }
        return [...particles];
    }
}
exports.CircleWarp = CircleWarp;
