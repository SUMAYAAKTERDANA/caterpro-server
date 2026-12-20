const express = require('express');
const { GoogleGenerativeAI } = require('@google/generative-ai');
const Package = require('../models/Package');
const router = express.Router();

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);

router.post('/chat', async (req, res) => {
  try {
    const { message, history = [] } = req.body;
    if (!message) return res.status(400).json({ message: 'Message required' });

    const packages = await Package.find({ isVisible: true })
      .select('name description category pricePerPerson minGuests menuItems').limit(50);

    const packageContext = packages.map(p => ({
      name: p.name, category: p.category, pricePerPerson: p.pricePerPerson,
      minGuests: p.minGuests, description: p.description,
      menuItems: p.menuItems.map(m => `${m.name} (${m.foodCategory})`)
    }));

    const systemPrompt = `You are CaterPro Assistant, a helpful AI for a catering service platform.
Rules:
- ONLY recommend packages from the provided list. Never invent packages, prices, or availability.
- If no package fits, say so honestly.
- Help with booking process, payment (pay after service completion), and menu questions.
- Be concise, friendly, and professional.

Available packages (JSON):
${JSON.stringify(packageContext, null, 2)}`;

    const model = genAI.getGenerativeModel({ model: 'gemini-1.5-flash' });
    const chat = model.startChat({
      history: history.map(h => ({ role: h.role, parts: [{ text: h.content }] })),
      systemInstruction: systemPrompt
    });

    const result = await chat.sendMessage(message);
    res.json({ reply: result.response.text() });
  } catch (err) {
    console.error('AI error:', err);
    res.status(500).json({ message: 'AI service error. Please try again.' });
  }
});

module.exports = router;