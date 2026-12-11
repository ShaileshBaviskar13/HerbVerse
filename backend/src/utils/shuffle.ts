
import { randomInt } from "node:crypto";

export function shuffleArray<T>(
  items: readonly T[]
): T[] {
  const result = [...items];

  for (
    let i = result.length - 1;
    i > 0;
    i--
  ) {
    const j = randomInt(i + 1);

    [result[i], result[j]] = [
      result[j],
      result[i]
    ];
  }

  return result;
}

export function shuffleQuestionOptions(
  options: readonly string[],
  correctOption: number
) {
  if (
    options.length !== 4 ||
    !Number.isInteger(correctOption) ||
    correctOption < 0 ||
    correctOption >= options.length
  ) {
    throw new Error(
      "Invalid question options"
    );
  }

  const indexedOptions = options.map(
    (text, originalIndex) => ({
      text,
      originalIndex
    })
  );

  const shuffled =
    shuffleArray(indexedOptions);

  const newCorrectOption =
    shuffled.findIndex(
      option =>
        option.originalIndex === correctOption
    );

  return {
    options: shuffled.map(
      option => option.text
    ),

    correctOption: newCorrectOption
  };
}
