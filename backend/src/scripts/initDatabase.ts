
import "dotenv/config";
import mongoose from "mongoose";

import { connectDatabase } from "../config/database.js";

import User from "../models/User.js";
import Plant from "../models/Plant.js";
import Question from "../models/Question.js";
import QuizAttempt from "../models/QuizAttempt.js";
import UserProgress from "../models/UserProgress.js";
import GardenDiscovery from "../models/GardenDiscovery.js";
import Achievement from "../models/Achievement.js";
import UserAchievement from "../models/UserAchievement.js";
import Session from "../models/Session.js";
import AuditLog from "../models/AuditLog.js";

const models = [
  User,
  Plant,
  Question,
  QuizAttempt,
  UserProgress,
  GardenDiscovery,
  Achievement,
  UserAchievement,
  Session,
  AuditLog
];

async function initDatabase() {
  try {
    await connectDatabase();

    for (const Model of models) {
      await Model.createCollection();
      await Model.createIndexes();

      console.log(
        `Initialized: ${Model.collection.name}`
      );
    }

    console.log("Database initialization completed");

  } catch (error) {
    console.error("Initialization failed:", error);
    process.exitCode = 1;

  } finally {
    await mongoose.disconnect();
  }
}

void initDatabase();
