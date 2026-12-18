"use client";

import { ChevronLeft, ChevronRight, CircleAlert, Flag } from "lucide-react";
import { useEffect, useRef } from "react";
import { ta } from "@/constants/tamil";
import type { Answers, Option, Question } from "@/types/education";

export function ProgressBar({ value, total }: { value: number; total: number }) {
  return <progress className="progress-bar" value={value} max={total} aria-label={ta.progress} />;
}

export function QuestionImage({ question }: { question: Question }) {
  if (!question.imageUrl) return null;
  // Question images can come from any approved HTTPS Supabase content source.
  // eslint-disable-next-line @next/next/no-img-element
  return <img className="question-image" src={question.imageUrl} alt={question.imageAlt ?? ta.optionalImage} loading="lazy" referrerPolicy="no-referrer" />;
}

export function AnswerOption({
  option,
  index,
  questionId,
  checked,
  onSelect,
}: {
  option: Option;
  index: number;
  questionId: string;
  checked: boolean;
  onSelect: (id: string) => void;
}) {
  return (
    <label className={checked ? "answer-option is-selected" : "answer-option"}>
      <input
        type="radio"
        name={questionId}
        value={option.id}
        checked={checked}
        onChange={() => onSelect(option.id)}
      />
      <span aria-hidden="true" className="option-letter">
        {ta.optionLetters[index]}
      </span>
      <span lang="ta">{option.text}</span>
      <span aria-hidden="true" className="radio-indicator" />
    </label>
  );
}

export function QuestionCard({
  question,
  selected,
  number,
  total,
  onSelect,
}: {
  question: Question;
  selected?: string;
  number: number;
  total: number;
  onSelect: (id: string) => void;
}) {
  const heading = useRef<HTMLHeadingElement>(null);
  const lastId = useRef(question.id);

  useEffect(() => {
    if (lastId.current !== question.id) {
      lastId.current = question.id;
      heading.current?.focus();
    }
  }, [question.id]);

  return (
    <section className="question-body">
      <p className="quiz-counter">{ta.question(number, total)}</p>
      <h2 id="active-question" tabIndex={-1} ref={heading} lang="ta">
        {question.text}
      </h2>
      <QuestionImage question={question} />
      <fieldset className="answer-options" aria-describedby="active-question">
        <legend>{ta.choose}</legend>
        {question.options.map((option, index) => (
          <AnswerOption
            key={option.id}
            option={option}
            questionId={question.id}
            index={index}
            checked={selected === option.id}
            onSelect={onSelect}
          />
        ))}
      </fieldset>
    </section>
  );
}

export function QuestionNavigator({
  questions,
  answers,
  index,
  go,
  disabled,
}: {
  questions: Question[];
  answers: Answers;
  index: number;
  go: (index: number) => void;
  disabled: boolean;
}) {
  return (
    <aside className="panel question-nav">
      <h2>{ta.questionList}</h2>
      <div className="question-grid">
        {questions.map((question, position) => {
          const answered = !!answers[question.id];
          return (
            <button
              key={question.id}
              type="button"
              disabled={disabled}
              onClick={() => go(position)}
              className={answered ? "answered" : undefined}
              aria-current={position === index ? "step" : undefined}
              aria-label={`${ta.question(position + 1, questions.length)} · ${answered ? ta.answered : ta.unanswered}`}
            >
              {position + 1}
            </button>
          );
        })}
      </div>
      <ul className="question-key">
        <li>
          <span className="answered" aria-hidden="true" />
          {ta.answered}
        </li>
        <li>
          <span aria-hidden="true" />
          {ta.unanswered}
        </li>
      </ul>
    </aside>
  );
}

export function QuizNavigation({
  index,
  total,
  go,
  finish,
  disabled,
}: {
  index: number;
  total: number;
  go: (index: number) => void;
  finish: () => void;
  disabled: boolean;
}) {
  const isLast = index >= total - 1;

  return (
    <div className="quiz-navigation">
      <button
        className="button secondary"
        type="button"
        disabled={index === 0 || disabled}
        onClick={() => go(index - 1)}
      >
        <ChevronLeft size={17} aria-hidden="true" />
        {ta.previous}
      </button>
      {!isLast && (
        <button
          className="button primary"
          type="button"
          disabled={disabled}
          onClick={() => go(index + 1)}
        >
          {ta.next}
          <ChevronRight size={17} aria-hidden="true" />
        </button>
      )}
      <button
        className={`button ${isLast ? "primary" : "secondary"} finish-action`}
        type="button"
        disabled={disabled}
        onClick={finish}
      >
        <Flag size={16} aria-hidden="true" />
        {ta.finish}
      </button>
    </div>
  );
}

export function SubmitConfirmationDialog({
  open,
  waiting,
  unanswered,
  error,
  onCancel,
  onSubmit,
}: {
  open: boolean;
  waiting: boolean;
  unanswered: number;
  error: string;
  onCancel: () => void;
  onSubmit: () => void;
}) {
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    if (open && !ref.current?.open) ref.current?.showModal();
    if (!open && ref.current?.open) ref.current.close();
  }, [open]);

  return (
    <dialog
      ref={ref}
      className="submit-dialog"
      aria-labelledby="submit-title"
      aria-describedby="submit-description"
      onCancel={(event) => {
        event.preventDefault();
        if (!waiting) onCancel();
      }}
    >
      <span className="state-icon">
        <CircleAlert aria-hidden="true" />
      </span>
      <h2 id="submit-title">{ta.finish}</h2>
      <p id="submit-description">{ta.confirm}</p>
      {unanswered > 0 && <p className="submit-warning">{ta.remaining(unanswered)}</p>}
      {error && (
        <p className="inline-error" role="alert">
          {error}
        </p>
      )}
      <div className="dialog-actions">
        <button className="button secondary" disabled={waiting} onClick={onCancel}>
          {ta.keepPracticing}
        </button>
        <button className="button primary" disabled={waiting} onClick={onSubmit}>
          {waiting ? ta.sending : ta.submit}
        </button>
      </div>
    </dialog>
  );
}
