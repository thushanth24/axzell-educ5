"use client";

import { CheckCircle, Info } from "lucide-react";
import { useId, useState } from "react";
import { ta } from "@/constants/tamil";
import type { Exercise } from "./content";

export function ResourceCheck({ exercise }: { exercise: Exercise }) {
  const group = useId();
  const [selected, setSelected] = useState<number | null>(null);
  const [checked, setChecked] = useState(false);
  const correct = selected === exercise.answer;
  const Status = correct ? CheckCircle : Info;

  return <form className="resource-check" onSubmit={(event) => {
    event.preventDefault();
    if (selected !== null) setChecked(true);
  }}>
    <fieldset disabled={checked}>
      <legend>{exercise.question}</legend>
      <div className="resource-options">
        {exercise.options.map((option, index) => <label className={selected === index ? "answer-option is-selected" : "answer-option"} key={option}>
          <input type="radio" name={group} value={index} checked={selected === index}
            onChange={() => setSelected(index)} />
          <span className="option-letter" aria-hidden="true">{ta.optionLetters[index]}</span>
          <span>{option}</span>
          <span className="radio-indicator" aria-hidden="true" />
        </label>)}
      </div>
    </fieldset>
    {checked ? <>
      <div className={`resource-feedback ${correct ? "correct" : ""}`} role="status">
        <Status size={20} aria-hidden="true" />
        <div>
          <strong>{correct ? ta.lessonCorrect : ta.lessonIncorrect}</strong>
          <p>{exercise.explanation}</p>
        </div>
      </div>
      <button type="button" className="button secondary"
        onClick={() => { setSelected(null); setChecked(false); }}>{ta.retry}</button>
    </> : <button className="button primary" type="submit" disabled={selected === null}>{ta.lessonCheck}</button>}
  </form>;
}
