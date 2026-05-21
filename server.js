const express = require("express");
const mongoose = require("mongoose");
const cors = require("cors");
const dotenv = require("dotenv");
const { Resend } = require("resend");

dotenv.config();

const app = express();
app.use(cors({
  origin: "*",
  methods: ["GET", "POST"],
}));
app.use(express.json());

// ✅ Resend setup
const resend = new Resend(process.env.RESEND_API_KEY);

// MongoDB connection
mongoose.connect(process.env.MONGO_URI)
.then(() => console.log("MongoDB Connected"))
.catch(err => console.log(err));

// Schema
const ContactSchema = new mongoose.Schema({
  name: String,
  email: String,
  message: String,
  date: { type: Date, default: Date.now }
});

const Contact = mongoose.model("Contact", ContactSchema);

// API Route
app.post("/contact", async (req, res) => {
  try {
    const { name, email, message } = req.body;

    // ✅ Save to DB
    const newMessage = new Contact({ name, email, message });
    await newMessage.save();

    // ✅ Send Email using Resend
    await resend.emails.send({
      from: "onboarding@resend.dev",   // default test sender
      to: process.env.EMAIL,           // your email
      subject: "New Contact Message",
      text: `Name: ${name}\nEmail: ${email}\nMessage: ${message}`,
      reply_to: email
    });

    console.log("✅ Email sent via Resend");

    res.status(200).json({ msg: "Success" });

  } catch (error) {
    console.log("❌ ERROR:", error);
    res.status(500).json({ msg: "Server error" });
  }
});

// ✅ IMPORTANT (Render fix)
const PORT = process.env.PORT || 5000;

app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});