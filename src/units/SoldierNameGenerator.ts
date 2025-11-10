import { SoldiersNamingConfig } from '../config/types';

export class SoldierNameGenerator {
  private firstNames: string[];
  private lastNames: string[];
  private pattern: string;
  private usedNames = new Set<string>();
  private rng: () => number;

  constructor(config: SoldiersNamingConfig, rng: () => number) {
    this.firstNames = config.firstNames;
    this.lastNames = config.lastNames;
    this.pattern = config.format.pattern;
    this.rng = rng;
  }

  private composeName(first: string, last: string): string {
    return this.pattern
      .replace('{first}', first)
      .replace('{last}', last);
  }

  nextName(): string {
    if (this.firstNames.length === 0 || this.lastNames.length === 0) {
      return 'Unnamed';
    }

    const maxAttempts = 20;
    for (let attempt = 0; attempt < maxAttempts; attempt++) {
      const first = this.firstNames[Math.floor(this.rng() * this.firstNames.length)];
      const last = this.lastNames[Math.floor(this.rng() * this.lastNames.length)];
      const name = this.composeName(first, last);

      if (!this.usedNames.has(name)) {
        this.usedNames.add(name);
        return name;
      }
    }

    // If we somehow exhaust combinations after 20 attempts, allow reuse
    const first = this.firstNames[Math.floor(this.rng() * this.firstNames.length)];
    const last = this.lastNames[Math.floor(this.rng() * this.lastNames.length)];
    return this.composeName(first, last);
  }
}
