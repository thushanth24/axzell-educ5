export type Answers = Record<string, number>;
export type Question = { id: string; text: string; options: string[] };
export type Exercise = {
  id: string; day: number; date: string; questions: Question[];
  answers: Answers; revision: number; submitted: boolean;
};
export type History = {
  id: string; day: number; date: string; grade: 4 | 5;
  marks: number; correct: number; incorrect: number; unanswered: number;
};
export type Result = History & {
  reviews: (Question & { selected: number | null; correctOption: number; explanation: string })[];
};
export type Dashboard = { grade: 4 | 5 | null; date: string; exercise: Exercise | null; history: History[] };
export type WriteResult = { status: "saved" | "conflict"; answers: Answers; revision: number }
  | { status: "submitted"; result: Result };

export type MathApi = {
  user(): Promise<string | null>;
  signIn(email: string, password: string): Promise<void>;
  signOut(student: string): Promise<void>;
  dashboard(student: string): Promise<Dashboard>;
  save(student: string, id: string, changes: Answers): Promise<WriteResult>;
  submit(student: string, id: string, revision: number): Promise<WriteResult>;
  result(student: string, id: string): Promise<Result | null>;
};

export type DraftStore = {
  read(key: string): Promise<Answers>;
  write(key: string, answers: Answers): Promise<void>;
};

type Screen = "loading" | "sign-in" | "dashboard" | "exercise" | "result";
type Issue = "loading" | "signIn" | "signOut" | "save" | "submit" | "conflict" | "result";
type State = {
  screen: Screen; dashboard: Dashboard | null; result: Result | null; index: number;
  pending: Answers; busy: boolean; syncing: boolean; issue: Issue | null;
};
const initial: State = {
  screen: "loading", dashboard: null, result: null, index: 0,
  pending: {}, busy: false, syncing: false, issue: null,
};

function hasAnswers(answers: Answers) {
  return Object.keys(answers).length > 0;
}

