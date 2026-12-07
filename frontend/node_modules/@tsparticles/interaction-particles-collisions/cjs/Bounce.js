"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.bounce = bounce;
const engine_1 = require("@tsparticles/engine");
const energyCorrectionMinRatio = 1e-6, energyDriftThreshold = 1e-4, correctionFactorNeutral = 1, fixBounceSpeed = (p) => {
    if (!p.options.collisions) {
        return;
    }
    p.collisionMaxSpeed ??= (0, engine_1.getRangeValue)(p.options.collisions.maxSpeed);
    const maxSpeed = p.collisionMaxSpeed;
    if (p.velocity.getLengthSq() > maxSpeed * Math.abs(maxSpeed)) {
        p.velocity.length = maxSpeed;
    }
};
function bounce(p1, p2) {
    const m1 = p1.getMass(), m2 = p2.getMass(), keBefore = m1 * p1.velocity.getLengthSq() + m2 * p2.velocity.getLengthSq();
    (0, engine_1.circleBounce)((0, engine_1.circleBounceDataFromParticle)(p1), (0, engine_1.circleBounceDataFromParticle)(p2));
    const speed1SqAfter = p1.velocity.getLengthSq(), speed2SqAfter = p2.velocity.getLengthSq(), keAfter = m1 * speed1SqAfter + m2 * speed2SqAfter;
    if (keAfter > keBefore * energyCorrectionMinRatio) {
        const correctionFactor = Math.sqrt(keBefore / keAfter);
        if (Math.abs(correctionFactor - correctionFactorNeutral) > energyDriftThreshold) {
            p1.velocity.length = Math.sqrt(speed1SqAfter) * correctionFactor;
            p2.velocity.length = Math.sqrt(speed2SqAfter) * correctionFactor;
        }
    }
    fixBounceSpeed(p1);
    fixBounceSpeed(p2);
}
