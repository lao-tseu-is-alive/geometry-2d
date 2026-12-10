export type AngleType = "radians" | "degrees" | "gradians";

const fullTurn: Record<AngleType, number> = {
  degrees: 360,
  radians: 2 * Math.PI,
  gradians: 400,
};

function normalizeAngle(value: number, type: AngleType): number {
  if (!Number.isFinite(value)) {
    throw new RangeError("Angle value must be finite");
  }
  const period = fullTurn[type];
  if (!Number.isFinite(period)) {
    throw new RangeError("Unsupported angle unit");
  }
  const remainder = value % period;
  return remainder < 0 ? remainder + period : remainder;
}

export default class Angle {
  private _angle: number;
  private readonly _type: AngleType;

  /** @throws RangeError if the value is non-finite or the unit is unsupported. */
  constructor(value: number, type: AngleType = "degrees") {
    this._type = type;
    this._angle = normalizeAngle(value, type);
  }

  toRadians(): number {
    if (this.type === "radians") return this.angle;
    if (this.type === "gradians") return (this.angle * Math.PI) / 200;
    return (this.angle * Math.PI) / 180;
  }

  toDegrees(): number {
    if (this.type === "degrees") return this.angle;
    if (this.type === "gradians") return (this.angle * 360) / 400;
    return (this.angle * 180) / Math.PI;
  }

  toGradians(): number {
    if (this.type === "gradians") return this.angle;
    if (this.type === "degrees") return (this.angle * 400) / 360;
    return (this.angle * 200) / Math.PI;
  }

  /** @throws RangeError if the value is non-finite. The current angle is preserved. */
  set angle(value: number) {
    this._angle = normalizeAngle(value, this.type);
  }

  get angle(): number {
    return this._angle;
  }

  get type(): AngleType {
    return this._type;
  }

  normalize(): void {
    this._angle = normalizeAngle(this._angle, this.type);
  }

  add(angleValue: number, typeAngle: AngleType = "degrees"): Angle {
    if (typeAngle === this.type) {
      return new Angle(this.angle + angleValue, this.type);
    }
    const tempAngle = new Angle(angleValue, typeAngle);
    if (this.type === "degrees") {
      return new Angle(this.angle + tempAngle.toDegrees(), this.type);
    } else if (this.type === "gradians") {
      return new Angle(this.angle + tempAngle.toGradians(), this.type);
    } else {
      return new Angle(this.angle + tempAngle.toRadians(), this.type);
    }
  }

  static fromRadians(value: number): Angle {
    return new Angle(value, "radians");
  }

  static fromDegrees(value: number): Angle {
    return new Angle(value, "degrees");
  }

  static fromGradians(value: number): Angle {
    return new Angle(value, "gradians");
  }
}
