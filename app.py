from flask import Flask, request, jsonify, render_template
from dotenv import load_dotenv
from groq import Groq
import os

print("Current Folder:", os.getcwd())
print("Env Exists:", os.path.exists(".env"))
print("API:", os.getenv("GROQ_API_KEY"))
# Load environment variables
load_dotenv()

# Get API Key
api_key = os.getenv("GROQ_API_KEY")
print("API Key Loaded:", api_key[:10] + "..." if api_key else "Not Found")


# Initialize Groq client
client = Groq(api_key=api_key)

app = Flask(__name__)

@app.route("/")
def chat():
    return render_template("vpro.html")


@app.route("/ask", methods=["POST"])
def ask():
    data = request.get_json(silent=True) or {}
    user_input = data.get("message", "").strip()

    if not user_input:
        return jsonify({"error": "No message received"}), 400

    try:
        completion = client.chat.completions.create(
            model="llama-3.3-70b-versatile",
            messages=[
                {
                    "role": "system",
                    "content": "You are a helpful AI assistant."
                },
                {
                    "role": "user",
                    "content": user_input
                }
            ],
            temperature=0.7,
            max_tokens=1024,
        )

        reply = completion.choices[0].message.content

        return jsonify({"reply": reply})

    except Exception as e:
        print("Groq Error:", e)
        return jsonify({"error": str(e)}), 500


if __name__ == "__main__":
    app.run(debug=True)
