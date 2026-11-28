import type { TemplateSpec } from "./engine";
import { buildDistinctDistractors } from "./prng";

const ALL_GRADES = [4, 5] as const;
const WEEKDAYS_TA = ["ஞாயிறு", "திங்கள்", "செவ்வாய்", "புதன்", "வியாழன்", "வெள்ளி", "சனி"] as const;

export const measurementTemplates: TemplateSpec[] = [
  {
    id: "math-money-total-cost",
    version: 1,
    name: "பணம் — மொத்த விலை (Total cost in Rs.)",
    categorySlug: "mathematics",
    topicSlug: "money",
    grades: ALL_GRADES,
    difficulties: ["hard"],
    defaultConfig: {},
    render: ({ grade, difficulty, rng }) => {
      const qty = rng.int(2, difficulty === "easy" ? 4 : 7);
      const unitPrice = rng.int(15, grade === 5 ? 95 : 60);
      const extra = rng.int(20, 85);
      const total = qty * unitPrice + extra;
      const distractors = buildDistinctDistractors(
        `ரூ. ${total}`,
        [`ரூ. ${total + 10}`, `ரூ. ${Math.max(10, total - 10)}`, `ரூ. ${qty * unitPrice}`, `ரூ. ${unitPrice + extra}`],
        rng,
      );
      if (!distractors) return null;
      return {
        parameters: { qty, unitPrice, extra },
        question: `ஒரு பேனாவின் விலை ரூ. ${unitPrice} ஆகும். ${qty} பேனாக்களையும் ரூ. ${extra} பெறுமதியான ஒரு புத்தகத்தையும் வாங்கத் தேவையான மொத்தப் பணம் எவ்வளவு?`,
        correctOption: `ரூ. ${total}`,
        distractors,
        explanation: `${qty} பேனாக்களின் விலை = ${qty} × ${unitPrice} = ரூ. ${qty * unitPrice}. மொத்தப் பணம் = ${qty * unitPrice} + ${extra} = ரூ. ${total}.`,
      };
    },
  },
  {
    id: "math-money-change",
    version: 1,
    name: "பணம் — மீதிப் பணம் (Change from note)",
    categorySlug: "mathematics",
    topicSlug: "money",
    grades: ALL_GRADES,
    difficulties: ["medium"],
    defaultConfig: {},
    render: ({ difficulty, rng }) => {
      const note = rng.pick(difficulty === "easy" ? [100, 500] : [500, 1000]);
      const cost1 = rng.int(35, Math.floor(note * 0.4));
      const cost2 = rng.int(25, Math.floor(note * 0.35));
      const change = note - (cost1 + cost2);
      const distractors = buildDistinctDistractors(
        `ரூ. ${change}`,
        [`ரூ. ${change + 10}`, `ரூ. ${Math.max(5, change - 10)}`, `ரூ. ${cost1 + cost2}`, `ரூ. ${note - cost1}`],
        rng,
      );
      if (!distractors) return null;
      return {
        parameters: { note, cost1, cost2 },
        question: `ரூ. ${cost1} பெறுமதியான பழங்களும் ரூ. ${cost2} பெறுமதியான காய்கறிகளும் வாங்கிய ஒருவர் கடைக்காரரிடம் ரூ. ${note} தாளைக் கொடுத்தார். அவருக்குத் திரும்பக் கிடைக்கும் மீதிப் பணம் எவ்வளவு?`,
        correctOption: `ரூ. ${change}`,
        distractors,
        explanation: `மொத்தச் செலவு = ${cost1} + ${cost2} = ரூ. ${cost1 + cost2}. மீதி = ${note} - ${cost1 + cost2} = ரூ. ${change}.`,
      };
    },
  },
  {
    id: "math-money-unit-price",
    version: 1,
    name: "பணம் — அலகு விலை (Unit price)",
    categorySlug: "mathematics",
    topicSlug: "money",
    grades: ALL_GRADES,
    difficulties: ["easy"],
    defaultConfig: {},
    render: ({ grade, difficulty, rng }) => {
      const count = rng.int(3, difficulty === "easy" ? 5 : 8);
      const unitPrice = rng.int(12, grade === 5 ? 65 : 40);
      const total = count * unitPrice;
      const distractors = buildDistinctDistractors(
        `ரூ. ${unitPrice}`,
        [`ரூ. ${unitPrice + 5}`, `ரூ. ${Math.max(1, unitPrice - 5)}`, `ரூ. ${unitPrice + count}`, `ரூ. ${total}`],
        rng,
      );
      if (!distractors) return null;
      return {
        parameters: { count, total },
        question: `${count} பயிற்சிப் புத்தகங்களின் மொத்த விலை ரூ. ${total} எனில், ஒரு பயிற்சிப் புத்தகத்தின் விலை என்ன?`,
        correctOption: `ரூ. ${unitPrice}`,
        distractors,
        explanation: `ஒரு புத்தகத்தின் விலை = ${total} ÷ ${count} = ரூ. ${unitPrice}.`,
      };
    },
  },
  {
    id: "math-time-elapsed",
    version: 1,
    name: "நேரம் — கடந்து சென்ற நேரம் (Elapsed time)",
    categorySlug: "mathematics",
    topicSlug: "time-and-calendar",
    grades: ALL_GRADES,
    difficulties: ["medium"],
    defaultConfig: {},
    render: ({ difficulty, rng }) => {
      const startHour = rng.int(7, 10);
      const startMin = rng.pick([0, 15, 30, 45]);
      const addHours = rng.int(1, difficulty === "easy" ? 2 : 4);
      const addMins = rng.pick(difficulty === "easy" ? [0, 30] : [15, 30, 45]);
      const totalStart = startHour * 60 + startMin;
      const totalEnd = totalStart + addHours * 60 + addMins;
      const endHour = Math.floor(totalEnd / 60);
      const endMin = totalEnd % 60;
      const fmt = (h: number, m: number) => `${h}:${String(m).padStart(2, "0")}`;
      const ans = addMins === 0 ? `${addHours} மணி` : `${addHours} மணி ${addMins} நிமிடம்`;
      const distractors = buildDistinctDistractors(
        ans,
        [
          `${addHours + 1} மணி ${addMins} நிமிடம்`,
          `${addHours} மணி ${(addMins + 15) % 60} நிமிடம்`,
          `${Math.max(1, addHours - 1)} மணி 45 நிமிடம்`,
          `${addHours + 1} மணி`,
        ],
        rng,
      );
      if (!distractors) return null;
      return {
        parameters: { startHour, startMin, endHour, endMin },
        question: `24 மணி நேர முறையில், ஒரு வகுப்பு ${fmt(startHour, startMin)} மணிக்குத் தொடங்கி ${fmt(endHour, endMin)} மணிக்கு முடிவடைந்தால், வகுப்பு நடைபெற்ற மொத்த நேரம் எவ்வளவு?`,
        correctOption: ans,
        distractors,
        explanation: `${fmt(startHour, startMin)} முதல் ${fmt(endHour, endMin)} வரை உள்ள இடைவெளி ${ans} ஆகும்.`,
      };
    },
  },
  {
    id: "math-time-finish",
    version: 1,
    name: "நேரம் — முடிவு நேரம் (End time)",
    categorySlug: "mathematics",
    topicSlug: "time-and-calendar",
    grades: ALL_GRADES,
    difficulties: ["medium"],
    defaultConfig: {},
    render: ({ difficulty, rng }) => {
      const startH = rng.int(8, 11);
      const startM = rng.pick([10, 20, 30, 40]);
      const durM = rng.pick(difficulty === "easy" ? [30, 45, 60] : [50, 75, 90, 105]);
      const endTotal = startH * 60 + startM + durM;
      const endH = Math.floor(endTotal / 60);
      const endM = endTotal % 60;
      const fmt = (h: number, m: number) => `${h}:${String(m).padStart(2, "0")}`;
      const ans = fmt(endH, endM);
      const distractors = buildDistinctDistractors(
        ans,
        [fmt(endH, (endM + 10) % 60), fmt(endH + 1, endM), fmt(endH, (endM + 30) % 60), fmt(Math.max(1, endH - 1), endM)],
        rng,
      );
      if (!distractors) return null;
      return {
        parameters: { startH, startM, durM },
        question: `24 மணி நேர முறையில் ${fmt(startH, startM)} மணிக்குத் தொடங்கும் ஒரு தேர்வு ${durM} நிமிடங்கள் நடைபெற்றால், அது எந்த நேரத்தில் முடிவடையும்?`,
        correctOption: ans,
        distractors,
        explanation: `${fmt(startH, startM)} உடன் ${durM} நிமிடங்களைக் கூட்டினால் ${ans} கிடைக்கும்.`,
      };
    },
  },
  {
    id: "math-calendar-days-later",
    version: 1,
    name: "நாட்காட்டி — வாரத்தின் நாள் (Day of the week)",
    categorySlug: "mathematics",
    topicSlug: "time-and-calendar",
    grades: ALL_GRADES,
    difficulties: ["hard"],
    defaultConfig: {},
    render: ({ grade, difficulty, rng }) => {
      const startIdx = rng.int(0, 6);
      const days = rng.int(8, difficulty === "easy" ? 18 : grade === 5 ? 60 : 35);
      const endIdx = (startIdx + days) % 7;
      const ans = WEEKDAYS_TA[endIdx];
      const distractors = buildDistinctDistractors(
        ans,
        [WEEKDAYS_TA[(endIdx + 1) % 7], WEEKDAYS_TA[(endIdx + 6) % 7], WEEKDAYS_TA[(endIdx + 2) % 7], WEEKDAYS_TA[(endIdx + 3) % 7]],
        rng,
      );
      if (!distractors) return null;
      return {
        parameters: { startIdx, days },
        question: `இன்று ${WEEKDAYS_TA[startIdx]} கிழமை எனில், இன்றிலிருந்து ${days} நாட்களுக்குப் பிறகு வரும் நாள் எது?`,
        correctOption: ans,
        distractors,
        explanation: `${days} ÷ 7 எனும்போது மீதி ${days % 7} ஆகும். ${WEEKDAYS_TA[startIdx]} கிழமையிலிருந்து ${days % 7} நாட்கள் எண்ணினால் ${ans} கிடைக்கும்.`,
      };
    },
  },
  {
    id: "math-calendar-weeks-days",
    version: 1,
    name: "நாட்காட்டி — வாரங்களும் நாட்களும் (Weeks and days)",
    categorySlug: "mathematics",
    topicSlug: "time-and-calendar",
    grades: ALL_GRADES,
    difficulties: ["medium"],
    defaultConfig: {},
    render: ({ difficulty, rng }) => {
      const weeks = rng.int(2, difficulty === "easy" ? 5 : 10);
      const rem = rng.int(1, 6);
      const totalDays = weeks * 7 + rem;
      const ans = `${weeks} வாரம் ${rem} நாள்`;
      const distractors = buildDistinctDistractors(
        ans,
        [
          `${weeks + 1} வாரம் ${rem} நாள்`,
          `${weeks} வாரம் ${rem === 6 ? 5 : rem + 1} நாள்`,
          `${Math.max(1, weeks - 1)} வாரம் ${rem} நாள்`,
          `${weeks} வாரம் 0 நாள்`,
        ],
        rng,
      );
      if (!distractors) return null;
      return {
        parameters: { totalDays },
        question: `${totalDays} நாட்கள் என்பது எத்தனை வாரங்களும் எத்தனை நாட்களும் ஆகும்?`,
        correctOption: ans,
        distractors,
        explanation: `${totalDays} ÷ 7 = ${weeks} வாரம், மீதி ${rem} நாள் ஆகும்.`,
      };
    },
  },
  {
    id: "math-distance-speed-time",
    version: 1,
    name: "தூரம், வேகம் மற்றும் நேரம் (Distance & time)",
    categorySlug: "mathematics",
    topicSlug: "measurement",
    grades: ALL_GRADES,
    difficulties: ["easy"],
    defaultConfig: {},
    render: ({ grade, difficulty, rng }) => {
      const speed = rng.int(20, grade === 5 ? 60 : 40);
      const hours = rng.int(2, difficulty === "easy" ? 4 : 6);
      const dist = speed * hours;
      const distractors = buildDistinctDistractors(
        `${dist} km`,
        [`${dist + speed} km`, `${Math.max(10, dist - speed)} km`, `${speed + hours} km`, `${dist + 10} km`],
        rng,
      );
      if (!distractors) return null;
      return {
        parameters: { speed, hours },
        question: `ஒரு பேருந்து மணிக்கு ${speed} km வேகத்தில் சென்றால், ${hours} மணி நேரத்தில் கடக்கும் மொத்தத் தூரம் எவ்வளவு?`,
        correctOption: `${dist} km`,
        distractors,
        explanation: `தூரம் = வேகம் × நேரம் = ${speed} × ${hours} = ${dist} km.`,
      };
    },
  },
  {
    id: "math-length-conversion",
    version: 1,
    name: "நீளம் — மீட்டர் & சென்டிமீட்டர் (Length in m and cm)",
    categorySlug: "mathematics",
    topicSlug: "measurement",
    subtopicSlug: "length",
    grades: ALL_GRADES,
    difficulties: ["hard"],
    defaultConfig: {},
    render: ({ difficulty, rng }) => {
      const m1 = rng.int(1, difficulty === "easy" ? 4 : 8);
      const cm1 = rng.int(20, 75);
      const m2 = rng.int(1, 5);
      const cm2 = rng.int(30, 85);
      const totalCm = (m1 + m2) * 100 + cm1 + cm2;
      const ansM = Math.floor(totalCm / 100);
      const ansCm = totalCm % 100;
      const ans = `${ansM} m ${ansCm} cm`;
      const distractors = buildDistinctDistractors(
        ans,
        [`${ansM - 1} m ${ansCm} cm`, `${ansM + 1} m ${ansCm} cm`, `${ansM} m ${(ansCm + 10) % 100} cm`, `${totalCm} m`],
        rng,
      );
      if (!distractors) return null;
      return {
        parameters: { m1, cm1, m2, cm2 },
        question: `${m1} m ${cm1} cm நீளமுள்ள கயிற்றுடன் ${m2} m ${cm2} cm நீளமுள்ள மற்றொரு கயிறு இணைக்கப்பட்டால், மொத்த நீளம் எவ்வளவு?`,
        correctOption: ans,
        distractors,
        explanation: `1 m = 100 cm. மொத்த சென்டிமீட்டர் = ${m1 * 100 + cm1} + ${m2 * 100 + cm2} = ${totalCm} cm = ${ans}.`,
      };
    },
  },
  {
    id: "math-weight-conversion",
    version: 1,
    name: "நிறை — கிலோகிராம் & கிராம் (Weight in kg and g)",
    categorySlug: "mathematics",
    topicSlug: "measurement",
    grades: ALL_GRADES,
    difficulties: ["hard"],
    defaultConfig: {},
    render: ({ difficulty, rng }) => {
      const kg = rng.int(2, difficulty === "easy" ? 5 : 9);
      const usedG = rng.pick([250, 350, 450, 600, 750]);
      const remG = kg * 1000 - usedG;
      const ansKg = Math.floor(remG / 1000);
      const ansG = remG % 1000;
      const ans = `${ansKg} kg ${ansG} g`;
      const distractors = buildDistinctDistractors(
        ans,
        [`${ansKg + 1} kg ${ansG} g`, `${ansKg} kg ${(ansG + 100) % 1000} g`, `${kg} kg ${usedG} g`, `${Math.max(0, ansKg - 1)} kg ${ansG} g`],
        rng,
      );
      if (!distractors) return null;
      return {
        parameters: { kg, usedG },
        question: `${kg} kg அரிசியிலிருந்து ${usedG} g சமைப்பதற்கு எடுக்கப்பட்டால், மீதமுள்ள அரிசியின் நிறை எவ்வளவு?`,
        correctOption: ans,
        distractors,
        explanation: `${kg} kg = ${kg * 1000} g. மீதம் = ${kg * 1000} - ${usedG} = ${remG} g = ${ans}.`,
      };
    },
  },
  {
    id: "math-capacity-litres",
    version: 1,
    name: "கொள்ளளவு — லிட்டர் & மில்லிலிட்டர் (Capacity in L and ml)",
    categorySlug: "mathematics",
    topicSlug: "measurement",
    grades: ALL_GRADES,
    difficulties: ["medium"],
    defaultConfig: {},
    render: ({ difficulty, rng }) => {
      const litres = rng.int(2, difficulty === "easy" ? 4 : 6);
      const cupMl = rng.pick([200, 250, 500]);
      const cups = (litres * 1000) / cupMl;
      const distractors = buildDistinctDistractors(
        String(cups),
        [String(cups + 2), String(Math.max(1, cups - 2)), String(cups * 2), String(Math.max(1, Math.floor(cups / 2)))],
        rng,
      );
      if (!distractors) return null;
      return {
        parameters: { litres, cupMl },
        question: `${litres} லிட்டர் பழச்சாற்றை ${cupMl} ml கொள்ளளவு கொண்ட குவளைகளில் நிரப்பினால், எத்தனை குவளைகள் தேவைப்படும்?`,
        correctOption: String(cups),
        distractors,
        explanation: `${litres} லிட்டர் = ${litres * 1000} ml. தேவையான குவளைகள் = ${litres * 1000} ÷ ${cupMl} = ${cups}.`,
      };
    },
  },
  {
    id: "math-perimeter-rectangle",
    version: 1,
    name: "செவ்வகத்தின் சுற்றளவு (Perimeter of a rectangle)",
    categorySlug: "mathematics",
    topicSlug: "geometry",
    grades: ALL_GRADES,
    difficulties: ["medium"],
    defaultConfig: {},
    render: ({ grade, difficulty, rng }) => {
      const width = rng.int(4, difficulty === "easy" ? 10 : 18);
      const length = width + rng.int(2, grade === 5 ? 14 : 8);
      const perim = 2 * (length + width);
      const distractors = buildDistinctDistractors(
        `${perim} cm`,
        [`${length + width} cm`, `${length * width} cm`, `${perim + 4} cm`, `${Math.max(4, perim - 4)} cm`],
        rng,
      );
      if (!distractors) return null;
      return {
        parameters: { length, width },
        question: `நீளம் ${length} cm உம் அகலம் ${width} cm உம் கொண்ட ஒரு செவ்வகத்தின் சுற்றளவு எவ்வளவு?`,
        correctOption: `${perim} cm`,
        distractors,
        explanation: `சுற்றளவு = 2 × (நீளம் + அகலம்) = 2 × (${length} + ${width}) = ${perim} cm.`,
      };
    },
  },
  {
    id: "math-perimeter-square-side",
    version: 1,
    name: "சதுரத்தின் பக்கம் (Side from square perimeter)",
    categorySlug: "mathematics",
    topicSlug: "geometry",
    grades: ALL_GRADES,
    difficulties: ["easy"],
    defaultConfig: {},
    render: ({ grade, difficulty, rng }) => {
      const side = rng.int(4, difficulty === "easy" ? 12 : grade === 5 ? 25 : 18);
      const perim = side * 4;
      const distractors = buildDistinctDistractors(
        `${side} cm`,
        [`${side + 2} cm`, `${Math.max(1, side - 2)} cm`, `${side * 2} cm`, `${perim - 4} cm`],
        rng,
      );
      if (!distractors) return null;
      return {
        parameters: { perim },
        question: `ஒரு சதுரத்தின் சுற்றளவு ${perim} cm எனில், அதன் ஒரு பக்கத்தின் நீளம் என்ன?`,
        correctOption: `${side} cm`,
        distractors,
        explanation: `சதுரத்தின் 4 பக்கங்களும் சமம். எனவே பக்கம் = ${perim} ÷ 4 = ${side} cm.`,
      };
    },
  },
  {
    id: "math-area-rectangle",
    version: 1,
    name: "செவ்வகத்தின் பரப்பளவு (Area of a rectangle)",
    categorySlug: "mathematics",
    topicSlug: "geometry",
    grades: ALL_GRADES,
    difficulties: ["easy"],
    defaultConfig: {},
    render: ({ grade, difficulty, rng }) => {
      const width = rng.int(3, difficulty === "easy" ? 8 : 14);
      const length = width + rng.int(2, grade === 5 ? 12 : 7);
      const area = length * width;
      const distractors = buildDistinctDistractors(
        `${area} cm²`,
        [`${2 * (length + width)} cm²`, `${area + length} cm²`, `${Math.max(2, area - width)} cm²`, `${length + width} cm²`],
        rng,
      );
      if (!distractors) return null;
      return {
        parameters: { length, width },
        question: `நீளம் ${length} cm உம் அகலம் ${width} cm உம் கொண்ட ஒரு செவ்வகத்தின் பரப்பளவு என்ன?`,
        correctOption: `${area} cm²`,
        distractors,
        explanation: `பரப்பளவு = நீளம் × அகலம் = ${length} × ${width} = ${area} cm².`,
      };
    },
  },
  {
    id: "math-geometry-triangle-angle",
    version: 1,
    name: "முக்கோணத்தின் விடுபட்ட கோணம் (Missing angle in a triangle)",
    categorySlug: "mathematics",
    topicSlug: "geometry",
    grades: ALL_GRADES,
    difficulties: ["hard"],
    defaultConfig: {},
    render: ({ difficulty, rng }) => {
      const a1 = rng.int(30, difficulty === "easy" ? 70 : 85);
      const a2 = rng.int(30, 140 - a1);
      const a3 = 180 - a1 - a2;
      const distractors = buildDistinctDistractors(
        `${a3}°`,
        [`${a3 + 10}°`, `${Math.max(5, a3 - 10)}°`, `${a1 + a2}°`, `${90 - Math.min(85, a1)}°`],
        rng,
      );
      if (!distractors) return null;
      return {
        parameters: { a1, a2 },
        question: `ஒரு முக்கோணத்தின் இரண்டு கோணங்கள் ${a1}° மற்றும் ${a2}° எனில், மூன்றாவது கோணத்தின் அளவு என்ன?`,
        correctOption: `${a3}°`,
        distractors,
        explanation: `முக்கோணத்தின் மூன்று கோணங்களின் கூட்டுத்தொகை 180° ஆகும். எனவே 180° - (${a1}° + ${a2}°) = ${a3}°.`,
      };
    },
  },
];
