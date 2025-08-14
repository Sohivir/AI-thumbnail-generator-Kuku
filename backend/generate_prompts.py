import openai
from openai import OpenAI
from flask import Blueprint, request, jsonify
import json
import os
from dotenv import load_dotenv
load_dotenv()

prompt_bp = Blueprint('prompt', __name__)
client = OpenAI(api_key= os.environ.get("OPENAI_API_KEY"))  

@prompt_bp.route('/', methods=['POST', 'OPTIONS'])
def generate_prompts():
    if request.method == 'OPTIONS':
        return jsonify({'message': 'CORS preflight'}), 200 

    data = request.get_json()
    title = data.get("title")
    concept_note = data.get("conceptNote")

    prompt = f"""
Given a video title and a concept note, generate two highly descriptive and stylized prompts for Stable Diffusion image generation keeping them realistic:

1. One for the **main thumbnail image** based on the concept ("concept_SD").
2. One for the **text overlay style** of the title ("title_SD").

Now generate for:
Title: {title}
Concept: {concept_note}
Return only a JSON with keys 'concept_SD' and 'title_SD'.
"""

    try:
        response = client.chat.completions.create(
            model="gpt-4",
            messages=[{"role": "user", "content": prompt}],
            temperature=0.8
        )
        raw = response.choices[0].message.content
        print("GPT raw response:", raw)

        json_start = raw.find("{")
        json_output = raw[json_start:]

        try:
            parsed = json.loads(json_output)
        except json.JSONDecodeError:
            return jsonify({"error": "GPT response could not be parsed as JSON"}), 500

        return jsonify(parsed)

    except Exception as e:
        return jsonify({"error": str(e)}), 500
