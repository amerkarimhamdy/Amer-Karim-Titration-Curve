# Amer Karim · Titration Curve

The pH as base goes in, the equivalence volume, the buffer half-way point, and the difference between a strong and a weak acid. In Arabic.

**Live:** https://amerkarimhamdy.github.io/Amer-Karim-Titration-Curve/

## What it does

1. **The equivalence point.** The acid moles and the volume of base that matches them: 25 mL of 0.1 M acid takes 25 mL of 0.1 M base, and 12.5 mL if the base is twice as strong.
2. **The pH at any volume.** For a strong acid the leftover acid sets the pH, the equivalence point is exactly 7 and past it the excess base takes over. For a weak acid the page uses the buffer equation before the equivalence point, the salt hydrolysis at it and the excess base after it, so the equivalence point comes out basic: about 8.7 for a pKa of 4.76.
3. **The shape.** Seven points across the titration as a table, with the region named at each. The weak curve is flatter near the half-way point, which is the fact the page exists to show, and at half the equivalence volume the pH equals the pKa.

Concentrations and volumes of zero or below, a negative added volume, and a pKa outside 0 to 14 are refused in Arabic.

## The library

`lib.js` is a UMD module: the page loads it with a `<script>` tag and the tests import the same file.

```js
Titration.equivalenceVolume(0.1, 25, 0.1).volumeMl  // 25 mL
Titration.pH(0.1, 25, 0.1, 25, false).pH            // 7 at the equivalence point
Titration.pH(0.1, 25, 0.1, 12.5, true, 4.76).pH     // 4.76, the pKa
```

## Tests

```bash
npm test
```

Thirteen tests with the built-in `node:test` runner: the 25 mL equivalence volume, a stronger base needing less, the strong acid starting at 1 and reaching 7, the 1.48 half-way point, the base taking over past the end, the weak acid starting higher, the pH equalling the pKa at half-way, the basic equivalence point at 8.73, the seven-point curve rising, the weak curve being flatter, six refusals with their Arabic messages, the library in a bare `vm` context, and the page loading that same library without taking logs itself.

CI runs the suite on Node 18, 20 and 22 on every push.

MIT © Amer Karim
