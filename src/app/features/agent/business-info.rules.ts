import type { InfoAnswers, InfoQuestion } from './business-info.models';

/** The questions to show for these answers: a detail waits until its question makes it relevant. */
export function visibleQuestions(questions: readonly InfoQuestion[], answers: InfoAnswers): InfoQuestion[] {
  return questions.filter(({ detailOf }) => !detailOf || detailOf.values.includes(answers[detailOf.id] ?? ''));
}

/** The text for these answers, one sentence each; unanswered questions leave no trace. */
export function composeInfo(questions: readonly InfoQuestion[], answers: InfoAnswers): string {
  const visible = visibleQuestions(questions, answers);
  return visible
    .filter((q) => !q.detailOf)
    .map((q) => {
      const sentence = writtenBy(q, answers);
      if (!sentence) return '';
      const details = visible.filter((d) => d.detailOf?.id === q.id).map((d) => writtenBy(d, answers)).filter(Boolean);
      return `${sentence}${details.length ? `, ${details.join(' y ')}` : ''}.`;
    })
    .filter(Boolean)
    .join(' ');
}

/**
 * The box after «Agregar al texto»: what was written stays and the new text goes below. Using the
 * template again replaces what it added before, as long as nobody edited it.
 */
export function mergeInfo(current: string, added: string, previous = ''): string {
  if (previous && current.includes(previous)) return current.replace(previous, () => added);
  const kept = current.trim();
  return kept ? `${kept}\n\n${added}` : added;
}

function writtenBy(question: InfoQuestion, answers: InfoAnswers): string {
  const answer = tidy(answers[question.id] ?? '');
  if (!answer) return '';
  return question.kind === 'text' ? question.write(answer) : (question.options.find((o) => o.value === answer)?.text ?? '');
}

/** One line, without the final dot (the sentence puts its own). */
const tidy = (text: string) => text.replace(/\s+/g, ' ').trim().replace(/[\s.]+$/, '');
