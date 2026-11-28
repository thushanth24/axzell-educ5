import type { TemplateSpec } from "./engine";
import { buildDistinctDistractors } from "./prng";

const ALL_GRADES = [4, 5] as const;
const COMPASS = ["வடக்கு", "கிழக்கு", "தெற்கு", "மேற்கு"] as const;

export const reasoningTemplates: TemplateSpec[] = [
  {
    id: "logic-number-pattern-arith",
    version: 1,
    name: "எண் தொடர் — கூட்டல் வடிவமைப்பு (Arithmetic sequence)",
    categorySlug: "logical-reasoning",
    topicSlug: "patterns",
    grades: ALL_GRADES,
    difficulties: ["easy"],
    defaultConfig: {},
    render: ({ grade, difficulty, rng }) => {
      const start = rng.int(3, grade === 5 ? 25 : 15);
      const step = rng.int(3, difficulty === "easy" ? 7 : 14);
      const seq = [0, 1, 2, 3].map((i) => start + i * step);
      const next = start + 4 * step;
      const distractors = buildDistinctDistractors(
        String(next),
        [String(next + 1), String(next - 1), String(next + step), String(seq[3] + 2)],
        rng,
      );
      if (!distractors) return null;
      return {
        parameters: { start, step },
        question: `பின்வரும் எண் தொடரில் அடுத்து வரும் எண் எது? ${seq.join(", ")}, ___`,
        correctOption: String(next),
        distractors,
        explanation: `ஒவ்வொரு எண்ணுடனும் ${step} ஐக் கூட்ட அடுத்த எண் கிடைக்கிறது. ${seq[3]} + ${step} = ${next}.`,
      };
    },
  },
  {
    id: "logic-number-pattern-increasing-diff",
    version: 1,
    name: "எண் தொடர் — வளரும் வித்தியாசம் (Increasing-step sequence)",
    categorySlug: "logical-reasoning",
    topicSlug: "patterns",
    grades: ALL_GRADES,
    difficulties: ["hard"],
    defaultConfig: {},
    render: ({ grade, difficulty, rng }) => {
      const start = rng.int(2, 15);
      const baseStep = rng.int(1, difficulty === "easy" ? 3 : grade === 5 ? 6 : 4);
      const n1 = start;
      const n2 = n1 + baseStep;
      const n3 = n2 + baseStep * 2;
      const n4 = n3 + baseStep * 3;
      const next = n4 + baseStep * 4;
      const distractors = buildDistinctDistractors(
        String(next),
        [String(n4 + baseStep * 3), String(next + baseStep), String(next - 2), String(n4 + baseStep * 5)],
        rng,
      );
      if (!distractors) return null;
      return {
        parameters: { start, baseStep },
        question: `பின்வரும் எண் தொடரின் அடுத்த எண் யாது? ${n1}, ${n2}, ${n3}, ${n4}, ___`,
        correctOption: String(next),
        distractors,
        explanation: `எண்களுக்கு இடையேயான வித்தியாசம் முறையே +${baseStep}, +${baseStep * 2}, +${baseStep * 3}, +${baseStep * 4} என அதிகரிக்கிறது. எனவே ${n4} + ${baseStep * 4} = ${next}.`,
      };
    },
  },
  {
    id: "logic-number-pattern-geom",
    version: 1,
    name: "எண் தொடர் — மடங்குத் தொடர் (Multiplicative sequence)",
    categorySlug: "logical-reasoning",
    topicSlug: "patterns",
    grades: ALL_GRADES,
    difficulties: ["medium"],
    defaultConfig: {},
    render: ({ difficulty, rng }) => {
      const start = rng.int(2, 6);
      const ratio = difficulty === "hard" ? rng.pick([2, 3]) : 2;
      const seq = [start, start * ratio, start * ratio ** 2, start * ratio ** 3];
      const next = start * ratio ** 4;
      const distractors = buildDistinctDistractors(
        String(next),
        [String(seq[3] + seq[2]), String(next + ratio), String(next - start), String(seq[3] * (ratio + 1))],
        rng,
      );
      if (!distractors) return null;
      return {
        parameters: { start, ratio },
        question: `பின்வரும் எண் தொடரில் அடுத்து வரும் எண் எது? ${seq.join(", ")}, ___`,
        correctOption: String(next),
        distractors,
        explanation: `ஒவ்வொரு எண்ணையும் ${ratio} ஆல் பெருக்க அடுத்த எண் கிடைக்கிறது. ${seq[3]} × ${ratio} = ${next}.`,
      };
    },
  },
  {
    id: "logic-order-ranking",
    version: 1,
    name: "வரிசை நிலைத் தர்க்கம் (Ordinal ranking)",
    categorySlug: "logical-reasoning",
    topicSlug: "patterns",
    grades: ALL_GRADES,
    difficulties: ["medium"],
    defaultConfig: {},
    render: ({ grade, difficulty, rng }) => {
      const fromFront = rng.int(4, difficulty === "easy" ? 12 : 20);
      const fromBack = rng.int(5, grade === 5 ? 25 : 15);
      const total = fromFront + fromBack - 1;
      const distractors = buildDistinctDistractors(
        String(total),
        [String(fromFront + fromBack), String(fromFront + fromBack + 1), String(Math.max(1, total - 2)), String(total + 2)],
        rng,
      );
      if (!distractors) return null;
      return {
        parameters: { fromFront, fromBack },
        question: `ஒரு வரிசையில் நின்ற கமலன் முன்னாலிருந்து ${fromFront} ஆவது இடத்திலும், பின்னாலிருந்து ${fromBack} ஆவது இடத்திலும் உள்ளான் எனில், அந்த வரிசையில் உள்ள மொத்த மாணவர்கள் எத்தனை பேர்?`,
        correctOption: String(total),
        distractors,
        explanation: `மொத்த மாணவர்கள் = ${fromFront} + ${fromBack} - 1 = ${total} (கமலனை இருமுறை எண்ணுவதைத் தவிர்க்க 1 கழிக்கிறோம்).`,
      };
    },
  },
  {
    id: "logic-directions-turns",
    version: 1,
    name: "திசைகளும் சுழற்சிகளும் (Compass turns)",
    categorySlug: "logical-reasoning",
    topicSlug: "directions",
    grades: ALL_GRADES,
    difficulties: ["medium"],
    defaultConfig: {},
    render: ({ difficulty, rng }) => {
      const startIdx = rng.int(0, 3);
      const turn1 = rng.pick([1, 2, 3]); // quarter turns clockwise
      const turn2 = difficulty === "easy" ? 0 : rng.pick([1, 3]); // 1 = right, 3 = left
      const endIdx = (startIdx + turn1 + turn2) % 4;
      const ans = COMPASS[endIdx];
      const distractors = buildDistinctDistractors(
        ans,
        COMPASS.filter((c) => c !== ans),
        rng,
      );
      if (!distractors) return null;
      const turn1Text = turn1 === 1 ? "வலதுபுறமாக 90°" : turn1 === 2 ? "180°" : "இடதுபுறமாக 90°";
      const turn2Text = turn2 === 0 ? "" : turn2 === 1 ? " பின்னர் வலதுபுறமாக 90°" : " பின்னர் இடதுபுறமாக 90°";
      return {
        parameters: { startIdx, turn1, turn2 },
        question: `${COMPASS[startIdx]} திசையை நோக்கி நின்ற ஒருவர் ${turn1Text}${turn2Text} திரும்பினால், இப்போது அவர் எந்தத் திசையை நோக்கி நிற்பார்?`,
        correctOption: ans,
        distractors,
        explanation: `${COMPASS[startIdx]} திசையிலிருந்து குறிப்பிட்ட சுழற்சிகளை மேற்கொண்டால் ${ans} திசையை அடைவார்.`,
      };
    },
  },
];
