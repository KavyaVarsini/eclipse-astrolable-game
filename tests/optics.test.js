import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { rotateMirror, traceOpticalNetwork } from '../src/engine/optics.js';

describe('Optical Mirror & Light Ray Reflection', () => {
  it('reflects horizontal beam 90 degrees upward off a 135-degree mirror into aperture', () => {
    const emitters = [{ id: 'e1', x: 100, y: 300, angleDeg: 0, color: '#38e8ff', active: true }];
    const mirrors = [{ id: 'm1', x: 300, y: 300, angleDeg: 135, halfLength: 28, rotatable: true }];
    const apertures = [{ id: 'ap1', x: 300, y: 120, radius: 20, requiredColor: '#38e8ff' }];

    const res = traceOpticalNetwork(emitters, mirrors, apertures, []);
    assert.equal(res.segments.length, 2);
    assert.equal(res.activatedApertureIds.has('ap1'), true);
    assert.equal(apertures[0].activated, true);
  });

  it('chains two mirrors to redirect beam down then right, and blocks when misaligned', () => {
    const emitters = [{ id: 'e1', x: 100, y: 100, angleDeg: 0, color: '#38e8ff', active: true }];
    const mirrors = [
      { id: 'm1', x: 300, y: 100, angleDeg: 45, halfLength: 28, rotatable: true },
      { id: 'm2', x: 300, y: 300, angleDeg: 45, halfLength: 28, rotatable: true },
    ];
    const apertures = [{ id: 'ap1', x: 500, y: 300, radius: 20, requiredColor: '#38e8ff' }];

    let res = traceOpticalNetwork(emitters, mirrors, apertures, []);
    assert.equal(res.activatedApertureIds.has('ap1'), true);

    // Rotate m2 off-angle -> aperture should deactivate
    rotateMirror(mirrors[1], 25);
    res = traceOpticalNetwork(emitters, mirrors, apertures, []);
    assert.equal(res.activatedApertureIds.has('ap1'), false);
  });

  it('stops ray when occluded by a solid blocker', () => {
    const emitters = [{ id: 'e1', x: 100, y: 100, angleDeg: 0, color: '#38e8ff', active: true }];
    const apertures = [{ id: 'ap1', x: 400, y: 100, radius: 20, requiredColor: '#38e8ff' }];
    const blockers = [{ x: 240, y: 60, w: 30, h: 80 }];

    const res = traceOpticalNetwork(emitters, [], apertures, blockers);
    assert.equal(res.activatedApertureIds.has('ap1'), false);
    assert.equal(Math.round(res.segments[0].x2), 240);
  });
});
