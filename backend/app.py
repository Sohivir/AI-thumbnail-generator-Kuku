from flask import Flask
from flask_cors import CORS
from remove_bg import remove_bg_bp
from generate_prompts import prompt_bp

app = Flask(__name__)
CORS(app, supports_credentials=True, origins=["http://localhost:5173"])

app.register_blueprint(remove_bg_bp,  url_prefix="/remove_bg")
app.register_blueprint(prompt_bp,  url_prefix="/generate_prompts")

if __name__ == '__main__':
    app.run(port=5000, debug=True)