export function createMathSession(api: MathApi, drafts: DraftStore) {
  let state = initial;
  let studentId: string | null = null;
  let draftKey: string | null = null;
  let timer: ReturnType<typeof setTimeout> | undefined;
  let localWrites = Promise.resolve();
  let syncing: Promise<boolean> | undefined;
  const listeners = new Set<() => void>();

  function update(next: Partial<State>) {
    state = { ...state, ...next };
    for (const listener of listeners) listener();
  }

  function persist(answers: Answers) {
    const key = draftKey;
    if (!key) return;
    localWrites = localWrites.catch(() => undefined).then(() => drafts.write(key, answers));
    void localWrites.catch(() => {
      if (draftKey === key && hasAnswers(state.pending)) update({ issue: "save" });
    });
  }

  function setDraft(snapshot: { answers: Answers; revision: number }, pending: Answers) {
    const dashboard = state.dashboard;
    if (!dashboard?.exercise) return;
    update({ dashboard: { ...dashboard, exercise: { ...dashboard.exercise, ...snapshot } }, pending });
    persist(pending);
  }

  function showSubmitted(result: Result) {
    const dashboard = state.dashboard;
    if (!dashboard?.exercise) return;
    const history = [result, ...dashboard.history.filter(({ id }) => id !== result.id)];
    persist({});
    update({
      screen: "result", result, issue: null, pending: {},
      dashboard: { ...dashboard, history, exercise: { ...dashboard.exercise, submitted: true } },
    });
  }

  function sync(): Promise<boolean> {
    clearTimeout(timer);
    if (syncing) return syncing;
    const exercise = state.dashboard?.exercise;
    const student = studentId;
    if (!student || !exercise || exercise.submitted || !hasAnswers(state.pending)) {
      if (state.issue === "save") update({ issue: null });
      return Promise.resolve(true);
    }

    update({ syncing: true });
    syncing = (async () => {
      try {
        while (hasAnswers(state.pending)) {
          const changes = state.pending;
          const reply = await api.save(student, exercise.id, changes);
          if (reply.status === "submitted") {
            showSubmitted(reply.result);
            return true;
          }
          const remaining = { ...state.pending };
          for (const [id, answer] of Object.entries(changes)) {
            if (remaining[id] === answer) delete remaining[id];
          }
          setDraft({ answers: reply.answers, revision: reply.revision }, remaining);
        }
        if (state.issue === "save") update({ issue: null });
        return true;
      } catch {
        update({ issue: "save" });
        return false;
      } finally {
        syncing = undefined;
        update({ syncing: false });
      }
    })();
    return syncing;
  }

  async function loadDashboard(student: string) {
    const dashboard = await api.dashboard(student);
    const exercise = dashboard.exercise;
    draftKey = exercise ? "axzell-math:" + student + ":" + exercise.id + ":" + exercise.date : null;
    let pending: Answers = {};
    let issue: Issue | null = null;
    if (draftKey && exercise && !exercise.submitted) {
      try {
        const stored = await drafts.read(draftKey);
        for (const question of exercise.questions) {
          const choice = stored[question.id];
          if (Number.isInteger(choice) && choice >= 1 && choice <= 4) pending[question.id] = choice;
        }
      } catch {
        issue = "save";
      }
    }
    studentId = student;
    update({ screen: "dashboard", dashboard, result: null, index: 0, pending, issue });
    if (exercise?.submitted) persist({});
    else void sync();
  }

  return {
    subscribe(listener: () => void) {
      listeners.add(listener);
      return () => { listeners.delete(listener); };
    },
    snapshot: () => state,
    async start() {
      if (state.busy || state.syncing) return;
      clearTimeout(timer);
      update({ screen: "loading", busy: true, issue: null });
      try {
        await localWrites.catch(() => undefined);
        const student = await api.user();
        if (student) await loadDashboard(student);
        else {
          studentId = null;
          draftKey = null;
          update({ ...initial, screen: "sign-in" });
        }
      } catch {
        update({ screen: "loading", issue: "loading" });
      } finally {
        update({ busy: false });
      }
    },
    async signIn(email: string, password: string) {
      if (state.busy) return;
      update({ busy: true, issue: null });
      try {
        await api.signIn(email.trim(), password);
        const student = await api.user();
        if (!student) throw new Error("Missing student");
        await loadDashboard(student);
      } catch {
        update({ issue: "signIn" });
      } finally {
        update({ busy: false });
      }
    },
    async signOut() {
      const student = studentId;
      if (state.busy || !student) return;
      update({ busy: true, issue: null });
      try {
        await sync();
        await localWrites;
        await api.signOut(student);
        studentId = null;
        draftKey = null;
        update({ ...initial, screen: "sign-in" });
      } catch {
        update({ issue: "signOut", busy: false });
      }
    },
    open() {
      if (state.dashboard?.exercise && !state.dashboard.exercise.submitted) {
        update({ screen: "exercise", index: 0, result: null });
      }
    },
    go(index: number) {
      if (index >= 0 && index < (state.dashboard?.exercise?.questions.length ?? 0)) update({ index });
    },
    back() {
      if (state.busy) return;
      update({ screen: "dashboard", result: null, issue: null });
    },
    choose(id: string, option: number) {
      if (state.busy || state.screen !== "exercise" || state.dashboard?.exercise?.submitted) return;
      const pending = { ...state.pending, [id]: option };
      update({ pending, issue: null });
      persist(pending);
      clearTimeout(timer);
      timer = setTimeout(() => void sync(), 250);
    },
    sync,
    async submit() {
      const student = studentId;
      if (state.busy || state.screen !== "exercise" || !student) return false;
      update({ busy: true, issue: null });
      try {
        if (!(await sync())) return false;
        const exercise = state.dashboard?.exercise;
        if (!exercise || exercise.submitted) return true;
        const reply = await api.submit(student, exercise.id, exercise.revision);
        if (reply.status === "submitted") {
          showSubmitted(reply.result);
          return true;
        }
        setDraft({ answers: reply.answers, revision: reply.revision }, {});
        update({ issue: "conflict" });
        return false;
      } catch {
        update({ issue: "submit" });
        return false;
      } finally {
        update({ busy: false });
      }
    },
    async review(id: string) {
      const student = studentId;
      if (state.busy || !student) return;
      update({ busy: true, issue: null });
      try {
        const result = await api.result(student, id);
        if (!result) throw new Error("Missing result");
        update({ screen: "result", result });
      } catch {
        update({ issue: "result" });
      } finally {
        update({ busy: false });
      }
    },
  };
}
