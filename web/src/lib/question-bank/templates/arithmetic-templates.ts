import type { TemplateSpec } from "./engine";
import { buildDistinctDistractors } from "./prng";

const ALL_GRADES = [4, 5] as const;

function scaleBounds(grade: 4 | 5, difficulty: "easy" | "medium" | "hard", base: number): number {
  const gradeBoost = grade === 5 ? 1.5 : 1;
  const diffBoost = difficulty === "easy" ? 1 : difficulty === "medium" ? 2.2 : 4;
  return Math.round(base * gradeBoost * diffBoost);
}

export const arithmeticTemplates: TemplateSpec[] = [
  {
    id: "math-add-two-digit",
    version: 1,
    name: "இரு எண்களின் கூட்டல் (Addition)",
    categorySlug: "mathematics",
    topicSlug: "arithmetic",
    grades: ALL_GRADES,
    difficulties: ["easy"],
    defaultConfig: { minScale: 1, maxScale: 10 },
    render: ({ grade, difficulty, rng, config }) => {
      const cap = scaleBounds(grade, difficulty, 45);
      const from = config?.minScale ?? 1;
      const to = config?.maxScale ?? 10;
      const bound = (minimum: number, scale: number) => minimum + Math.round((cap - minimum) * (scale - 1) / 9);
      const a = rng.int(bound(12, from), bound(12, to));
      const b = rng.int(bound(14, from), bound(14, to));
      const ans = a + b;
      const distractors = buildDistinctDistractors(
        String(ans),
        [String(ans - 10), String(ans + 10), String(ans - 2), String(ans + 2), String(ans + 1)],
        rng,
      );
      if (!distractors) return null;
      return {
        parameters: { a, b },
        question: `${a} + ${b} இன் பெறுமானம் என்ன?`,
        correctOption: String(ans),
        distractors,
        explanation: `${a} உடன் ${b} ஐக் கூட்டினால் ${ans} கிடைக்கும்.`,
      };
    },
  },
  {
    id: "math-sub-borrow",
    version: 1,
    name: "கழித்தல் பயிற்சி (Subtraction with borrowing)",
    categorySlug: "mathematics",
    topicSlug: "arithmetic",
    grades: ALL_GRADES,
    difficulties: ["easy"],
    defaultConfig: {},
    render: ({ grade, difficulty, rng }) => {
      const cap = scaleBounds(grade, difficulty, 80);
      const b = rng.int(15, Math.max(25, Math.floor(cap * 0.6)));
      const ans = rng.int(12, cap);
      const a = b + ans;
      const distractors = buildDistinctDistractors(
        String(ans),
        [String(ans + 10), String(Math.max(1, ans - 10)), String(ans + 2), String(a + b)],
        rng,
      );
      if (!distractors) return null;
      return {
        parameters: { a, b },
        question: `${a} இலிருந்து ${b} ஐக் கழித்தால் கிடைக்கும் விடை என்ன?`,
        correctOption: String(ans),
        distractors,
        explanation: `${a} - ${b} = ${ans} ஆகும்.`,
      };
    },
  },
  {
    id: "math-mul-product",
    version: 1,
    name: "பெருக்கல் (Multiplication)",
    categorySlug: "mathematics",
    topicSlug: "arithmetic",
    grades: ALL_GRADES,
    difficulties: ["easy"],
    defaultConfig: {},
    render: ({ grade, difficulty, rng }) => {
      const maxA = difficulty === "easy" ? 12 : difficulty === "medium" ? 25 : 45;
      const maxB = grade === 4 ? (difficulty === "easy" ? 9 : 12) : (difficulty === "easy" ? 12 : 18);
      const a = rng.int(4, maxA);
      const b = rng.int(3, maxB);
      const ans = a * b;
      const distractors = buildDistinctDistractors(
        String(ans),
        [String(ans + b), String(Math.max(1, ans - b)), String(ans + a), String(a + b)],
        rng,
      );
      if (!distractors) return null;
      return {
        parameters: { a, b },
        question: `${a} × ${b} இன் பெருக்கற்பலன் யாது?`,
        correctOption: String(ans),
        distractors,
        explanation: `${a} ஐ ${b} ஆல் பெருக்கினால் ${ans} கிடைக்கும்.`,
      };
    },
  },
  {
    id: "math-div-exact",
    version: 1,
    name: "வகுத்தல் (Exact division)",
    categorySlug: "mathematics",
    topicSlug: "arithmetic",
    grades: ALL_GRADES,
    difficulties: ["easy"],
    defaultConfig: {},
    render: ({ grade, difficulty, rng }) => {
      const divisor = rng.int(3, difficulty === "easy" ? 9 : grade === 5 ? 16 : 12);
      const quotient = rng.int(5, difficulty === "easy" ? 15 : difficulty === "medium" ? 30 : 50);
      const dividend = divisor * quotient;
      const distractors = buildDistinctDistractors(
        String(quotient),
        [String(quotient + 1), String(Math.max(1, quotient - 1)), String(quotient + 2), String(quotient + divisor)],
        rng,
      );
      if (!distractors) return null;
      return {
        parameters: { dividend, divisor },
        question: `${dividend} ÷ ${divisor} இன் ஈவு என்ன?`,
        correctOption: String(quotient),
        distractors,
        explanation: `${dividend} ஐ ${divisor} ஆல் வகுத்தால் ஈவு ${quotient} ஆகும் (${divisor} × ${quotient} = ${dividend}).`,
      };
    },
  },
  {
    id: "math-multistep-ops",
    version: 1,
    name: "பலபடி கணிதச் செயல் (Multi-step arithmetic)",
    categorySlug: "mathematics",
    topicSlug: "arithmetic",
    grades: ALL_GRADES,
    difficulties: ["medium"],
    defaultConfig: {},
    render: ({ grade, difficulty, rng }) => {
      const a = rng.int(4, difficulty === "easy" ? 12 : 24);
      const b = rng.int(2, difficulty === "easy" ? 6 : 12);
      const c = rng.int(3, grade === 5 ? 30 : 20);
      const ans = a * b + c;
      const distractors = buildDistinctDistractors(
        String(ans),
        [String(a * (b + c)), String(a * b - c > 0 ? a * b - c : ans + 4), String(ans + b), String(ans + 10)],
        rng,
      );
      if (!distractors) return null;
      return {
        parameters: { a, b, c },
        question: `(${a} × ${b}) + ${c} இன் பெறுமானம் என்ன?`,
        correctOption: String(ans),
        distractors,
        explanation: `முதலில் ${a} × ${b} = ${a * b} கணக்கிட வேண்டும். பின்னர் ${a * b} + ${c} = ${ans} கிடைக்கும்.`,
      };
    },
  },
  {
    id: "math-missing-addend",
    version: 1,
    name: "விடுபட்ட எண் — கூட்டல் (Missing addend)",
    categorySlug: "mathematics",
    topicSlug: "arithmetic",
    grades: ALL_GRADES,
    difficulties: ["easy"],
    defaultConfig: {},
    render: ({ grade, difficulty, rng }) => {
      const cap = scaleBounds(grade, difficulty, 40);
      const a = rng.int(10, cap);
      const missing = rng.int(8, cap);
      const total = a + missing;
      const distractors = buildDistinctDistractors(
        String(missing),
        [String(total + a), String(missing + 10), String(Math.max(1, missing - 5)), String(missing + 2)],
        rng,
      );
      if (!distractors) return null;
      return {
        parameters: { a, total },
        question: `${a} + ___ = ${total} எனில், வெற்றிடத்தில் வர வேண்டிய எண் எது?`,
        correctOption: String(missing),
        distractors,
        explanation: `${total} இலிருந்து ${a} ஐக் கழித்தால் விடுபட்ட எண் ${missing} கிடைக்கும்.`,
      };
    },
  },
  {
    id: "math-missing-factor",
    version: 1,
    name: "விடுபட்ட எண் — பெருக்கல் (Missing factor)",
    categorySlug: "mathematics",
    topicSlug: "arithmetic",
    grades: ALL_GRADES,
    difficulties: ["medium"],
    defaultConfig: {},
    render: ({ grade, difficulty, rng }) => {
      const a = rng.int(3, difficulty === "easy" ? 9 : 15);
      const missing = rng.int(4, grade === 5 ? 25 : 18);
      const product = a * missing;
      const distractors = buildDistinctDistractors(
        String(missing),
        [String(missing + 1), String(Math.max(1, missing - 1)), String(missing + 2), String(missing + a)],
        rng,
      );
      if (!distractors) return null;
      return {
        parameters: { a, product },
        question: `${a} × ___ = ${product} எனில், வெற்றிடத்தில் வர வேண்டிய எண் எது?`,
        correctOption: String(missing),
        distractors,
        explanation: `${product} ÷ ${a} = ${missing}. எனவே விடுபட்ட எண் ${missing} ஆகும்.`,
      };
    },
  },
  {
    id: "math-fraction-of-quantity",
    version: 1,
    name: "அளவின் பின்னம் (Fraction of a quantity)",
    categorySlug: "mathematics",
    topicSlug: "fractions",
    grades: ALL_GRADES,
    difficulties: ["medium"],
    defaultConfig: {},
    render: ({ grade, difficulty, rng }) => {
      const denom = rng.pick(difficulty === "easy" ? [2, 3, 4, 5] : [3, 4, 5, 6, 8]);
      const numer = difficulty === "easy" ? 1 : rng.int(1, denom - 1);
      const unit = rng.int(3, grade === 5 ? 18 : 12);
      const total = denom * unit;
      const ans = numer * unit;
      const distractors = buildDistinctDistractors(
        String(ans),
        [String(total - ans), String(unit), String(ans + denom), String(ans + unit)],
        rng,
      );
      if (!distractors) return null;
      return {
        parameters: { numer, denom, total },
        question: `${total} இன் ${numer}/${denom} பங்கு எவ்வளவு?`,
        correctOption: String(ans),
        distractors,
        explanation: `${total} ÷ ${denom} = ${unit}. எனவே ${numer}/${denom} பங்கு = ${numer} × ${unit} = ${ans} ஆகும்.`,
      };
    },
  },
  {
    id: "math-fraction-addition",
    version: 1,
    name: "ஓரினப் பின்னக் கூட்டல் (Like-denominator fraction addition)",
    categorySlug: "mathematics",
    topicSlug: "fractions",
    grades: ALL_GRADES,
    difficulties: ["medium"],
    defaultConfig: {},
    render: ({ difficulty, rng }) => {
      const denom = rng.pick(difficulty === "easy" ? [4, 5, 6] : [7, 8, 9, 10, 12]);
      const a = rng.int(1, denom - 2);
      const b = rng.int(1, denom - a);
      const sumNum = a + b;
      const ans = sumNum === denom ? "1" : `${sumNum}/${denom}`;
      const distractors = buildDistinctDistractors(
        ans,
        [`${sumNum + 1}/${denom}`, `${sumNum - 1}/${denom}`, `${sumNum}/${denom * 2}`],
        rng,
      );
      if (!distractors) return null;
      return {
        parameters: { a, b, denom },
        question: `${a}/${denom} + ${b}/${denom} இன் கூட்டுத்தொகை யாது?`,
        correctOption: ans,
        distractors,
        explanation: `பகுதிகள் சமமாக இருப்பதால் தொகுதிகளைக் கூட்டலாம்: (${a} + ${b})/${denom} = ${sumNum}/${denom}${sumNum === denom ? " = 1" : ""}.`,
      };
    },
  },
  {
    id: "math-fraction-remaining",
    version: 1,
    name: "பின்ன மீதிச் சிக்கல் (Remaining fraction word problem)",
    categorySlug: "mathematics",
    topicSlug: "fractions",
    grades: ALL_GRADES,
    difficulties: ["hard"],
    defaultConfig: {},
    render: ({ grade, difficulty, rng }) => {
      const denom = rng.pick([4, 5, 6, 8]);
      const usedNum = rng.int(1, denom - 1);
      const unit = rng.int(4, grade === 5 ? 16 : 10);
      const total = denom * unit;
      const remaining = (denom - usedNum) * unit;
      const distractors = buildDistinctDistractors(
        String(remaining),
        [String(usedNum * unit), String(remaining + unit), String(Math.max(1, remaining - unit)), String(total)],
        rng,
      );
      if (!distractors) return null;
      return {
        parameters: { denom, usedNum, total, difficulty },
        question: `ஒரு தண்ணீர்த் தொட்டியில் ${total} லிட்டர் நீர் இருந்தது. அதில் ${usedNum}/${denom} பங்கு பயன்படுத்தப்பட்டது எனில், மீதமுள்ள நீர் எத்தனை லிட்டர்?`,
        correctOption: String(remaining),
        distractors,
        explanation: `பயன்படுத்தப்பட்ட நீர் = (${usedNum}/${denom}) × ${total} = ${usedNum * unit} லிட்டர். மீதம் = ${total} - ${usedNum * unit} = ${remaining} லிட்டர்.`,
      };
    },
  },
  {
    id: "math-age-difference",
    version: 1,
    name: "வயது வேறுபாடு (Age word problem)",
    categorySlug: "mathematics",
    topicSlug: "arithmetic",
    grades: ALL_GRADES,
    difficulties: ["medium"],
    defaultConfig: {},
    render: ({ grade, difficulty, rng }) => {
      const childAge = rng.int(7, grade === 5 ? 14 : 11);
      const diff = rng.int(22, 34);
      const years = rng.int(3, difficulty === "easy" ? 5 : 12);
      const parentFuture = childAge + diff + years;
      const distractors = buildDistinctDistractors(
        `${parentFuture} வயது`,
        [`${childAge + diff} வயது`, `${childAge + years} வயது`, `${parentFuture + 2} வயது`, `${parentFuture - 3} வயது`],
        rng,
      );
      if (!distractors) return null;
      return {
        parameters: { childAge, diff, years },
        question: `தற்போது ஒரு மாணவனின் வயது ${childAge} ஆகும். அவனது தந்தை அவனை விட ${diff} வயது மூத்தவர் எனில், ${years} ஆண்டுகளுக்குப் பிறகு தந்தையின் வயது என்ன?`,
        correctOption: `${parentFuture} வயது`,
        distractors,
        explanation: `தந்தையின் தற்போதைய வயது = ${childAge} + ${diff} = ${childAge + diff}. ${years} ஆண்டுகளுக்குப் பிறகு = ${childAge + diff} + ${years} = ${parentFuture} வயது.`,
      };
    },
  },
  {
    id: "math-multistep-sharing",
    version: 1,
    name: "பலபடிப் பகிர்வுச் சிக்கல் (Multi-step sharing word problem)",
    categorySlug: "mathematics",
    topicSlug: "arithmetic",
    grades: ALL_GRADES,
    difficulties: ["hard"],
    defaultConfig: {},
    render: ({ grade, difficulty, rng }) => {
      const people = rng.int(3, difficulty === "easy" ? 5 : 8);
      const eachGets = rng.int(4, grade === 5 ? 16 : 12);
      const givenAway = rng.int(5, difficulty === "hard" ? 25 : 15);
      const totalInitial = people * eachGets + givenAway;
      const distractors = buildDistinctDistractors(
        String(eachGets),
        [String(eachGets + 1), String(Math.max(1, eachGets - 1)), String(Math.floor(totalInitial / people)), String(eachGets + 2)],
        rng,
      );
      if (!distractors) return null;
      return {
        parameters: { totalInitial, givenAway, people },
        question: `கவிதாவிடம் ${totalInitial} இனிப்புகள் இருந்தன. அவள் ${givenAway} இனிப்புகளைத் தன் தம்பிக்குக் கொடுத்துவிட்டு, மீதியை ${people} நண்பர்களுக்குச் சமமாகப் பகிர்ந்தளித்தாள் எனில், ஒருவருக்குக் கிடைத்த இனிப்புகள் எத்தனை?`,
        correctOption: String(eachGets),
        distractors,
        explanation: `மீதி இனிப்புகள் = ${totalInitial} - ${givenAway} = ${people * eachGets}. ஒருவருக்கு = ${people * eachGets} ÷ ${people} = ${eachGets} இனிப்புகள்.`,
      };
    },
  },
];
