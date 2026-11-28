import type { MathQuestion, Question, QuizQuestion } from "./data";

function QuestionFields({ position, quiz, math, locked }: {
  position: number; quiz?: QuizQuestion; math?: MathQuestion; locked: boolean;
}) {
  const question: Question | undefined = quiz ?? math;
  const prefix = `q${position}`;
  return (
    <details className="admin-question">
      <summary><span>Question {position}</span><span dir="auto">{question?.text || "Empty"}</span></summary>
      <fieldset className="admin-question-fields" disabled={locked}>
        <label>Question prompt<textarea name={`${prefix}-text`} dir="auto" rows={3} maxLength={1600} defaultValue={question?.text} /></label>
        <div className="admin-question-options">
          {[1, 2, 3, 4].map((choice) => (
            <label key={choice}>Choice {choice}<input name={`${prefix}-option${choice}`} dir="auto" maxLength={300} defaultValue={question?.options[choice - 1] ?? ""} /></label>
          ))}
        </div>
        <label>Correct choice
          <select name={`${prefix}-correct`} defaultValue={question?.correct ?? ""}>
            <option value="">Choose an answer</option>
            {[1, 2, 3, 4].map((choice) => <option key={choice} value={choice}>Choice {choice}</option>)}
          </select>
        </label>
        <label>Explanation<textarea name={`${prefix}-explanation`} dir="auto" rows={3} maxLength={2000} defaultValue={question?.explanation ?? ""} /></label>
        {math ? (
          <div className="admin-question-options">
            <label>Topic<input name={`${prefix}-topic`} dir="auto" maxLength={160} defaultValue={math.topic} /></label>
            <label>Source pages<input name={`${prefix}-pages`} maxLength={120} placeholder="e.g. 4, 5" defaultValue={math.pages.join(", ")} /></label>
          </div>
        ) : (
          <div className="admin-question-options">
            <label>Image URL <small>Optional</small><input name={`${prefix}-image`} type="url" maxLength={1000} placeholder="https://" defaultValue={quiz?.image ?? ""} /></label>
            <label>Image alternative text<input name={`${prefix}-alt`} dir="auto" maxLength={300} defaultValue={quiz?.alt ?? ""} /></label>
            <label>YouTube video ID <small>Optional</small><input name={`${prefix}-youtube`} maxLength={11} defaultValue={quiz?.youtube ?? ""} /></label>
          </div>
        )}
        {!locked && question?.text && <label className="admin-check"><input type="checkbox" name={`${prefix}-clear`} />Remove this question on save</label>}
      </fieldset>
    </details>
  );
}

export function QuestionEditor({ questions, limit, locked, kind }: {
  questions: (QuizQuestion | MathQuestion)[]; limit: number; locked: boolean; kind: "quiz" | "math";
}) {
  return (
    <section className="admin-panel">
      <h2>Questions <span className="admin-question-count">{questions.length} of {limit} saved</span></h2>
      {!locked && <p className="admin-muted">Open each question to edit it. You can save a draft with fewer than {limit} questions.</p>}
      <div className="admin-questions">
        {Array.from({ length: limit }, (_, index) => {
          const position = index + 1;
          const question = questions.find((item) => item.position === position);
          return <QuestionFields key={position} position={position} locked={locked}
            quiz={kind === "quiz" ? question as QuizQuestion | undefined : undefined}
            math={kind === "math" ? (question as MathQuestion | undefined) ?? { position, text: "", options: [], correct: null, explanation: "", topic: "", pages: [] } : undefined} />;
        })}
      </div>
    </section>
  );
}
