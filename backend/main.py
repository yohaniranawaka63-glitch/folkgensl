import base64
import hashlib
import json
import time
from pathlib import Path

from dotenv import load_dotenv
from fastapi import FastAPI, HTTPException
from fastapi.responses import FileResponse
from google import genai
from pydantic import BaseModel

load_dotenv()
app = FastAPI()
client = genai.Client(http_options={"api_version": "v1beta"})

BASE = Path(__file__).parent
STORIES = BASE.parent / "stories"


class Turn(BaseModel):
    story_id: str = "story1"
    history: str = ""
    choice: str = "Katha eka patan ganna"


def with_retry(action, tries=3):
    for attempt in range(1, tries + 1):
        try:
            return action()
        except Exception as e:
            print(f"WARNING: try {attempt}/{tries} fail: {e}")
            if attempt == tries:
                raise HTTPException(503, "AI server eka busy. Aye try karanna.")
            time.sleep(2 * attempt)


def load_stories():
    result = {}
    for path in sorted(STORIES.glob("*.json")):
        try:
            data = json.loads(path.read_text(encoding="utf-8-sig"))
            result[path.stem] = {"title": data["title"], "text": data["text"]}
        except (ValueError, KeyError, TypeError) as e:
            print(f"WARNING: {path.name} file eka waradiyi: {e}")
    return result


@app.get("/stories")
def stories():
    return [{"id": key, "title": s["title"]} for key, s in load_stories().items()]


@app.post("/story")
def story(turn: Turn):
    all_stories = load_stories()
    if turn.story_id not in all_stories:
        raise HTTPException(404, "Katha eka hambune na")
    source = all_stories[turn.story_id]["text"]

    prompt = f"""Oba Sinhala janakatha kiyanneki. Me katha mulashraya anuwa pamanak yanna:
{source}
Methek katha: {turn.history}
Pariseelakayage theerima: {turn.choice}
Sinhalen kotas ekak liya theerim 2k denna.
JSON pamanak: {{"scene": "...", "choices": ["...", "..."]}}"""

    def generate():
        r = client.models.generate_content(
            model="gemini-3.1-flash-lite",
            contents=prompt,
            config={"response_mime_type": "application/json"},
        )
        return json.loads(r.text)

    return with_retry(generate)


@app.get("/speak")
def speak(text: str):
    path = BASE / f"audio_{hashlib.md5(text.encode()).hexdigest()}.wav"
    if not path.exists():
        def generate():
            interaction = client.interactions.create(
                model="gemini-3.8-flash-lite-tts",
                input=[{
                    "type": "user_input",
                    "content": [{"type": "text", "text": text}],
                }],
                response_format={"type": "audio"},
                generation_config={"speech_config": [{"voice": "Kore"}]},
            )
            return base64.b64decode(interaction.output_audio.data)

        path.write_bytes(with_retry(generate))
    return FileResponse(path, media_type="audio/wav")