let voices = [];
let isVoiceRequest = false;
let currentSpeech = null;
let isPaused = false;
let lastReply = "";
let lastTranscript = "";
let lastSpeechTime = 0;
let isSending = false;
let isListening = false;
const voiceSelect = document.getElementById("voiceSelect");
const textarea = document.getElementById("textInput");
const listenButton = document.getElementById("Listen");
const playPauseBtn = document.getElementById("playPauseBtn");
const playPauseIcon = document.getElementById("playPauseIcon");
const sendBtn = document.getElementById("sendBtn");
const chatArea = document.getElementById("chat_area");

// Load voices
function loadVoices() {

  voices = speechSynthesis.getVoices();

  voiceSelect.innerHTML = "";

  voices.forEach((voice, index) => {

    const option = document.createElement("option");

    option.value = index;

    option.textContent = `${voice.name} (${voice.lang})`;

    voiceSelect.appendChild(option);

  });

}
window.speechSynthesis.onvoiceschanged = loadVoices;
loadVoices();



voiceSelect.addEventListener("change", () => {

  const selectedVoice = voices[voiceSelect.value];

  // AI ki voice change
  if (currentSpeech) {
    currentSpeech.voice = selectedVoice;
  }

  // User speech recognition language bhi change
  recognition.lang = selectedVoice.lang;


});


const recognition = new (window.SpeechRecognition || window.webkitSpeechRecognition)();
recognition.lang = "en-IN";
recognition.interimResults = false;
recognition.continuous = false;
recognition.maxAlternatives = 1;

listenButton.addEventListener("click", () => {

  // Agar AI reply generate ho raha hai to mic mat kholo
  if (isSending) return;

  // Agar mic already chal raha hai
  if (isListening) return;

  if (speechSynthesis.speaking) {

    speechSynthesis.cancel();

    currentSpeech = null;

  }

  try {
    recognition.start();
  }
  catch (err) {
    console.log(err);
  }

});

recognition.onstart = () => {

  isListening = true;

}

recognition.onend = () => {

  isListening = false;

}

recognition.onresult = async (event) => {

  // Sirf final result process karo
  const result = event.results[event.resultIndex];

  if (!result.isFinal) return;

  const speechResult = result[0].transcript.trim();
  isVoiceRequest = true;

  if (isSending) return;

  isSending = true;

  textarea.value = speechResult;

  addMessage("user", speechResult);

  await sendMessage(speechResult);
};
recognition.onerror = (e) => {

  console.log(e.error);

  if (e.error != "aborted") {

    addMessage("ai", "🎤 Speech recognition failed.");

  }

};

playPauseBtn.addEventListener("click", () => {

  if (!currentSpeech) {

    if (textarea.value.trim() === "") return;

    currentSpeech = new SpeechSynthesisUtterance(lastReply);

    currentSpeech.voice = voices[voiceSelect.value] || voices[0];

    currentSpeech.rate = 1;
    currentSpeech.pitch = 1;
    currentSpeech.volume = 1;

    currentSpeech.onstart = () => {

      playPauseIcon.classList.replace("fa-play", "fa-pause");

    };

    currentSpeech.onend = () => {

      playPauseIcon.classList.replace("fa-pause", "fa-play");

      currentSpeech = null;

      isPaused = false;

    };

    speechSynthesis.speak(currentSpeech);

    return;

  }

  if (speechSynthesis.speaking && !speechSynthesis.paused) {

    speechSynthesis.pause();

    isPaused = true;

    playPauseIcon.classList.replace("fa-pause", "fa-play");

  }

  else if (speechSynthesis.paused) {

    speechSynthesis.resume();

    isPaused = false;

    playPauseIcon.classList.replace("fa-play", "fa-pause");

  }

});


sendBtn.addEventListener("click", async () => {
  if (isSending) return;
  const text = textarea.value.trim();
  isVoiceRequest = false;
  if (speechSynthesis.speaking) {

    speechSynthesis.cancel();

    currentSpeech = null;

  }
  if (!text) return;
  addMessage("user", text);
  textarea.value = "";
  await sendMessage(text);
});

function addMessage(sender, text) {
  const msgDiv = document.createElement("div");
  msgDiv.className = sender === "user" ? "user_msg" : "ai_msg";
  msgDiv.textContent = text;
  chatArea.appendChild(msgDiv);
  chatArea.scrollTop = chatArea.scrollHeight;
}

async function sendMessage(text) {
  try {
    const response = await fetch("/ask", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ message: text })
    });

    const data = await response.json();
    const reply = data.reply || data.error || "No response from AI.";
    textarea.value = "";
    lastReply = reply;
    addMessage("ai", reply);

    // Agar pehle se speech chal rahi hai to stop karo
    if (isVoiceRequest) {

      currentSpeech = new SpeechSynthesisUtterance(reply);

      currentSpeech.voice = voices[voiceSelect.value] || voices[0];

      currentSpeech.rate = 1;
      currentSpeech.pitch = 1;
      currentSpeech.volume = 1;

      currentSpeech.onstart = () => {
        playPauseIcon.classList.replace("fa-play", "fa-pause");
      };

      currentSpeech.onend = () => {
        playPauseIcon.classList.replace("fa-pause", "fa-play");
        currentSpeech = null;
        isPaused = false;
      };

      speechSynthesis.speak(currentSpeech);

    }
  } catch (error) {
    console.error("Send error:", error);
    addMessage("ai", "Error occurred while contacting AI.");
  }
  finally {

    isSending = false;

  }
}
