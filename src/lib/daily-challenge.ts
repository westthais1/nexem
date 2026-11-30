/**
 * Desafio Diário Nexem — sessão travada de 10 questões por dia.
 * Estado local do navegador (mesma abordagem do sistema de XP).
 */

import { questionsSupabase } from "@/lib/external-supabase";
import { SUBJECTS, subjectOf } from "@/lib/mastery";
import {
  TRACKS,
  clampTheta as clampTrack,
  defaultTracks,
  trackOf,
  type TrackKey,
  type Tracks,
} from "@/lib/progress";

export const DAILY_TOTAL = 10;
const THETA_KEY = "nexem-theta-v1";
const SESSION_KEY = "nexem-daily-v1";
export const DAILY_EVENT = "nexem-daily-change";
export const DEFAULT_THETA = 50;

export type DailyQuestion = {
  id: number | string;
  enunciado: string;
  opcao_a: string;
  opcao_b: string;
  opcao_c: string;
  opcao_d: string;
  opcao_e: string;
  resposta_correta: string;
  area_conhecimento: string | null;
  materia: string | null;
  dificuldade: number | null;
  explicacao: string | null;
  imagem_url: string | null;
};

export type DailyAnswer = {
  questionId: string;
  letra: string;
  correto: boolean;
  dificuldade: number;
  /** Trilha (área) da questão, para calibrar o theta certo. */
  track?: TrackKey | null;
};

export type DailySession = {
  date: string;
  theta: number;
  /** Níveis por trilha no início da sessão (âncora vinda do banco). */
  thetas?: Tracks;
  questionIds: string[];
  answers: DailyAnswer[];
  completed: boolean;
  /** XP creditado ao concluir (evita crédito duplicado). */
  rewarded: boolean;
  /** Progresso já gravado no banco ao final da sessão. */
  saved?: boolean;
};

const COLUMNS =
  "id,enunciado,opcao_a,opcao_b,opcao_c,opcao_d,opcao_e,resposta_correta,area_conhecimento,materia,dificuldade,explicacao,imagem_url";

export function todayKey(): string {
  return new Date().toISOString().slice(0, 10);
}

export function clampTheta(v: number): number {
  return Math.min(100, Math.max(1, Math.round(v)));
}

/** Nível de proficiência (theta) guardado do estudante. */
export function readTheta(): number {
  if (typeof window === "undefined") return DEFAULT_THETA;
  const raw = Number(window.localStorage.getItem(THETA_KEY));
  return Number.isFinite(raw) && raw > 0 ? clampTheta(raw) : DEFAULT_THETA;
}

export function writeTheta(value: number) {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(THETA_KEY, String(clampTheta(value)));
}

export function readSession(): DailySession | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(SESSION_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as DailySession;
    if (parsed?.date !== todayKey()) return null;
    return {
      date: parsed.date,
      theta: clampTheta(Number(parsed.theta) || DEFAULT_THETA),
      questionIds: Array.isArray(parsed.questionIds) ? parsed.questionIds.map(String) : [],
      answers: Array.isArray(parsed.answers) ? parsed.answers : [],
      ...(parsed.thetas ? { thetas: { ...defaultTracks(), ...parsed.thetas } } : {}),
      completed: Boolean(parsed.completed),
      rewarded: Boolean(parsed.rewarded),
      saved: Boolean(parsed.saved),
    };
  } catch {
    return null;
  }
}

export function writeSession(session: DailySession) {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(SESSION_KEY, JSON.stringify(session));
  window.dispatchEvent(new CustomEvent<DailySession>(DAILY_EVENT, { detail: session }));
}

export function diffOf(q: DailyQuestion, fallback = DEFAULT_THETA): number {
  const d = Number(q.dificuldade);
  return Number.isFinite(d) && d > 0 ? clampTheta(d) : fallback;
}

/** Banco unificado de questões: só buscamos linhas desta prova. */
export const BANCO_GERAL = "Banco Geral Nexem";

export async function fetchDailyPool(): Promise<DailyQuestion[]> {
  const { data, error } = await questionsSupabase
    .from("enem_provas")
    .select(COLUMNS)
    .eq("nome_prova", BANCO_GERAL);
  if (error) throw new Error(`Erro ao carregar as questões do desafio: ${error.message}`);
  return (data ?? []) as DailyQuestion[];
}

/** Alvos da sessão: 2 aquecimento (θ−15), 6 no nível (θ) e 2 desafio final (θ+15). */
export function dailyTargets(theta: number): number[] {
  const warm = clampTheta(theta - 15);
  const real = clampTheta(theta);
  const boss = clampTheta(theta + 15);
  return [warm, warm, real, real, real, real, real, real, boss, boss];
}

