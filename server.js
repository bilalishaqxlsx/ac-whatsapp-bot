// ========================================
// COMPLETE WHATSAPP AC RECOMMENDATION BOT
// Ready to deploy on Railway.app (FREE)
// ========================================

const express = require('express');
const bodyParser = require('body-parser');
const twilio = require('twilio');

const app = express();
app.use(bodyParser.urlencoded({ extended: false }));
app.use(express.json());

// Health check endpoint (required for Railway)
app.get('/', (req, res) => {
  res.send('✅ AC Bot is running! Send "start" to the WhatsApp number to begin.');
});

// Store user conversation state in memory
const userSessions = {};

// ========================================
// YOUR AC DATABASE - PASTE YOUR CONVERTED DATA HERE
// ========================================

const acDatabase = [
  {
    id: 1,
    brand: "Dawlance",
    model: "Inverter Plus 15",
    price: 85000,
    capacity: 1.5,
    roomSize: 150,
    energyRating: 5,
    type: "Split Inverter",
    features: ["WiFi", "Auto Clean", "Turbo Mode"]
  },
  {
    id: 2,
    brand: "Haier",
    model: "DC Inverter Pearl",
    price: 95000,
    capacity: 1.5,
    roomSize: 150,
    energyRating: 4,
    type: "Split Inverter",
    features: ["Self Diagnosis", "Turbo Mode"]
  },
  {
    id: 3,
    brand: "Gree",
    model: "Pular Inverter",
    price: 72000,
    capacity: 1.0,
    roomSize: 120,
    energyRating: 3,
    type: "Split Inverter",
    features: ["Turbo Mode", "Sleep Mode"]
  },
  {
    id: 4,
    brand: "Orient",
    model: "Mega 18",
    price: 110000,
    capacity: 1.5,
    roomSize: 180,
    energyRating: 5,
    type: "Split Inverter",
    features: ["WiFi", "Auto Clean", "Air Purification", "Turbo Mode"]
  },
  {
    id: 5,
    brand: "Kenwood",
    model: "eEco Plus",
    price: 65000,
    capacity: 1.0,
    roomSize: 100,
    energyRating: 3,
    type: "Split",
    features: ["Sleep Mode"]
  }
  // REPLACE THE ABOVE WITH YOUR 150 ACs
  // Just paste your converted JavaScript array here
];

// ========================================
// QUESTION FLOW
// ========================================

const questions = [
  {
    id: 'budget',
    text: "What's your budget? 💰\n\1️⃣ Under 70k\n2️⃣ 70k - 90k\n3️⃣ 90k - 120k\n4️⃣ Above 120k\n\nReply with number (1-4)",
    field: 'budget',
    options: {
      '1': 70000,
      '2': 90000,
      '3': 120000,
      '4': 999999
    }
  },
  {
    id: 'roomSize',
    text: "What's your room size? 📏\n\n1️⃣ Small (up to 100 sq ft)\n2️⃣ Medium (100-150 sq ft)\n3️⃣ Large (150-200 sq ft)\n4️⃣ Extra Large (200+ sq ft)\n\nReply with number (1-4)",
    field: 'roomSize',
    options: {
      '1': 100,
      '2': 150,
      '3': 200,
      '4': 300
    }
  },
  {
    id: 'energyRating',
    text: "Minimum energy rating? ⭐\n\n1️⃣ 3 Star (Budget friendly)\n2️⃣ 4 Star (Balanced)\n3️⃣ 5 Star (Most efficient)\n\nReply with number (1-3)",
    field: 'energyRating',
    options: {
      '1': 3,
      '2': 4,
      '3': 5
    }
  },
  {
    id: 'features',
    text: "Must-have features? ✨\n\n1️⃣ WiFi Control\n2️⃣ Auto Clean\n3️⃣ Air Purification\n4️⃣ No preference\n\nReply with comma-separated numbers\nExample: 1,2 or just 4",
    field: 'features',
    options: {
      '1': 'WiFi',
      '2': 'Auto Clean',
      '3': 'Air Purification',
      '4': 'none'
    },
    multiSelect: true
  }
];

// ========================================
// MATCHING ALGORITHM
// ========================================

function matchACs(userPreferences) {
  let matches = [...acDatabase];
  
  // Filter
  matches = matches.filter(ac => {
    if (ac.price > userPreferences.budget) return false;
    if (ac.roomSize < userPreferences.roomSize) return false;
    if (ac.energyRating < userPreferences.energyRating) return false;
    return true;
  });
  
  // Score
  matches = matches.map(ac => {
    let score = 0;
    
    score += ac.energyRating * 10;
    
    const priceUtilization = (ac.price / userPreferences.budget) * 100;
    if (priceUtilization >= 70 && priceUtilization <= 95) score += 15;
    
    if (userPreferences.features && !userPreferences.features.includes('none')) {
      const matchingFeatures = userPreferences.features.filter(f => 
        ac.features.includes(f)
      );
      score += matchingFeatures.length * 20;
    }
    
    const sizeDiff = Math.abs(ac.roomSize - userPreferences.roomSize);
    if (sizeDiff <= 30) score += 10;
    
    return { ...ac, matchScore: score };
  });
  
  return matches.sort((a, b) => b.matchScore - a.matchScore).slice(0, 3);
}

