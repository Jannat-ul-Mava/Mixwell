declare module 'spectral.js' {
  export class Color {
    constructor(input: string | number[]);
    sRGB: number[];
    toString(options?: { format?: 'hex' | 'rgb'; method?: string }): string;
  }
  export function mix(...entries: [Color, number][]): Color;
}