export type Phase = "Aquecimento" | "Seu nível" | "Chefe final";

export function phaseOf(index: number): Phase {
  if (index < 2) return "Aquecimento";
  if (index < 8) return "Seu nível";
  return "Chefe final";
}

/**
 * Monta a sessão do dia: para cada alvo, escolhe a questão mais próxima em
 * dificuldade, alternando as áreas para garantir mistura de matérias.
 */
export function buildDailySet(pool: DailyQuestion[], theta: number): DailyQuestion[] {
  const targets = dailyTargets(theta);
  const used = new Set<string>();
  const picked: DailyQuestion[] = [];
  const areas = [...new Set(pool.map((q) => q.area_conhecimento?.trim() || "Sem área"))];

  targets.forEach((target, i) => {
    const areaPreferida = areas.length > 0 ? areas[i % areas.length] : null;
    const candidatos = pool.filter((q) => !used.has(String(q.id)));
    if (candidatos.length === 0) return;
    const daArea = candidatos.filter(
      (q) => (q.area_conhecimento?.trim() || "Sem área") === areaPreferida,
    );
    const lista = daArea.length > 0 ? daArea : candidatos;
    const escolhida = lista.reduce((melhor, q) =>
      Math.abs(diffOf(q) - target) < Math.abs(diffOf(melhor) - target) ? q : melhor,
    );
    used.add(String(escolhida.id));
    picked.push(escolhida);
  });

  return picked;
}

/** Deslocamento por posição: aquecimento (−15), nível real (0) e chefe final (+15). */
export function offsetOf(index: number): number {
  if (index < 2) return -15;
  if (index < 8) return 0;
  return 15;
}

/**
 * Monta a sessão do dia usando o nível salvo de CADA trilha como âncora:
 * alterna as quatro áreas e busca a questão mais próxima do alvo daquela trilha.
 */
export function buildDailySetFromTracks(pool: DailyQuestion[], tracks: Tracks): DailyQuestion[] {
  const used = new Set<string>();
  const picked: DailyQuestion[] = [];

  for (let i = 0; i < DAILY_TOTAL; i += 1) {
    const trilha = TRACKS[i % TRACKS.length] as TrackKey;
    const alvo = clampTrack((tracks[trilha] ?? DEFAULT_THETA) + offsetOf(i));
    const candidatos = pool.filter((q) => !used.has(String(q.id)));
    if (candidatos.length === 0) break;
    const daTrilha = candidatos.filter((q) => trackOf(q.area_conhecimento) === trilha);
    const lista = daTrilha.length > 0 ? daTrilha : candidatos;
    const escolhida = lista.reduce((melhor, q) =>
      Math.abs(diffOf(q, alvo) - alvo) < Math.abs(diffOf(melhor, alvo) - alvo) ? q : melhor,
    );
    used.add(String(escolhida.id));
    picked.push(escolhida);
  }

  return picked;
}

/**
 * Histórico de questões já respondidas (anti-repetição).
 * Guardado localmente porque o banco ainda não tem a tabela `historico_simulado`.
 */
const HISTORY_KEY = "nexem-historico-simulado-v1";

export function readHistory(): string[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(HISTORY_KEY);
    const arr = raw ? (JSON.parse(raw) as unknown[]) : [];
    return Array.isArray(arr) ? arr.map(String) : [];
  } catch {
    return [];
  }
}

export function pushHistory(ids: Array<string | number>) {
  if (typeof window === "undefined") return;
  const set = new Set([...readHistory(), ...ids.map(String)]);
  window.localStorage.setItem(HISTORY_KEY, JSON.stringify([...set]));
}

/**
 * Sessão diária completa: 2 Natureza, 2 Humanas, 2 Linguagens, 2 Matemática
 * (slots 1–2 em θ−15, 3–8 em θ) e 2 coringas globais de alto nível (dificuldade > 75).
 * Questões já respondidas antes (histórico) são excluídas do sorteio.
 */
