import type { AgentSheet, SheetQuestion } from '../../shared/api/models';

/** What the owner answered, by question id. A missing or empty answer writes nothing. */
export type SheetAnswers = Readonly<Record<string, string>>;

/** The questions to show for these answers: a detail waits until its question makes it relevant. */
export function visibleQuestions(questions: readonly SheetQuestion[], answers: SheetAnswers): SheetQuestion[] {
  return questions.filter(({ detailOf }) => !detailOf || detailOf.values.includes(answers[detailOf.id] ?? ''));
}

/** The sheet's text for these answers, one sentence each; unanswered questions leave no trace. */
export function composeSheet(questions: readonly SheetQuestion[], answers: SheetAnswers): string {
  const visible = visibleQuestions(questions, answers);
  return visible
    .filter((q) => !q.detailOf)
    .map((q) => {
      const sentence = writtenBy(q, answers);
      if (!sentence) return '';
      const details = visible.filter((d) => d.detailOf?.id === q.id).map((d) => writtenBy(d, answers)).filter(Boolean);
      return `${sentence.charAt(0).toUpperCase()}${sentence.slice(1)}${details.length ? `, ${details.join(' y ')}` : ''}.`;
    })
    .filter(Boolean)
    .join(' ');
}

/** Only the answers that wrote something: what is kept to open the questions again. */
export function keptAnswers(questions: readonly SheetQuestion[], answers: SheetAnswers): SheetAnswers {
  return Object.fromEntries(visibleQuestions(questions, answers).filter((q) => writtenBy(q, answers)).map((q) => [q.id, answers[q.id]!]));
}

/** Everything of a sheet the server saves on a change. */
export const sheetInput = ({ area, title, summary, body, active, answers }: AgentSheet) => ({ area, title, summary, body, active, answers });

/**
 * "@name" from "name", "@name" or the profile's link; nothing from nothing. A link that is not a
 * profile (an invitation, a post) stays as it was typed.
 */
export function profileHandle(value: string): string {
  const typed = value.trim();
  const name = typed.replace(/^(https?:\/\/)?([\w-]+\.)+[a-z]{2,}\//i, '').replace(/\/?(\?.*)?$/, '').replace(/^@/, '');
  return /^[\w.-]+$/.test(name) ? `@${name}` : typed;
}

function writtenBy(question: SheetQuestion, answers: SheetAnswers): string {
  const answer = tidy(answers[question.id] ?? '');
  if (!answer) return '';
  return question.kind === 'text' ? question.text.replace('{value}', () => answer) : (question.options.find((o) => o.value === answer)?.text ?? '');
}

/** One line, without the final dot (the sentence puts its own). */
const tidy = (text: string) => text.replace(/\s+/g, ' ').trim().replace(/[\s.]+$/, '');
