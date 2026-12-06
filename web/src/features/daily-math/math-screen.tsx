"use client";

import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import Link from "next/link";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { createMathApi, isPublicKey, readDraft } from "@math/api";
import { createMathSession, type Result } from "@math/session";
import { math } from "@math/copy";
import { formatQuizDate } from "@/lib/quiz/date";
import styles from "./math.module.css";

let client: SupabaseClient | undefined;
const api = createMathApi(() => {
  if (client) return client;
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  if (!url || !key || !isPublicKey(key)) throw new Error("Public Supabase credentials required");
  client = createClient(url, key, {
    auth: { detectSessionInUrl: false },
    global: { fetch: (input, init) => fetch(input, { ...init, cache: "no-store", signal: AbortSignal.timeout(15000) }) },
  });
  return client;
});

export function MathScreen() {
  const [session] = useState(() => createMathSession(api, {
    read: async (key) => readDraft(localStorage.getItem(key)),
    write: async (key, answers) => {
      if (Object.keys(answers).length) localStorage.setItem(key, JSON.stringify(answers));
      else localStorage.removeItem(key);
    },
  }));
  const state = useSyncExternalStore(session.subscribe, session.snapshot, session.snapshot);
  const [confirming, setConfirming] = useState(false);
  const questionHeading = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    void session.start();
    function reconnect() { void session.sync(); }
    window.addEventListener("online", reconnect);
    return () => window.removeEventListener("online", reconnect);
  }, [session]);
  useEffect(() => {
    if (state.screen !== "exercise") return;
    questionHeading.current?.focus({ preventScroll: true });
    questionHeading.current?.scrollIntoView({ block: "start" });
  }, [state.screen, state.index]);

  const dashboard = state.dashboard;
  const exercise = dashboard?.exercise;
  const answers = { ...exercise?.answers, ...state.pending };
  const answered = Object.keys(answers).length;
  const question = exercise?.questions[state.index];

  return <div className={`shell portal-content ${styles.shell}`}>
    {state.issue && <div className={`panel ${styles.alert}`} role="alert">
      <p>{math.issues[state.issue]}</p>
      {state.issue === "save" && <button type="button" className="button secondary"
        disabled={state.busy || state.syncing} onClick={() => void session.sync()}>{math.retry}</button>}
    </div>}
    {state.screen === "loading" && <div className={`panel ${styles.panel}`}>
      {state.issue ? <button className="button secondary" onClick={() => void session.start()}>{math.retry}</button>
        : <p role="status">{math.loading}</p>}
    </div>}
    {state.screen === "sign-in" && <form className={`panel ${styles.panel}`} onSubmit={(event) => {
      event.preventDefault();
      const form = new FormData(event.currentTarget);
      void session.signIn(String(form.get("email")), String(form.get("password")));
    }}>
      <h2 lang="en">{math.signIn}</h2>
      <p>{math.accountHint}</p>
      <p className={styles.hint}>{math.credentialsHelp}</p>
      <label lang="en">{math.email}<input name="email" type="email" autoComplete="username" maxLength={320} required /></label>
      <label lang="en">{math.password}<input name="password" type="password" autoComplete="current-password" required /></label>
      <button className="button primary" disabled={state.busy} lang="en">{state.busy ? math.loading : math.signIn}</button>
      <div className={styles.freeLessonBox}>
        <p>{math.lessonPrompt}</p>
        <Link className="button secondary" href="/resources/math">{math.lessonLink}</Link>
      </div>
    </form>}
    {state.screen === "dashboard" && dashboard && <>
      <section className={`panel ${styles.panel}`}>
        <div className={styles.row}>
          <h2>{dashboard.grade ? math.grade(dashboard.grade) : math.today}</h2>
          <button className="button secondary" disabled={state.busy} onClick={() => void session.signOut()}>{math.signOut}</button>
        </div>
        {!dashboard.grade ? <p>{math.noGrade}</p> : !exercise ? <>
          <p>{math.noExercise}</p>
          <button className="button secondary" onClick={() => void session.start()}>{math.retry}</button>
        </> : <>
          <p>{math.day(exercise.day)} · <time dateTime={exercise.date}>{formatQuizDate(exercise.date)}</time></p>
          <button className="button primary" disabled={state.busy} onClick={() => {
            if (exercise.submitted) void session.review(exercise.id);
            else { setConfirming(false); session.open(); }
          }}>{exercise.submitted ? math.review : answered ? math.resume : math.begin}</button>
        </>}
      </section>
      <section className={`panel ${styles.panel}`}>
        <h2>{math.history}</h2>
        {!dashboard.history.length && <p>{math.noHistory}</p>}
        {dashboard.history.map((item) => <div key={item.id} className={styles.historyRow}>
          <div><strong>{math.grade(item.grade)} · {math.day(item.day)}</strong>
            <p><time dateTime={item.date}>{formatQuizDate(item.date)}</time> · {math.marks(item.marks)}</p>
            <p className="muted">{math.correct} {item.correct} · {math.incorrect} {item.incorrect}</p>
          </div>
          <button className="button secondary" disabled={state.busy}
            onClick={() => void session.review(item.id)}>{math.review}</button>
        </div>)}
      </section>
    </>}
    {state.screen === "exercise" && exercise && question && <>
      <section className={`panel ${styles.panel}`}>
        <div className={styles.row}>
          <h2 ref={questionHeading} tabIndex={-1}>{math.question} {state.index + 1} / {exercise.questions.length}</h2>
          <button type="button" className="button secondary" disabled={state.busy} onClick={session.back}>{math.back}</button>
        </div>
        <p>{math.answered} {answered} / {exercise.questions.length}</p>
        <progress className="progress-bar" aria-label={math.answered} value={answered} max={exercise.questions.length} />
        <fieldset className={styles.options} disabled={state.busy} key={question.id}>
          <legend>{question.text}</legend>
          {question.options.map((option, index) => <label className="answer-option" key={option}>
            <input type="radio" name={question.id} checked={answers[question.id] === index + 1}
              onChange={() => session.choose(question.id, index + 1)} />
            <span aria-hidden="true" className="option-letter">{math.letters[index]}</span>
            <span>{option}</span><span aria-hidden="true" className="radio-indicator" />
          </label>)}
        </fieldset>
        <div className={styles.row}>
          <button className="button secondary" disabled={state.index === 0 || state.busy}
            onClick={() => session.go(state.index - 1)}>{math.previous}</button>
          <button className="button secondary" disabled={state.index === exercise.questions.length - 1 || state.busy}
            onClick={() => session.go(state.index + 1)}>{math.next}</button>
        </div>
        <p className="muted" role="status">{state.syncing || Object.keys(state.pending).length
          ? state.issue === "save" ? "" : math.saving : answered > 0 ? math.saved : ""}</p>
      </section>
      <section className={`panel ${styles.panel}`}>
        <h2>{math.questionList}</h2>
        <div className={styles.navigator}>
          {exercise.questions.map(({ id }, index) => <button key={id} className="button secondary"
            data-answered={Boolean(answers[id])} aria-current={index === state.index ? "step" : undefined}
            aria-label={`${math.question} ${index + 1}${answers[id] ? " · " + math.answered : " · " + math.unanswered}`}
            disabled={state.busy} onClick={() => session.go(index)}>{index + 1}</button>)}
        </div>
        {confirming ? <div className={styles.confirm}>
          <p>{math.confirm}</p>
          <p>{math.unanswered} {exercise.questions.length - answered}</p>
          <div className={styles.row}>
            <button className="button primary" disabled={state.busy} onClick={async () => {
              await session.submit();
              setConfirming(false);
            }}>{state.busy ? math.loading : math.submit}</button>
            <button className="button secondary" disabled={state.busy} onClick={() => setConfirming(false)}>{math.cancel}</button>
          </div>
        </div> : <button className="button primary" onClick={() => setConfirming(true)}>{math.submit}</button>}
      </section>
    </>}
    {state.screen === "result" && state.result && <ResultView result={state.result} back={session.back} />}
  </div>;
}