export function buildProgressiveDailySet(
  pool: DailyQuestion[],
  tracks: Tracks,
  excludedIds: string[] = [],
): DailyQuestion[] {
  const excluded = new Set(excludedIds.map(String));
  let disponiveis = pool.filter((q) => !excluded.has(String(q.id)));
  // Se o histórico já consumiu quase tudo, libera o banco inteiro novamente.
  if (disponiveis.length < DAILY_TOTAL) disponiveis = [...pool];

  const used = new Set<string>();
  const picked: DailyQuestion[] = [];

  const pick = (lista: DailyQuestion[], alvo: number) => {
    const candidatos = lista.filter((q) => !used.has(String(q.id)));
    if (candidatos.length === 0) return null;
    const escolhida = candidatos.reduce((melhor, q) =>
      Math.abs(diffOf(q, alvo) - alvo) < Math.abs(diffOf(melhor, alvo) - alvo) ? q : melhor,
    );
    used.add(String(escolhida.id));
    picked.push(escolhida);
    return escolhida;
  };

  // Slots 1–8: duas questões de cada área (as duas primeiras em modo aquecimento).
  const ordem: TrackKey[] = [
    "natureza",
    "humanas",
    "linguagens",
    "matematica",
    "natureza",
    "humanas",
    "linguagens",
    "matematica",
  ];
  ordem.forEach((trilha, i) => {
    const base = tracks[trilha] ?? DEFAULT_THETA;
    const alvo = clampTrack(base + (i < 2 ? -15 : 0));
    const daTrilha = disponiveis.filter((q) => trackOf(q.area_conhecimento) === trilha);
    pick(daTrilha.length > 0 ? daTrilha : disponiveis, alvo);
  });

  // Slots 9–10: coringas globais de alto nível (dificuldade > 75).
  const mediaBoss = clampTrack(
    TRACKS.reduce((s, t) => s + (tracks[t] ?? DEFAULT_THETA), 0) / TRACKS.length + 15,
  );
  for (let i = 0; i < 2; i += 1) {
    const dificeis = disponiveis.filter((q) => diffOf(q, 0) > 75 && !used.has(String(q.id)));
    pick(dificeis.length > 0 ? dificeis : disponiveis, Math.max(76, mediaBoss));
  }

  return picked;
}

/* ------------------------------------------------------------------ *
 * Anti-repetição persistente (public.historico_desafios)
 * ------------------------------------------------------------------ */

/** Todas as questões que este estudante já respondeu (qualquer dia). */
export async function fetchAnsweredQuestionIds(userId: string): Promise<string[]> {
  if (!userId) return [];
  const { data, error } = await questionsSupabase
    .from("historico_desafios")
    .select("question_id")
    .eq("user_id", userId);
  if (error) {
    console.error("[Desafio] Falha ao ler o histórico", error.message);
    return [];
  }
  return (data ?? []).map((r: { question_id: number | string }) => String(r.question_id));
}

/** Trava a questão para sempre assim que o estudante a conclui. */
export async function recordAnsweredQuestion(
  userId: string,
  questionId: string | number,
  acertou: boolean,
): Promise<void> {
  if (!userId) return;
  const { error } = await questionsSupabase.from("historico_desafios").insert({
    user_id: userId,
    question_id: Number(questionId),
    acertou,
  });
  if (error) console.error("[Desafio] Falha ao gravar o histórico", error.message);
}

/* ------------------------------------------------------------------ *
 * Seleção progressiva com faixas de dificuldade garantidas
 * ------------------------------------------------------------------ */

const MIN_BRACKET_ROWS = 3;

function inBracket(q: DailyQuestion, target: number, width: number): boolean {
  const d = diffOf(q, target);
  return d >= clampTheta(target - width) && d <= clampTheta(target + width);
}

function randomOf<T>(list: T[], random: () => number = Math.random): T | null {
  if (list.length === 0) return null;
  return list[Math.floor(random() * list.length)] ?? null;
}

/**
 * Escolhe UMA questão do banco para o slot: faixa ±5 → se tiver menos de 3
 * opções, abre para ±15 → depois a mais próxima da trilha → qualquer área.
 */
export function pickFromPool(
  pool: DailyQuestion[],
  target: number,
  excluded: Set<string>,
  track: TrackKey | null,
  random: () => number = Math.random,
): DailyQuestion | null {
  const candidatas = pool.filter(
    (q) => !excluded.has(String(q.id)) && (!track || trackOf(q.area_conhecimento) === track),
  );
  const estreita = candidatas.filter((q) => inBracket(q, target, 5));
  if (estreita.length >= MIN_BRACKET_ROWS) return randomOf(estreita, random);
  const larga = candidatas.filter((q) => inBracket(q, target, 15));
  if (larga.length >= MIN_BRACKET_ROWS) return randomOf(larga, random);
  if (estreita.length > 0) return randomOf(estreita, random);
  if (larga.length > 0) return randomOf(larga, random);
  if (candidatas.length > 0) {
    return candidatas.reduce((melhor, q) =>
      Math.abs(diffOf(q, target) - target) < Math.abs(diffOf(melhor, target) - target) ? q : melhor,
    );
  }
  // Sem a trilha: tenta qualquer área.
  if (track) return pickFromPool(pool, target, excluded, null, random);
  return null;
}

