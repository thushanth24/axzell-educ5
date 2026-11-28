import assert from "node:assert/strict";
import test from "node:test";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const { generateFromTemplate, validTemplateConfig } = require("../build/tests/lib/question-bank/templates/engine.js");
const { getTemplateInventorySummary, TEMPLATE_REGISTRY } = require("../build/tests/lib/question-bank/templates/registry.js");

const day = ["ஞாயிறு", "திங்கள்", "செவ்வாய்", "புதன்", "வியாழன்", "வெள்ளி", "சனி"];
const direction = ["வடக்கு", "கிழக்கு", "தெற்கு", "மேற்கு"];
const clock = (minutes) => `${Math.floor(minutes / 60)}:${String(minutes % 60).padStart(2, "0")}`;
const units = (amount, base, major, minor) => `${Math.floor(amount / base)} ${major} ${amount % base} ${minor}`;
const fraction = (text) => { const [a, b = 1] = text.split("/").map(Number); return [a, b]; };
const expected = {
  "math-add-two-digit": ({ a, b }) => a + b,
  "math-sub-borrow": ({ a, b }) => a - b,
  "math-mul-product": ({ a, b }) => a * b,
  "math-div-exact": ({ dividend, divisor }) => dividend / divisor,
  "math-multistep-ops": ({ a, b, c }) => a * b + c,
  "math-missing-addend": ({ a, total }) => total - a,
  "math-missing-factor": ({ a, product }) => product / a,
  "math-fraction-of-quantity": ({ numer, denom, total }) => total * numer / denom,
  "math-fraction-addition": ({ a, b, denom }) => a + b === denom ? "1" : `${a + b}/${denom}`,
  "math-fraction-remaining": ({ denom, usedNum, total }) => total - total * usedNum / denom,
  "math-age-difference": ({ childAge, diff, years }) => `${childAge + diff + years} வயது`,
  "math-multistep-sharing": ({ totalInitial, givenAway, people }) => (totalInitial - givenAway) / people,
  "math-money-total-cost": ({ qty, unitPrice, extra }) => `ரூ. ${qty * unitPrice + extra}`,
  "math-money-change": ({ note, cost1, cost2 }) => `ரூ. ${note - cost1 - cost2}`,
  "math-money-unit-price": ({ count, total }) => `ரூ. ${total / count}`,
  "math-time-elapsed": ({ startHour, startMin, endHour, endMin }) => {
    const difference = (endHour - startHour) * 60 + endMin - startMin;
    return difference % 60 ? units(difference, 60, "மணி", "நிமிடம்") : `${difference / 60} மணி`;
  },
  "math-time-finish": ({ startH, startM, durM }) => clock(startH * 60 + startM + durM),
  "math-calendar-days-later": ({ startIdx, days }) => day[(startIdx + days) % 7],
  "math-calendar-weeks-days": ({ totalDays }) => units(totalDays, 7, "வாரம்", "நாள்"),
  "math-distance-speed-time": ({ speed, hours }) => `${speed * hours} km`,
  "math-length-conversion": ({ m1, cm1, m2, cm2 }) => units((m1 + m2) * 100 + cm1 + cm2, 100, "m", "cm"),
  "math-weight-conversion": ({ kg, usedG }) => units(kg * 1000 - usedG, 1000, "kg", "g"),
  "math-capacity-litres": ({ litres, cupMl }) => litres * 1000 / cupMl,
  "math-perimeter-rectangle": ({ length, width }) => `${2 * (length + width)} cm`,
  "math-perimeter-square-side": ({ perim }) => `${perim / 4} cm`,
  "math-area-rectangle": ({ length, width }) => `${length * width} cm²`,
  "math-geometry-triangle-angle": ({ a1, a2 }) => `${180 - a1 - a2}°`,
  "logic-number-pattern-arith": ({ start, step }) => start + 4 * step,
  "logic-number-pattern-increasing-diff": ({ start, baseStep }) => start + 10 * baseStep,
  "logic-number-pattern-geom": ({ start, ratio }) => start * ratio ** 4,
  "logic-order-ranking": ({ fromFront, fromBack }) => fromFront + fromBack - 1,
  "logic-directions-turns": ({ startIdx, turn1, turn2 }) => direction[(startIdx + turn1 + turn2) % 4],
};

