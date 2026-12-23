/** What the owner answered, by question id. A missing or empty answer writes nothing. */
export type InfoAnswers = Readonly<Record<string, string>>;

interface BaseQuestion {
  id: string;
  label: string;
  /** Said under the field, when the answer has a consequence the owner should know. */
  hint?: string;
  /**
   * A detail of another question: asked only while that one has one of these answers, and written
   * inside its sentence instead of in one of its own.
   */
  detailOf?: { id: string; values: readonly string[] };
}

export interface ChoiceQuestion extends BaseQuestion {
  kind: 'choice';
  /** 'list': every option in sight. 'menu': a dropdown. */
  show: 'list' | 'menu';
  /** `text` is what the agent reads: a sentence without its final dot, or a fragment for a detail. */
  options: readonly { value: string; label: string; text: string }[];
}

export interface TextQuestion extends BaseQuestion {
  kind: 'text';
  placeholder: string;
  maxLength: number;
  /** The sentence for what was typed, already trimmed and never empty. */
  write: (value: string) => string;
}

export type InfoQuestion = ChoiceQuestion | TextQuestion;
