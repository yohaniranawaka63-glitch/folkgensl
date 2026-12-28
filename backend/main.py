import base64
import hashlib
import io
import json
import wave
from pathlib import Path

from dotenv import load_dotenv
from fastapi import FastAPI
from fastapi.responses import FileResponse
from google import genai
from pydantic import BaseModel

types = genai.types

load_dotenv()
app = FastAPI()
client = genai.Client(http_options={"api_version": "v1beta"})

class Turn(BaseModel):
    history: str = ""
    choice: str = "Katha eka patan ganna"

@app.post("/story")
def story(turn: Turn):
    with open("../stories/story1.json", encoding="utf-8") as f:
        source = json.load(f)["text"]
    prompt = f"""Oba Sinhala janakatha kiyanneki. Me katha mulashraya anuwa pamanak yanna:
{source}
Methek katha: {turn.history}
Pariseelakayage theerima: {turn.choice}
Sinhalen kotas ekak liya theerim 2k denna.
JSON pamanak: {{"scene": "...", "choices": ["...", "..."]}}"""
    r = client.models.generate_content(
        model="gemini-3.1-flash-lite",
        contents=prompt,
        config={"response_mime_type": "application/json"},
    )
    return json.loads(r.text)

@app.get("/speak")
def speak(text: str):
    path = Path(f"audio_{hashlib.md5(text.encode()).hexdigest()}.wav")
    if not path.exists():
        interaction = client.interactions.create(
            model="gemini-3.8-flash-lite-tts",
            input=[{
                "type": "user_input",
                "content": [{"type": "text", "text": text}],
            }],
            response_format={"type": "audio"},
            generation_config={"speech_config": [{"voice": "Kore"}]},
        )
        path.write_bytes(base64.b64decode(interaction.output_audio.data))
    return FileResponse(path, media_type="audio/wav")