function ResultView({ result, back }: { result: Result; back: () => void }) {
  return <>
    <section className={`panel ${styles.panel} ${styles.score}`}>
      <div className={styles.row}><h2>{math.result}</h2><button className="button secondary" onClick={back}>{math.back}</button></div>
      <p>{math.grade(result.grade)} · {math.day(result.day)} · <time dateTime={result.date}>{formatQuizDate(result.date)}</time></p>
      <strong>{math.marks(result.marks)}</strong>
      <p>{math.correct} {result.correct} · {math.incorrect} {result.incorrect} · {math.unanswered} {result.unanswered}</p>
    </section>
    {result.reviews.map((review, index) => <article className={`panel ${styles.panel}`} key={review.id}>
      <p className="quiz-counter">{math.question} {index + 1} / {result.reviews.length}</p>
      <h3>{review.text}</h3>
      <p className={review.selected === review.correctOption ? "answer-correct" : review.selected ? "answer-incorrect" : "answer-unanswered"}>
        {math.yourAnswer} · {review.selected ? review.options[review.selected - 1] : math.blank}
      </p>
      <p className="answer-correct">{math.correctAnswer} · {review.options[review.correctOption - 1]}</p>
      <div className="explanation"><h3>{math.explanation}</h3><p>{review.explanation}</p></div>
    </article>)}
  </>;
}
