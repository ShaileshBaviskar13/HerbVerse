
import "dotenv/config";
import mongoose from "mongoose";

import { connectDatabase } from "../config/database.js";
import { plants } from "../data/plants.js";
import { validatePlants } from "./validatePlants.js";

import Plant from "../models/Plant.js";
import Question from "../models/Question.js";

const seedPlants = async () => {
  try {
    validatePlants();

    await connectDatabase();

    await Plant.init();
    await Question.init();

    let importedPlants = 0;
    let importedQuestions = 0;

    for (const plant of plants) {
      const { id, quiz, ...plantData } = plant;

      const slug = plant.name
        .toLowerCase()
        .trim()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-|-$/g, "");

      await Plant.updateOne(
        { plantId: id },
        {
          $setOnInsert: {
            ...plantData,
            plantId: id,
            levelNumber: id,
            slug,
            reviewStatus: "pending",
            isPublished: false
          }
        },
        {
          upsert: true,
          runValidators: true
        }
      );

      importedPlants++;

      for (let i = 0; i < quiz.length; i++) {
        const q = quiz[i];

        await Question.updateOne(
          {
            plantId: id,
            questionNumber: i + 1
          },
          {
            $setOnInsert: {
              plantId: id,
              questionNumber: i + 1,
              question: q.question,
              options: q.options,
              correctOption: q.answer,
              reviewStatus: "pending"
            }
          },
          {
            upsert: true,
            runValidators: true
          }
        );

        importedQuestions++;
      }

      console.log(`Processed: ${plant.name}`);
    }

    console.log("-----------------------------");
    console.log(`Plants processed: ${importedPlants}`);
    console.log(`Questions processed: ${importedQuestions}`);
    console.log(`Plants in DB: ${await Plant.countDocuments()}`);
    console.log(`Questions in DB: ${await Question.countDocuments()}`);
    console.log("Migration completed successfully");

  } catch (error) {
    console.error("Migration failed:", error);
    process.exitCode = 1;

  } finally {
    await mongoose.disconnect();
  }
};

void seedPlants();
