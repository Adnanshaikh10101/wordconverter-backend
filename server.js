const express = require("express");
const mongoose = require("mongoose");
const cors = require("cors");
const dotenv = require("dotenv");
const { Resend } = require("resend");

dotenv.config();

const app = express();

// =======================
// Middleware
// =======================

app.use(
  cors({
    origin: "*",
    methods: ["GET", "POST"],
  })
);

app.use(express.json());

// =======================
// Environment Variables
// =======================

const PORT = process.env.PORT || 5000;

const MONGO_URI = process.env.MONGO_URI;
const RESEND_API_KEY = process.env.RESEND_API_KEY;
const EMAIL = process.env.EMAIL;

// Check environment variables
console.log("Environment check:");
console.log("MONGO_URI:", MONGO_URI ? "Present" : "Missing");
console.log("RESEND_API_KEY:", RESEND_API_KEY ? "Present" : "Missing");
console.log("EMAIL:", EMAIL ? "Present" : "Missing");

// =======================
// Resend Setup
// =======================

const resend = new Resend(RESEND_API_KEY);

// =======================
// MongoDB Schema
// =======================

const ContactSchema = new mongoose.Schema({
  name: {
    type: String,
    required: true,
  },

  email: {
    type: String,
    required: true,
  },

  message: {
    type: String,
    required: true,
  },

  date: {
    type: Date,
    default: Date.now,
  },
});

const Contact = mongoose.model("Contact", ContactSchema);

// =======================
// Contact API
// =======================

app.post("/contact", async (req, res) => {
  try {
    const { name, email, message } = req.body;

    console.log("=================================");
    console.log("📩 New Contact Request");
    console.log("Name:", name);
    console.log("Email:", email);
    console.log("Message:", message);
    console.log("=================================");

    // Validate input
    if (!name || !email || !message) {
      return res.status(400).json({
        msg: "Please provide name, email and message",
      });
    }

    // =======================
    // Save message to MongoDB
    // =======================

    const newMessage = new Contact({
      name,
      email,
      message,
    });

    await newMessage.save();

    console.log("✅ Message saved to MongoDB");

    // =======================
    // Send Email using Resend
    // =======================

    if (!RESEND_API_KEY) {
      throw new Error("RESEND_API_KEY is missing");
    }

    if (!EMAIL) {
      throw new Error("EMAIL is missing");
    }

    const emailResponse = await resend.emails.send({
      from: "onboarding@resend.dev",
      to: EMAIL,
      subject: "New Contact Message",
      text: `
Name: ${name}

Email: ${email}

Message:
${message}
      `,
      reply_to: email,
    });

    console.log("✅ Email sent successfully");
    console.log("Resend response:", emailResponse);

    // =======================
    // Success Response
    // =======================

    res.status(200).json({
      msg: "Message sent successfully",
    });
  } catch (error) {
    console.error("=================================");
    console.error("❌ CONTACT ERROR");
    console.error("=================================");

    console.error("Error:", error);
    console.error("Message:", error?.message);
    console.error("Name:", error?.name);

    res.status(500).json({
      msg: "Server error",
      error: error?.message || "Unknown error",
    });
  }
});

// =======================
// Test Route
// =======================

app.get("/", (req, res) => {
  res.json({
    message: "Word Converter Backend is running",
  });
});

// =======================
// MongoDB Connection
// =======================

mongoose
  .connect(MONGO_URI)
  .then(() => {
    console.log("✅ MongoDB Connected");

    // Start server after MongoDB connection
    app.listen(PORT, () => {
      console.log(`🚀 Server running on port ${PORT}`);
    });
  })
  .catch((error) => {
    console.error("❌ MongoDB Connection Error:");
    console.error(error);
  });
