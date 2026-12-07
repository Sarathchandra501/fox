"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.Vector = exports.Vector3d = void 0;
const Constants_js_1 = require("./Constants.js");
function getZ(source) {
    return "z" in source ? source.z : Constants_js_1.originPoint.z;
}
class Vector3d {
    x;
    y;
    z;
    constructor(x = Constants_js_1.originPoint.x, y = Constants_js_1.originPoint.y, z = Constants_js_1.originPoint.z) {
        this.x = x;
        this.y = y;
        this.z = z;
    }
    static get origin() {
        return Vector3d.create(Constants_js_1.originPoint.x, Constants_js_1.originPoint.y, Constants_js_1.originPoint.z);
    }
    get angle() {
        return Math.atan2(this.y, this.x);
    }
    set angle(angle) {
        this.#updateFromAngle(angle, this.length);
    }
    get length() {
        return Math.sqrt(this.getLengthSq());
    }
    set length(length) {
        this.#updateFromAngle(this.angle, length);
    }
    static clone(source) {
        return Vector3d.create(source.x, source.y, getZ(source));
    }
    static create(x, y, z) {
        if (typeof x === "number") {
            return new Vector3d(x, y ?? Constants_js_1.originPoint.y, z ?? Constants_js_1.originPoint.z);
        }
        return new Vector3d(x.x, x.y, getZ(x));
    }
    add(v) {
        return Vector3d.create(this.x + v.x, this.y + v.y, this.z + getZ(v));
    }
    addTo(v) {
        this.x += v.x;
        this.y += v.y;
        this.z += getZ(v);
    }
    copy() {
        return Vector3d.clone(this);
    }
    div(n) {
        return Vector3d.create(this.x / n, this.y / n, this.z / n);
    }
    getLengthSq() {
        return this.x * this.x + this.y * this.y;
    }
    mult(n) {
        return Vector3d.create(this.x * n, this.y * n, this.z * n);
    }
    multTo(n) {
        this.x *= n;
        this.y *= n;
        this.z *= n;
    }
    normalize() {
        const length = this.length;
        if (length !== Constants_js_1.none) {
            this.multTo(Constants_js_1.inverseFactorNumerator / length);
        }
    }
    rotate(angle) {
        return Vector3d.create(this.x * Math.cos(angle) - this.y * Math.sin(angle), this.x * Math.sin(angle) + this.y * Math.cos(angle), Constants_js_1.originPoint.z);
    }
    setTo(c) {
        this.x = c.x;
        this.y = c.y;
        this.z = getZ(c);
    }
    sub(v) {
        return Vector3d.create(this.x - v.x, this.y - v.y, this.z - getZ(v));
    }
    subFrom(v) {
        this.x -= v.x;
        this.y -= v.y;
        this.z -= getZ(v);
    }
    #updateFromAngle(angle, length) {
        this.x = Math.cos(angle) * length;
        this.y = Math.sin(angle) * length;
    }
}
exports.Vector3d = Vector3d;
class Vector extends Vector3d {
    constructor(x = Constants_js_1.originPoint.x, y = Constants_js_1.originPoint.y) {
        super(x, y, Constants_js_1.originPoint.z);
    }
    static get origin() {
        return Vector.create(Constants_js_1.originPoint.x, Constants_js_1.originPoint.y);
    }
    static clone(source) {
        return Vector.create(source.x, source.y);
    }
    static create(x, y) {
        if (typeof x === "number") {
            return new Vector(x, y ?? Constants_js_1.originPoint.y);
        }
        return new Vector(x.x, x.y);
    }
}
exports.Vector = Vector;
