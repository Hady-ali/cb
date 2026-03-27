// --- CONFIGURATION ---
const API_KEY = "AIzaSyDqDjrX9HXrTGwVNvWj9yyBrQnAKakRAek";
const API_URL = `https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key=${API_KEY}`;

const contacts = [
    { name: "Dr. Ahmed Salem", last: "Checkup at 4 PM", time: "10:30 AM" },
    { name: "Med Care Reception", last: "Your file is ready", time: "Yesterday" },
    { name: "Dr. Sarah Johnson", last: "Blood test results", time: "Yesterday" },
    { name: "Pharmacy Department", last: "Prescription ready", time: "2 days ago" }
];

// --- SELECTORS ---
const fabContainer = document.getElementById('fabContainer');
const mainWindow = document.getElementById('mainWindow');
const chatList = document.getElementById('chatList');
const windowTitle = document.getElementById('windowTitle');
const messagesContainer = document.getElementById('messagesContainer');
const typingIndicator = document.getElementById('typingIndicator');
const userInput = document.getElementById('userInput');

// --- APP STATE ---
let currentMode = 'list';
let currentChatName = '';

// --- EVENT LISTENERS ---
document.getElementById('fabMain').addEventListener('click', (e) => {
    e.stopPropagation();
    fabContainer.classList.toggle('active');
});

// Close FAB menu when clicking outside
document.addEventListener('click', (e) => {
    if (!fabContainer.contains(e.target)) {
        fabContainer.classList.remove('active');
    }
});

// --- MAIN FUNCTIONS ---
function showWindow(mode, name = null) {
    currentMode = mode;
    currentChatName = name || '';
    mainWindow.style.display = 'flex';
    fabContainer.classList.remove('active');
    
    document.getElementById('chatListSection').classList.remove('active');
    document.getElementById('chatBoxSection').classList.remove('active');

    if(mode === 'list') {
        windowTitle.innerText = "Messages";
        document.getElementById('backBtn').style.display = 'none';
        document.getElementById('chatListSection').classList.add('active');
        renderList();
    } else {
        windowTitle.innerText = (mode === 'ai') ? "AI Medical Assistant" : name;
        document.getElementById('backBtn').style.display = (mode === 'chat' ? 'block' : 'none');
        document.getElementById('chatBoxSection').classList.add('active');
        
        // Reset chat with appropriate welcome message
        if (mode === 'ai') {
            resetChat("Hello! 👋 I'm your AI Medical Assistant. I can help you with:\n\n• General health questions\n• Symptom checking\n• Medication information\n• Medical advice\n\nHow can I assist you today?");
        } else {
            resetChat(`Welcome to your conversation with ${name}. How can we help you?`);
        }
    }
}

function renderList() {
    chatList.innerHTML = contacts.map(c => `
        <div class="chat-item" onclick="showWindow('chat', '${c.name.replace(/'/g, "\\'")}')">
            <div class="avatar">${c.name.charAt(0)}</div>
            <div style="flex:1">
                <div style="font-weight:600">${c.name}</div>
                <div style="font-size:12px; color:#636e72">${c.last}</div>
            </div>
            <div style="font-size:10px; color:#636e72">${c.time}</div>
        </div>
    `).join('');
}

function handleKey(e) { 
    if(e.key === 'Enter' && !e.shiftKey) {
        e.preventDefault();
        handleSendMessage();
    }
}

function handleSendMessage() {
    const text = userInput.value.trim();
    if(!text) return;

    appendMessage('user', text);
    userInput.value = '';

    if(currentMode === 'ai') {
        callGemini(text);
    } else {
        // For human chat, simulate response
        setTimeout(() => {
            appendMessage('bot', "Thank you for your message. A medical professional will respond shortly.");
        }, 1000);
    }
}

async function callGemini(prompt) {
    typingIndicator.style.display = 'block';
    userInput.disabled = true;
    
    try {
        const response = await fetch(API_URL, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
                contents: [{ 
                    parts: [{ 
                        text: `You are a professional medical AI assistant. Follow these rules strictly:
                        1. Only respond to medical, health, or wellness-related questions
                        2. If the question is not medical, respond with: "I'm sorry, I can only assist with medical and health-related questions. Please ask me about symptoms, medications, general health advice, or wellness tips."
                        3. Always include a disclaimer: "Note: This is for informational purposes only. Please consult a healthcare professional for medical advice."
                        4. Be helpful, empathetic, and professional
                        5. Keep responses concise but informative
                        
                        User question: ${prompt}`
                    }]
                }],
                generationConfig: {
                    temperature: 0.7,
                    maxOutputTokens: 500
                }
            })
        });

        if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`);
        }

        const data = await response.json();
        
        // Validate response structure
        if (data.candidates && data.candidates[0] && data.candidates[0].content && data.candidates[0].content.parts) {
            const aiText = data.candidates[0].content.parts[0].text;
            appendMessage('bot', aiText);
        } else {
            throw new Error('Invalid response structure');
        }
    } catch (e) {
        console.error('API Error:', e);
        let errorMessage = "I'm having trouble connecting right now. ";
        if (e.message.includes('API key')) {
            errorMessage += "Please check the API configuration.";
        } else if (e.message.includes('network')) {
            errorMessage += "Please check your internet connection.";
        } else {
            errorMessage += "Please try again in a moment.";
        }
        appendMessage('bot', errorMessage);
    } finally {
        typingIndicator.style.display = 'none';
        userInput.disabled = false;
        userInput.focus();
    }
}

function appendMessage(sender, text) {
    const time = new Date().toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'});
    const formattedText = text.replace(/\n/g, '<br>');
    const html = `
        <div class="msg ${sender}">
            <div class="bubble">${formattedText}</div>
            <div class="time">${time}</div>
        </div>
    `;
    messagesContainer.insertAdjacentHTML('beforeend', html);
    messagesContainer.scrollTop = messagesContainer.scrollHeight;
}

function resetChat(welcomeMessage) {
    messagesContainer.innerHTML = '';
    if (welcomeMessage) {
        appendMessage('bot', welcomeMessage);
    }
}

function closeAll() { 
    mainWindow.style.display = 'none';
    fabContainer.classList.remove('active');
}

// Initialize
renderList();