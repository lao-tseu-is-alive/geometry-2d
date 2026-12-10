import {describe, test, expect} from "bun:test";
import { Angle, type AngleType } from "../packages/geom-2d-core";

const A0 = new Angle(0)
describe('Angle module', () => {
    test("rejects non-finite values without changing an existing angle", () => {
        const angle = Angle.fromGradians(100);
        for (const value of [NaN, Infinity, -Infinity]) {
            expect(() => Angle.fromRadians(value)).toThrow(RangeError);
            expect(() => { angle.angle = value; }).toThrow(RangeError);
            expect(() => angle.add(value, "gradians")).toThrow(RangeError);
            expect(() => angle.add(value, "degrees")).toThrow(RangeError);
            expect(angle.angle).toBe(100);
        }
    });

    test("rejects unsupported units passed at runtime", () => {
        expect(() => new Angle(90, "turns" as AngleType)).toThrow(RangeError);
    });

    describe('Angle constructor', () => {
        test('constructor with default parameters should should have angle = 0', () => {
            expect(A0.toDegrees()).toBe(0);
            expect(A0.toRadians()).toBe(0);
            expect(A0.type).toBe('degrees');
            expect(A0.angle).toBe(0);
        });
        test('constructor with 90 degrees should work', () => {
            const A1 = new Angle(90, "degrees")
            expect(A1.toDegrees()).toBe(90);
            expect(A1.toRadians()).toBe(Math.PI / 2);
            expect(A1.type).toBe('degrees');
            expect(A1.angle).toBe(90);
        });
        test("constructor with radians and PI/2 should return 90 deg", () => {
            const A1 = new Angle(Math.PI / 2, "radians")
            expect(A1.toDegrees()).toBe(90);
            expect(A1.toRadians()).toBe(Math.PI / 2);
            expect(A1.type).toBe('radians');
            expect(A1.angle).toBe(Math.PI / 2);
        });
    })

    describe('Angle normalization', () => {
        const A1 = Angle.fromDegrees(450)
        const A2 = new Angle(-450, 'degrees')
        test('angle 450 degrees should be normalized to 90 degrees', () => {
            expect(A1.toDegrees()).toBe(90);
            expect(A1.toRadians()).toBe(Math.PI / 2);
            expect(A1.type).toBe('degrees');
            expect(A1.angle).toBe(90);
        });
        test('angle -450 degrees should be normalized to 270 degrees', () => {
            expect(A2.toDegrees()).toBe(270);
            expect(A2.toRadians()).toBe(3 * Math.PI / 2);
            expect(A2.type).toBe('degrees');
            expect(A2.angle).toBe(270);
        });
    })
    describe('Angle.fromRadians', () => {
        const A1 = Angle.fromRadians(Math.PI / 2)
        test('angle PI/2 radians should be normalized to 90 degrees', () => {
            expect(A1.toDegrees()).toBe(90);
            expect(A1.toRadians()).toBe(Math.PI / 2);
            expect(A1.type).toBe('radians');
            expect(A1.angle).toBe(Math.PI / 2);
        });
        const A2 = Angle.fromRadians(0)
        test('angle 0 radians should be normalized to 0 degrees', () => {
            expect(A2.toDegrees()).toBe(0);
            expect(A2.toRadians()).toBe(0);
            expect(A2.type).toBe('radians');
            expect(A2.angle).toBe(0);
        });
    })

    describe('Angle.fromDegrees', () => {
        const A1 = Angle.fromDegrees(90)
        test('from 90 degrees should work', () => {
            expect(A1.toDegrees()).toBe(90);
            expect(A1.toRadians()).toBe(Math.PI / 2);
            expect(A1.type).toBe('degrees');
            expect(A1.angle).toBe(90);
        });
        const A2 = Angle.fromDegrees(0)
        test('from 0 degrees should work', () => {
            expect(A2.toDegrees()).toBe(0);
            expect(A2.toRadians()).toBe(0);
            expect(A2.type).toBe('degrees');
            expect(A2.angle).toBe(0);
        });
    })

    describe('Angle setters', () => {
        const A1 = new Angle(0)
        A1.angle = 450
        test('setting angle to 450 degrees should be normalized to 90 degrees', () => {
            expect(A1.toDegrees()).toBe(90);
            expect(A1.toRadians()).toBe(Math.PI / 2);
            expect(A1.type).toBe('degrees');
            expect(A1.angle).toBe(90);
        });
        const A2 = new Angle(Math.PI, 'radians')
        A2.angle = 3 * Math.PI
        test('setting angle to 3PI radians should be normalized to PI radians', () => {
            expect(A2.toDegrees()).toBe(180);
            expect(A2.toRadians()).toBe(Math.PI);
            expect(A2.type).toBe('radians');
            expect(A2.angle).toBe(Math.PI);
        });
    })
    describe('Angle add', ()=>{
        const A0 = new Angle(0, "radians")
        const AD = new Angle(0, "degrees")
        test('adding Pi to radians angle radian should return angle Pi radians', ()=>{
            const A1=A0.add(Math.PI, "radians")
            expect(A1.angle).toBe(Math.PI)
            expect(A1.type).toBe("radians")
        })
        test('adding 180 degrees to radians angle should return angle Pi radians', ()=>{
            const A1=A0.add(180, "degrees")
            expect(A1.angle).toBe(Math.PI)
            expect(A1.type).toBe("radians")
        })
        test('adding Pi radian to degrees angle should return 180 degrees angle', ()=>{
            const A1=AD.add(Math.PI, "radians")
            expect(A1.angle).toBeCloseTo(180)
            expect(A1.type).toBe("degrees")
        })
        test('adding 180 degrees to degrees angle should return 180 degrees angle', ()=>{
            const A1=AD.add(180, "degrees")
            expect(A1.angle).toBeCloseTo(180)
            expect(A1.type).toBe("degrees")
        })
    })
    describe('Angle.fromGradians', () => {
        const A1 = Angle.fromGradians(100)
        test('from 100 gradians should work', () => {
            expect(A1.toDegrees()).toBe(90);
            expect(A1.toRadians()).toBe(Math.PI / 2);
            expect(A1.toGradians()).toBe(100);
            expect(A1.type).toBe('gradians');
            expect(A1.angle).toBe(100);
        });
        const A2 = Angle.fromGradians(0)
        test('from 0 gradians should work', () => {
            expect(A2.toDegrees()).toBe(0);
            expect(A2.toRadians()).toBe(0);
            expect(A2.toGradians()).toBe(0);
            expect(A2.type).toBe('gradians');
            expect(A2.angle).toBe(0);
        });
    })

    describe('Angle normalization (gradians)', () => {
        const A1 = Angle.fromGradians(500)
        const A2 = new Angle(-500, 'gradians')
        test('angle 500 gradians should be normalized to 100 gradians', () => {
            expect(A1.toGradians()).toBe(100);
            expect(A1.toDegrees()).toBe(90);
            expect(A1.type).toBe('gradians');
            expect(A1.angle).toBe(100);
        });
        test('angle -500 gradians should be normalized to 300 gradians', () => {
            expect(A2.toGradians()).toBe(300);
            expect(A2.toDegrees()).toBe(270);
            expect(A2.type).toBe('gradians');
            expect(A2.angle).toBe(300);
        });
    })

    describe('Angle add (gradians)', ()=>{
        const A0 = new Angle(0, "gradians")
        test('adding 90 degrees to gradians angle should return 100 gradians angle', ()=>{
            const A1=A0.add(90, "degrees")
            expect(A1.angle).toBe(100)
            expect(A1.type).toBe("gradians")
        })
        test('adding PI/2 radians to gradians angle should return 100 gradians angle', ()=>{
            const A1=A0.add(Math.PI / 2, "radians")
            expect(A1.angle).toBe(100)
            expect(A1.type).toBe("gradians")
        })
        const AD = new Angle(0, "degrees")
        test('adding 100 gradians to degrees angle should return 90 degrees angle', ()=>{
            const A1=AD.add(100, "gradians")
            expect(A1.angle).toBeCloseTo(90)
            expect(A1.type).toBe("degrees")
        })
    })

})