test("template registry delivers at least 30 distinct templates across Grades 4 and 5", () => {
  const summary = getTemplateInventorySummary();
  assert.ok(summary.totalTemplates >= 30, `Expected >= 30 templates, got ${summary.totalTemplates}`);
  assert.equal(new Set(TEMPLATE_REGISTRY.map((t) => t.id)).size, TEMPLATE_REGISTRY.length);
  assert.ok(summary.byGrade[4] >= 30);
  assert.ok(summary.byGrade[5] >= 30);
});

test("every template and grade has independently checked answers across several seeds", () => {
  for (const template of TEMPLATE_REGISTRY) {
    for (const grade of template.grades) {
      for (const difficulty of template.difficulties) for (const baseSeed of ["first", "second", "boundary"]) {
        const run1 = generateFromTemplate(template, {
          grade,
          difficulty,
          count: 5,
          baseSeed,
        });
        const run2 = generateFromTemplate(template, {
          grade,
          difficulty,
          count: 5,
          baseSeed,
        });

        assert.ok(
          run1.generatedCount >= 3,
          `${template.id} g${grade} ${difficulty} generated only ${run1.generatedCount}`,
        );
        assert.deepEqual(
          run1.variations.map((v) => v.normalizedHash),
          run2.variations.map((v) => v.normalizedHash),
          `Determinism failed for ${template.id} g${grade} ${difficulty}`,
        );

        for (const v of run1.variations) {
          assert.equal(v.options.length, 4);
          assert.equal(new Set(v.options).size, 4);
          assert.equal(v.correct, v.correctAnswerIndex + 1);
          assert.equal(v.options[v.correctAnswerIndex], String(expected[template.id](v.parameters)), template.id);
          const answerInExplanation = v.options[v.correctAnswerIndex].replace(" வாரம் ", " வாரம், மீதி ");
          assert.ok(v.explanation.includes(answerInExplanation), `Explanation omits the computed answer for ${template.id}`);
          if (template.id === "math-fraction-addition") {
            const [a, b] = fraction(v.options[v.correctAnswerIndex]);
            assert.equal(v.options.filter((option) => {
              const [c, d] = fraction(option);
              return a * d === b * c;
            }).length, 1);
          }
          assert.ok(v.templateFingerprint.length === 64);
          assert.ok(v.normalizedHash.length === 64);
        }
      }
    }
  }
});

test("correct option positions are shuffled and duplicate fingerprints are prevented", () => {
  const tpl = TEMPLATE_REGISTRY[0];
  const batch = generateFromTemplate(tpl, {
    grade: 4,
    difficulty: "easy",
    count: 25,
    baseSeed: "shuffle-check",
  });
  assert.equal(batch.generatedCount, 25);
  const positions = new Set(batch.variations.map((v) => v.correctAnswerIndex));
  assert.ok(positions.size >= 3, "Expected shuffled correctAnswerIndex across 0..3");

  // Re-running with existingFingerprints skips all 25 prior variations.
  const existing = new Set(batch.variations.map((v) => v.templateFingerprint));
  const second = generateFromTemplate(tpl, {
    grade: 4,
    difficulty: "easy",
    count: 10,
    baseSeed: "shuffle-check",
    existingFingerprints: existing,
    maxAttempts: 25,
  });
  assert.equal(second.generatedCount, 0);
  assert.equal(second.shortfall, 10);
  assert.ok(second.shortfallReason.includes("shortfall"));
});

test("scale ranges change deterministic output, invalid ranges are rejected, and exhausted ranges return a shortfall", () => {
  const template = TEMPLATE_REGISTRY[0];
  const options = { grade: 4, difficulty: "easy", count: 5, baseSeed: "scale", maxAttempts: 20 };
  const low = generateFromTemplate(template, { ...options, config: { minScale: 1, maxScale: 1 } });
  const high = generateFromTemplate(template, { ...options, config: { minScale: 10, maxScale: 10 } });
  assert.equal(low.generatedCount, 1);
  assert.equal(low.shortfall, 4);
  assert.ok(low.variations[0].parameters.a < high.variations[0].parameters.a);
  assert.equal(validTemplateConfig(template, { minScale: 9, maxScale: 2 }), false);
  assert.equal(validTemplateConfig(template, { minScale: "1" }), false);
});
