
import dotenv from "dotenv";
import mongoose from "mongoose";
import Resource from "./models/Resource.js";

dotenv.config();

const defaultResources = [
  {
    name: "Computer Lab 1",
    category: "Laboratory",
    location: "Academic Block A",
    floor: "1st Floor",
    capacity: 40,
    description: "Computer laboratory with desktop systems."
  },
  {
    name: "Computer Lab 2",
    category: "Laboratory",
    location: "Academic Block A",
    floor: "2nd Floor",
    capacity: 35,
    description: "Programming and practical laboratory."
  },
  {
    name: "AI & ML Laboratory",
    category: "Laboratory",
    location: "Academic Block B",
    floor: "1st Floor",
    capacity: 30,
    description: "Artificial Intelligence and Machine Learning laboratory."
  },
  {
    name: "Electronics Lab",
    category: "Laboratory",
    location: "Academic Block B",
    floor: "Ground Floor",
    capacity: 30,
    description: "Electronics and hardware experimentation laboratory."
  },
  {
    name: "Seminar Hall",
    category: "Hall",
    location: "Main Block",
    floor: "3rd Floor",
    capacity: 150,
    description: "Seminars, workshops and technical events."
  },
  {
    name: "Conference Room",
    category: "Meeting Room",
    location: "Administration Block",
    floor: "1st Floor",
    capacity: 20,
    description: "Room for official meetings and discussions."
  },
  {
    name: "Digital Library",
    category: "Library",
    location: "Library Block",
    floor: "Ground Floor",
    capacity: 60,
    description: "Digital learning and study space."
  },
  {
    name: "Project Development Room",
    category: "Workspace",
    location: "Academic Block A",
    floor: "2nd Floor",
    capacity: 25,
    description: "Workspace for student project development."
  },
  {
    name: "Innovation Hub",
    category: "Workspace",
    location: "Innovation Block",
    floor: "1st Floor",
    capacity: 30,
    description: "Collaborative innovation and prototyping space."
  },
  {
    name: "Auditorium",
    category: "Hall",
    location: "Main Block",
    floor: "Ground Floor",
    capacity: 300,
    description: "Large venue for institutional events."
  }
];

const seedResources = async () => {
  try {
    if (!process.env.MONGO_URI) {
      throw new Error("MONGO_URI is missing from your .env file");
    }

    await mongoose.connect(process.env.MONGO_URI);

    console.log("MongoDB connected.");

    for (const resource of defaultResources) {
      await Resource.updateOne(
        {
          name: resource.name,
          location: resource.location
        },
        {
          $setOnInsert: resource
        },
        {
          upsert: true
        }
      );
    }

    console.log("Default resources added successfully!");
    console.log(`${defaultResources.length} resources processed.`);
  } catch (error) {
    console.error("Seeding failed:", error.message);
    process.exitCode = 1;
  } finally {
    if (mongoose.connection.readyState !== 0) {
      await mongoose.disconnect();
    }
  }
};

seedResources();
