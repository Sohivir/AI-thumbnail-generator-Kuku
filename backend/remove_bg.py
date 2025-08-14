import requests
import base64
from flask import Flask, request, send_file, Blueprint, jsonify
from io import BytesIO
import os
from flask_cors import CORS


REMOVE_BG_API_KEY = 'G7NTv9xYjboALSnCnTE3NN4U'
IMGBB_API_KEY = 'ccf7e40e904f750c553b9e9b309b160e' 

remove_bg_bp = Blueprint('remove_bg', __name__)


@remove_bg_bp.route('/', methods=['POST', 'OPTIONS'])
def remove_bg():

    if request.method == 'OPTIONS':
        return jsonify({'message': 'CORS preflight'}), 200 

    data = request.get_json()
    base64_img = data.get('base64')

    if not base64_img:
        return {"error": "No image provided"}, 400

    # Step 1: Upload to imgbb
    imgbb_response = requests.post(
        "https://api.imgbb.com/1/upload",
        data={
            "key": IMGBB_API_KEY,
            "image": base64_img,
        }
    )

    if imgbb_response.status_code != 200:
        return {"error": "Failed to upload to imgbb"}, 500

    image_url = imgbb_response.json()["data"]["url"]

    # Step 2: Send to remove.bg
    response = requests.post(
        'https://api.remove.bg/v1.0/removebg',
        data={
            'image_url': image_url,
            'size': 'auto'
        },
        headers={'X-Api-Key': REMOVE_BG_API_KEY},
    )

    if response.status_code == 200:
        return send_file(BytesIO(response.content), mimetype='image/png')
    else:
        return {"error": response.text}, response.status_code