/** Alvo de dificuldade de cada slot: 1–2 θ−15, 3–8 θ, 9–10 θ+15. */
export function slotTarget(index: number, tracks: Tracks, track: TrackKey | null): number {
  const base =
    track != null
      ? (tracks[track] ?? DEFAULT_THETA)
      : TRACKS.reduce((s, t) => s + (tracks[t] ?? DEFAULT_THETA), 0) / TRACKS.length;
  return clampTrack(base + offsetOf(index));
}

const SLOT_TRACKS: Array<TrackKey | null> = [
  "natureza",
  "humanas",
  "linguagens",
  "matematica",
  "natureza",
  "humanas",
  "linguagens",
  "matematica",
  null,
  null,
];

/** Gabarito válido (A–E) depois de limpar espaços e quebras de linha. */
function hasAnswerKey(q: DailyQuestion): boolean {
  return ["A", "B", "C", "D", "E"].includes((q.resposta_correta ?? "").trim().toUpperCase());
}

/**
 * Monta as 10 questões do dia a partir do banco já carregado. Prioriza
 * questões inéditas; só repete questões já respondidas quando as inéditas
 * acabam, para o desafio nunca travar. Nunca repete dentro do mesmo dia.
 */
export function buildDailySetFromPool(
  pool: DailyQuestion[],
  tracks: Tracks,
  answeredIds: string[],
  random: () => number = Math.random,
  focus: string[] = [],
): DailyQuestion[] {
  const validas = pool.filter(hasAnswerKey);
  const respondidas = new Set(answeredIds.map(String));
  const hoje = new Set<string>();
  const escolhidas: DailyQuestion[] = [];

  for (let i = 0; i < DAILY_TOTAL; i += 1) {
    const track = SLOT_TRACKS[i] ?? null;
    const alvo = slotTarget(i, tracks, track);
    const q =
      pickFocused(validas, focus[FOCUS_SLOTS.indexOf(i)], tracks, i, respondidas, hoje, random) ??
      pickFromPool(validas, alvo, new Set([...respondidas, ...hoje]), track, random) ??
      pickFromPool(validas, alvo, hoje, track, random);
    if (!q) continue;
    hoje.add(String(q.id));
    escolhidas.push(q);
  }

  return escolhidas;
}

/** Slots do bloco "Seu nível" que reforçam as matérias do perfil do aluno. */
export const FOCUS_SLOTS = [6, 7];

/** Questão da matéria em foco, no nível do aluno naquela área (inédita se possível). */
function pickFocused(
  pool: DailyQuestion[],
  slug: string | undefined,
  tracks: Tracks,
  index: number,
  respondidas: Set<string>,
  hoje: Set<string>,
  random: () => number,
): DailyQuestion | null {
  if (!slug) return null;
  const track = SUBJECTS.find((s) => s.slug === slug)?.track;
  if (!track) return null;
  const daMateria = pool.filter((q) => subjectOf(q.materia, q.area_conhecimento)?.slug === slug);
  const alvo = slotTarget(index, tracks, track);
  return (
    pickFromPool(daMateria, alvo, new Set([...respondidas, ...hoje]), track, random) ??
    pickFromPool(daMateria, alvo, hoje, track, random)
  );
}

/** Lê o banco de questões (tabela enem_provas) uma vez e monta o desafio. */
export async function buildDailySetFromDb(
  tracks: Tracks,
  answeredIds: string[],
  focus: string[] = [],
): Promise<DailyQuestion[]> {
  const pool = await fetchDailyPool();
  return buildDailySetFromPool(pool, tracks, answeredIds, Math.random, focus);
}

/** Precisão das últimas 5 respostas (janela móvel). */
export function rollingAccuracy(answers: DailyAnswer[]): number {
  const janela = answers.slice(-5);
  if (janela.length === 0) return 0.6;
  return janela.filter((a) => a.correto).length / janela.length;
}

/**
 * Calibração contínua com janela móvel de 5 respostas:
 * acerto consistente +12, acerto isolado +6, erro consistente −6, erro em série −12.
 */
export function applyVelocity(tracks: Tracks, answers: DailyAnswer[]): Tracks {
  const next: Tracks = { ...tracks };
  answers.forEach((a, i) => {
    const trilha = a.track;
    if (!trilha) return;
    const acc = rollingAccuracy(answers.slice(0, i + 1));
    const delta = a.correto ? (acc >= 0.6 ? 12 : 6) : acc < 0.4 ? -12 : -6;
    next[trilha] = clampTrack(next[trilha] + delta);
  });
  return next;
}


export { gradeDaily, type DailyResult } from "./daily-diagnosis";