// ========================================
// FORMAT RESULTS
// ========================================

function formatResults(matches) {
  if (matches.length === 0) {
    return "😔 Sorry, no ACs match your exact criteria.\n\nTry adjusting your preferences!\n\nType *start* to begin again.";
  }
  
  let message = `🎉 *Found ${matches.length} perfect matches!*\n\n`;
  
  matches.forEach((ac, idx) => {
    message += `━━━━━━━━━━━━━━━\n`;
    message += `*${idx + 1}. ${ac.brand} ${ac.model}*\n`;
    message += `💰 Rs. ${ac.price.toLocaleString()}\n`;
    message += `❄️ ${ac.capacity} Ton | ${ac.type}\n`;
    message += `⭐ ${ac.energyRating} Star | 📏 ${ac.roomSize} sq ft\n`;
    if (ac.features.length > 0) {
      message += `✨ ${ac.features.join(', ')}\n`;
    }
    message += `📊 Match: ${ac.matchScore}%\n\n`;
  });
  
  message += `━━━━━━━━━━━━━━━\n\n`;
  message += `💬 Type *details [number]* for more info\n`;
  message += `🔄 Type *start* to search again`;
  
  return message;
}

// ========================================
// WHATSAPP WEBHOOK HANDLER
// ========================================

app.post('/webhook', (req, res) => {
  const twiml = new twilio.twiml.MessagingResponse();
  const userMessage = req.body.Body.trim().toLowerCase();
  const userPhone = req.body.From;
  
  console.log(`📨 Message from ${userPhone}: ${userMessage}`);
  
  // Initialize session
  if (!userSessions[userPhone]) {
    userSessions[userPhone] = {
      currentQuestion: 0,
      answers: {}
    };
  }
  
  const session = userSessions[userPhone];
  
  // Handle 'start' command
  if (userMessage === 'start' || userMessage === 'hi' || userMessage === 'hello') {
    session.currentQuestion = 0;
    session.answers = {};
    session.results = null;
    twiml.message("👋 *Welcome to AC Finder Bot!*\n\nI'll help you find the perfect AC in just 4 questions.\n\n" + questions[0].text);
    res.writeHead(200, {'Content-Type': 'text/xml'});
    res.end(twiml.toString());
    return;
  }
  
  // Handle 'details' command
  if (userMessage.startsWith('details')) {
    const number = parseInt(userMessage.split(' ')[1]);
    if (session.results && session.results[number - 1]) {
      const ac = session.results[number - 1];
      const detailMsg = `*${ac.brand} ${ac.model}*\n\n` +
        `💰 Price: Rs. ${ac.price.toLocaleString()}\n` +
        `❄️ Capacity: ${ac.capacity} Ton\n` +
        `🏷️ Type: ${ac.type}\n` +
        `⭐ Energy Rating: ${ac.energyRating} Star\n` +
        `📏 Suitable for: ${ac.roomSize} sq ft room\n` +
        `✨ Features: ${ac.features.join(', ') || 'Standard'}\n\n` +
        `📞 *Ready to purchase?*\nContact us for the best deal!`;
      twiml.message(detailMsg);
    } else {
      twiml.message("❌ Invalid AC number.\n\nType *start* to search again.");
    }
    res.writeHead(200, {'Content-Type': 'text/xml'});
    res.end(twiml.toString());
    return;
  }
  
  // Process answer
  const currentQ = questions[session.currentQuestion];
  
  if (currentQ) {
    let answer;
    
    if (currentQ.multiSelect) {
      const selections = userMessage.split(',').map(s => s.trim());
      answer = selections.map(s => currentQ.options[s]).filter(Boolean);
      if (answer.length === 0) answer = ['none'];
    } else {
      answer = currentQ.options[userMessage];
    }
    
    if (!answer) {
      twiml.message("❌ Invalid option.\n\n" + currentQ.text);
      res.writeHead(200, {'Content-Type': 'text/xml'});
      res.end(twiml.toString());
      return;
    }
    
    session.answers[currentQ.field] = answer;
    session.currentQuestion++;
    
    if (session.currentQuestion < questions.length) {
      twiml.message(questions[session.currentQuestion].text);
    } else {
      const matches = matchACs(session.answers);
      session.results = matches;
      twiml.message(formatResults(matches));
    }
  } else {
    twiml.message("Type *start* to begin! 🚀");
  }
  
  res.writeHead(200, {'Content-Type': 'text/xml'});
  res.end(twiml.toString());
});

// ========================================
// START SERVER
// ========================================

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`✅ AC Bot Server running on port ${PORT}`);
  console.log(`🌐 Ready to receive WhatsApp messages`);
  console.log(`📊 Database loaded: ${acDatabase.length} ACs`);
});