"use client";

import { useEffect, useState } from "react";
import type { Attempt, GradeLevel, Quiz } from "@/types/education";
import { browserAttemptStore, subscribeToAttempts } from "@/lib/quiz/attempt-store";
import { fetchDailyQuiz } from "@/lib/quiz/browser-provider";
import { colomboDate, nextColomboMidnight } from "@/lib/quiz/date";

type DailyState = { state: "loading" | "error" } | { state: "ready"; date: string; quiz: Quiz | null };

export function useDailyQuiz(grade: GradeLevel) {
  const [loaded, setLoaded] = useState<{ grade: GradeLevel; data: DailyState }>({ grade, data: { state: "loading" } });
  const [request, setRequest] = useState(0);
  const data = loaded.grade === grade ? loaded.data : { state: "loading" } as const;

  useEffect(() => {
    const controller = new AbortController();
    let rollover: number | undefined;

    fetchDailyQuiz(grade, AbortSignal.any([controller.signal, AbortSignal.timeout(18000)])).then((payload) => {
      if (controller.signal.aborted) return;
      setLoaded({ grade, data: { state: "ready", ...payload } });
      if (colomboDate() === payload.date) {
        rollover = window.setTimeout(() => setRequest((value) => value + 1), nextColomboMidnight(payload.date) - Date.now() + 1000);
      }
    }).catch(() => {
      if (!controller.signal.aborted) setLoaded({ grade, data: { state: "error" } });
    });

    return () => {
      controller.abort();
      window.clearTimeout(rollover);
    };
  }, [grade, request]);

  return {
    data,
    retry() {
      setLoaded({ grade, data: { state: "loading" } });
      setRequest((value) => value + 1);
    },
  };
}

type LocalState = { state: "loading" | "error" } |
  { state: "ready"; current: Attempt | null; completed: Attempt[] };

export function useLocalAttempts(grade: GradeLevel, quizId?: string): LocalState {
  const [cache, setCache] = useState<{ grade: GradeLevel; quizId?: string; data: LocalState }>();

  useEffect(() => {
    let active = true;

    function refresh() {
      if (!active) return;
      try {
        const store = browserAttemptStore();
        const current = quizId ? store.read(grade, quizId) : null;
        const completed = store.completed(grade);
        setCache({ grade, quizId, data: { state: "ready", current, completed } });
      } catch {
        setCache({ grade, quizId, data: { state: "error" } });
      }
    }

    queueMicrotask(refresh);
    const unsubscribe = subscribeToAttempts(refresh);
    return () => { active = false; unsubscribe(); };
  }, [grade, quizId]);

  return cache?.grade === grade && cache.quizId === quizId ? cache.data : { state: "loading" };
}
