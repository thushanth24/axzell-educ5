import type { Dashboard, MathApi, Result, WriteResult } from "./session";

type Reply<T> = { data: T; error: unknown };
type Client = {
  auth: {
    getSession(): PromiseLike<Reply<{ session: { user: { id: string }; access_token: string } | null }>>;
    signInWithPassword(credentials: { email: string; password: string }): PromiseLike<{ error: unknown }>;
    signOut(options: { scope: "local" }): PromiseLike<{ error: unknown }>;
  };
  rpc(name: string, args?: Record<string, unknown>): {
    setHeader(name: string, value: string): PromiseLike<Reply<unknown>>;
  };
};

export function createMathApi(getClient: () => Client): MathApi {
  async function currentSession() {
    const { data, error } = await getClient().auth.getSession();
    if (error) throw error;
    return data.session;
  }

  async function rpc<T>(student: string, name: string, args?: Record<string, unknown>) {
    const login = await currentSession();
    if (!login || login.user.id !== student) throw new Error("Student session changed");
    const { data, error } = await getClient().rpc(name, args)
      .setHeader("Authorization", "Bearer " + login.access_token);
    if (error) throw error;
    return data as T;
  }
  return {
    user: async () => (await currentSession())?.user.id ?? null,
    async signIn(email, password) {
      const { error } = await getClient().auth.signInWithPassword({ email, password });
      if (error) throw error;
    },
    async signOut(student) {
      if ((await currentSession())?.user.id !== student) return;
      const { error } = await getClient().auth.signOut({ scope: "local" });
      if (error) throw error;
    },
    dashboard: (student) => rpc<Dashboard>(student, "math_dashboard"),
    save: (student, id, changes) => rpc<WriteResult>(student, "math_save", { p_set: id, p_changes: changes }),
    submit: (student, id, revision) => rpc<WriteResult>(student, "math_submit", { p_set: id, p_revision: revision }),
    result: (student, id) => rpc<Result | null>(student, "math_result", { p_set: id }),
  };
}

export function readDraft(raw: string | null) {
  const parsed = raw ? JSON.parse(raw) : {};
  return parsed && typeof parsed === "object" && !Array.isArray(parsed) ? parsed : {};
}

export function isPublicKey(key: string) {
  if (key.startsWith("sb_publishable_")) return true;
  try {
    const jwt = key.split(".");
    return jwt.length === 3 &&
      JSON.parse(atob(jwt[1].replace(/-/g, "+").replace(/_/g, "/"))).role === "anon";
  } catch {
    return false;
  }
}
