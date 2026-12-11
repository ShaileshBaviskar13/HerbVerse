
import { plants } from "../data/plants.js";

export function validatePlants() {
  const errors: string[] = [];
  const warnings: string[] = [];
  const ids = new Set<number>();

  let questionCount = 0;

  for (const plant of plants) {
    if (
      !Number.isInteger(plant.id) ||
      plant.id < 1 ||
      plant.id > 200
    ) {
      errors.push(`Invalid plant ID: ${plant.id}`);
    }

    if (ids.has(plant.id)) {
      errors.push(`Duplicate plant ID: ${plant.id}`);
    }

    ids.add(plant.id);

    if (!plant.name || !plant.scientificName) {
      errors.push(`Missing name: Plant ${plant.id}`);
    }

    if (plant.quiz.length !== 15) {
      errors.push(`${plant.name}: Expected 15 questions`);
    }

    plant.quiz.forEach((q, index) => {
      questionCount++;

      const label = `${plant.name}, Question ${index + 1}`;

      if (!q.question.trim()) {
        errors.push(`${label}: Empty question`);
      }

      if (q.options.length !== 4) {
        errors.push(`${label}: Invalid option count`);
      }

      if (
        !Number.isInteger(q.answer) ||
        q.answer < 0 ||
        q.answer >= q.options.length
      ) {
        errors.push(`${label}: Invalid answer`);
      }

      if (new Set(q.options).size !== q.options.length) {
        warnings.push(`${label}: Duplicate options`);
      }
    });
  }

  console.log(`Total plants: ${plants.length}`);
  console.log(`Total questions: ${questionCount}`);

  warnings.forEach(w => console.warn("Warning:", w));
  errors.forEach(e => console.error("Error:", e));

  if (errors.length > 0) {
    throw new Error("Dataset validation failed");
  }

  console.log("Dataset validation completed");
  return { warnings, questionCount };
}
