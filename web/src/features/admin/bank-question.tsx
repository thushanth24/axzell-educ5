import { archiveBankQuestion, saveBankQuestion, transitionBankQuestion } from "./bank-actions";
import { difficulties, type BankDetail, type BankQuestion, type Taxonomy } from "./bank-model";
import { QuestionClassification } from "./bank-taxonomy-fields";
import { ActionForm } from "./form";

export function BankSelect({ name, choices, value, placeholder, required = false }: {
  name: string; choices: Record<string, string>; value: string; placeholder?: string; required?: boolean;
}) {
  return (
    <select name={name} defaultValue={value} required={required}>
      {placeholder && <option value="">{placeholder}</option>}
      {Object.entries(choices).map(([key, label]) => <option key={key} value={key}>{label}</option>)}
    </select>
  );
}

function QuestionRevision({ question }: { question: BankQuestion }) {
  return <>
    <input type="hidden" name="id" value={question.id} />
    <input type="hidden" name="version" value={question.version_id} />
    <input type="hidden" name="expected" value={question.updated_at} />
  </>;
}

export function BankQuestionEditor({ taxonomy, question }: { taxonomy: Taxonomy; question?: BankQuestion }) {
  return (
    <ActionForm action={saveBankQuestion}>
      {question && <QuestionRevision question={question} />}
      <QuestionClassification taxonomy={taxonomy} question={question} />
      <label>Difficulty
        <BankSelect name="difficulty" choices={difficulties} value={question?.difficulty ?? ""} placeholder="Choose a difficulty" required />
      </label>
      <label>Question in Tamil<textarea name="text" lang="ta-LK" rows={4} maxLength={1600} required defaultValue={question?.text} /></label>
      <div className="admin-question-options">
        {[1, 2, 3, 4].map((position) => (
          <label key={position}>Option {position}
            <input name={`option${position}`} lang="ta-LK" maxLength={300} required defaultValue={question?.options[position - 1] ?? ""} />
          </label>
        ))}
      </div>
      <label>Correct answer
        <BankSelect name="correct" value={question?.correct?.toString() ?? ""} placeholder="Choose the correct option" required
          choices={{ 1: "Option 1", 2: "Option 2", 3: "Option 3", 4: "Option 4" }} />
      </label>
      <label>Explanation in Tamil<textarea name="explanation" lang="ta-LK" rows={4} maxLength={2000} required defaultValue={question?.explanation ?? ""} /></label>
      <details className="admin-bank-details" open={Boolean(question?.image_url || question?.youtube_id)}>
        <summary>Image and video</summary>
        <div className="admin-bank-fields">
          <label>Image or diagram URL<input name="image" type="url" placeholder="https://" maxLength={1000} defaultValue={question?.image_url ?? ""} /></label>
          <label>Tamil alternative text<input name="alt" lang="ta-LK" maxLength={300} defaultValue={question?.image_alt ?? ""} /></label>
          <label>YouTube video ID<input name="youtube" maxLength={11} defaultValue={question?.youtube_id ?? ""} /></label>
        </div>
      </details>
      <details className="admin-bank-details" open={Boolean(question?.source_reference || question?.source_permission)}>
        <summary>Source and permissions</summary>
        <div className="admin-bank-fields">
          <label>Source reference<textarea name="sourceReference" rows={2} maxLength={500} defaultValue={question?.source_reference ?? ""} /></label>
          <label>Usage or redistribution permissions<textarea name="sourcePermission" rows={2} maxLength={500} defaultValue={question?.source_permission ?? ""} /></label>
        </div>
      </details>
      <button className="admin-button" type="submit">Save draft</button>
    </ActionForm>
  );
}

export function BankQuestionPreview({ question }: { question: BankQuestion }) {
  return (
    <div className="admin-bank-preview">
      <p lang="ta-LK">{question.text}</p>
      {question.image_url && (
        // eslint-disable-next-line @next/next/no-img-element
        <img className="admin-bank-image" src={question.image_url} alt={question.image_alt ?? ""} loading="lazy" referrerPolicy="no-referrer" />
      )}
      {question.options.some(Boolean) ? (
        <ol lang="ta-LK" className="admin-bank-options">
          {question.options.map((option, index) => (
            <li key={index} data-correct={question.correct === index + 1}>
              {option ?? <span lang="en">Missing option</span>} {question.correct === index + 1 && <span lang="en">Correct</span>}
            </li>
          ))}
        </ol>
      ) : <p className="admin-muted">No choices available.</p>}
      {question.explanation && <div><h3>Explanation</h3><p lang="ta-LK">{question.explanation}</p></div>}
    </div>
  );
}

export function BankArchiveForm({ question }: { question: BankDetail }) {
  const archived = question.status === "archived";
  return (
    <details className="admin-bank-details">
      <summary>{archived ? "Restore question" : "Archive question"}</summary>
      <div className="admin-bank-fields">
        <ActionForm action={archiveBankQuestion}>
          <QuestionRevision question={question} />
          <input type="hidden" name="intent" value={archived ? "restore" : "archive"} />
          <label className="admin-check"><input type="checkbox" name="confirm" required />
            {archived ? "Return this question to draft." : "Archive this question and retain its quiz history."}
          </label>
          <button className="admin-button secondary-action" type="submit">{archived ? "Restore draft" : "Archive question"}</button>
        </ActionForm>
      </div>
    </details>
  );
}

export function BankReviewPanel({ question }: { question: BankDetail }) {
  return (
    <div className="admin-bank-fields" style={{ marginTop: "1rem" }}>
      {(question.status === "draft" || question.status === "rejected") && (
        <ActionForm action={transitionBankQuestion}>
          <QuestionRevision question={question} />
          <input type="hidden" name="action" value="submit_for_review" />
          <button className="admin-button" type="submit">Submit for review</button>
        </ActionForm>
      )}

      {question.status === "pending_review" && (
        <>
          <ActionForm action={transitionBankQuestion}>
            <QuestionRevision question={question} />
            <input type="hidden" name="action" value="approve" />
            <label className="admin-check">
              <input type="checkbox" name="factualVerified" required />
              Confirm factual and educational accuracy (teacher verification).
            </label>
            <button className="admin-button" type="submit">Approve version {question.version}</button>
          </ActionForm>
          <details className="admin-bank-details">
            <summary>Reject question</summary>
            <div className="admin-bank-fields">
              <ActionForm action={transitionBankQuestion}>
                <QuestionRevision question={question} />
                <input type="hidden" name="action" value="reject" />
                <label>Rejection reason<textarea name="reason" rows={2} maxLength={500} required /></label>
                <button className="admin-button secondary-action" type="submit">Reject version {question.version}</button>
              </ActionForm>
            </div>
          </details>
        </>
      )}

      {question.status === "approved" && (
        <details className="admin-bank-details">
          <summary>Revoke approval</summary>
          <div className="admin-bank-fields">
            <ActionForm action={transitionBankQuestion}>
              <QuestionRevision question={question} />
              <input type="hidden" name="action" value="revoke" />
              <label>Reason for revocation<textarea name="reason" rows={2} maxLength={500} required /></label>
              <button className="admin-button secondary-action" type="submit">Revoke approval</button>
            </ActionForm>
          </div>
        </details>
      )}
    </div>
  );
}
