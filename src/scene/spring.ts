/** A damped spring. Everything that reacts to a finger moves through one, so it always settles smoothly. */
export class Spring {
  value: number;
  velocity = 0;
  target: number;
  private readonly stiffness: number;
  private readonly damping: number;

  constructor(value = 0, stiffness = 170, damping = 18) {
    this.value = value;
    this.target = value;
    this.stiffness = stiffness;
    this.damping = damping;
  }

  /** Gives it a push without moving where it wants to rest. */
  kick(velocity: number): void {
    this.velocity += velocity;
  }

  snap(value: number): void {
    this.value = value;
    this.target = value;
    this.velocity = 0;
  }

  /** Returns true while it is still moving. */
  step(seconds: number): boolean {
    // Small fixed steps keep it stable when a frame takes long.
    const steps = Math.max(1, Math.ceil(seconds / 0.008));
    const dt = seconds / steps;
    for (let i = 0; i < steps; i += 1) {
      const force = (this.target - this.value) * this.stiffness - this.velocity * this.damping;
      this.velocity += force * dt;
      this.value += this.velocity * dt;
    }
    if (Math.abs(this.target - this.value) < 0.0005 && Math.abs(this.velocity) < 0.005) {
      this.value = this.target;
      this.velocity = 0;
      return false;
    }
    return true;
  }
}
