/*
 * The titration curve: the pH as base goes in, the equivalence volume, the buffer half-way
 * point, and the difference between a strong and a weak acid.
 * Every number on the page comes from this file, and the tests run this file.
 * Amer Karim - MIT
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.Titration = factory();
  }
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  var KW = 1e-14;

  function fail(message) { throw new Error(message); }

  function positive(value, message) {
    var v = Number(value);
    if (!isFinite(v) || v <= 0) fail(message);
    return v;
  }

  function nonNegative(value, message) {
    var v = Number(value);
    if (!isFinite(v) || v < 0) fail(message);
    return v;
  }

  function setup(acidMolarity, acidVolumeMl, baseMolarity, pKa, weak) {
    var ca = positive(acidMolarity, 'تركيز الحمض لازم يكون أكبر من صفر');
    var va = positive(acidVolumeMl, 'حجم الحمض لازم يكون أكبر من صفر');
    var cb = positive(baseMolarity, 'تركيز القاعدة لازم يكون أكبر من صفر');
    var out = { ca: ca, va: va, cb: cb, weak: !!weak };
    if (weak) {
      var p = Number(pKa);
      if (!isFinite(p) || p < 0 || p > 14) fail('pKa لازم يكون بين صفر و14');
      out.pKa = p;
      out.ka = Math.pow(10, -p);
    }
    out.acidMoles = ca * va / 1000;
    out.equivalenceMl = out.acidMoles / cb * 1000;
    return out;
  }

  function equivalenceVolume(acidMolarity, acidVolumeMl, baseMolarity) {
    var s = setup(acidMolarity, acidVolumeMl, baseMolarity, 0, false);
    return { volumeMl: s.equivalenceMl, acidMoles: s.acidMoles };
  }

  /* The pH after a volume of base has gone in. */
  function pH(acidMolarity, acidVolumeMl, baseMolarity, addedMl, weak, pKa) {
    var s = setup(acidMolarity, acidVolumeMl, baseMolarity, pKa, weak);
    var vb = nonNegative(addedMl, 'الحجم المضاف مش ممكن يكون سالب');
    var baseMoles = s.cb * vb / 1000;
    var totalLitres = (s.va + vb) / 1000;
    var remaining = s.acidMoles - baseMoles;
    var value, region;

    if (!s.weak) {
      if (remaining > 1e-12) {
        value = -Math.log10(remaining / totalLitres);
        region = 'حمض زايد';
      } else if (Math.abs(remaining) <= 1e-12) {
        value = 7;
        region = 'نقطة التكافؤ';
      } else {
        value = 14 + Math.log10(-remaining / totalLitres);
        region = 'قاعدة زايدة';
      }
    } else {
      if (vb === 0) {
        value = 0.5 * (s.pKa - Math.log10(s.ca));
        region = 'حمض ضعيف لوحده';
      } else if (remaining > 1e-12) {
        value = s.pKa + Math.log10(baseMoles / remaining);
        region = 'منطقة تنظيم (محلول منظم)';
      } else if (Math.abs(remaining) <= 1e-12) {
        var saltMolarity = s.acidMoles / totalLitres;
        var kb = KW / s.ka;
        value = 14 + Math.log10(Math.sqrt(kb * saltMolarity));
        region = 'نقطة التكافؤ (ملح قاعدي)';
      } else {
        value = 14 + Math.log10(-remaining / totalLitres);
        region = 'قاعدة زايدة';
      }
    }
    return { pH: value, region: region, addedMl: vb, equivalenceMl: s.equivalenceMl, baseMoles: baseMoles, acidMoles: s.acidMoles };
  }

  /* The curve as a few points, as fractions of the equivalence volume. */
  function curve(acidMolarity, acidVolumeMl, baseMolarity, weak, pKa) {
    var s = setup(acidMolarity, acidVolumeMl, baseMolarity, pKa, weak);
    var fractions = [0, 0.25, 0.5, 0.75, 0.9, 1, 1.1];
    return fractions.map(function (f) {
      var v = s.equivalenceMl * f;
      var r = pH(acidMolarity, acidVolumeMl, baseMolarity, v, weak, pKa);
      return { fraction: f, volumeMl: v, pH: r.pH, region: r.region };
    });
  }

  return { KW: KW, equivalenceVolume: equivalenceVolume, pH: pH, curve: curve };
});
