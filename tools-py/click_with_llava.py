#!/usr/bin/env python3
import argparse, base64, io, json, sys
import numpy as np
import mss
import pyautogui
import requests

# Simple utility to base64-encode PNG screenshot
try:
	import cv2
	has_cv2 = True
except Exception:
	has_cv2 = False


def capture_screen_png_bytes() -> bytes:
	with mss.mss() as sct:
		mon = sct.monitors[0]
		img = np.array(sct.grab(mon))[:, :, :3]  # BGRA -> BGR
		if has_cv2:
			_, buf = cv2.imencode('.png', img)
			return bytes(buf)
		else:
			# Fallback: use PIL via pyautogui
			shot = pyautogui.screenshot()
			b = io.BytesIO()
			shot.save(b, format='PNG')
			return b.getvalue()


def ask_llava_for_click(model: str, instruction: str, screenshot_b64: str, host: str) -> dict:
	# Using Ollama /api/generate with an image
	# Reference: https://github.com/ollama/ollama/blob/main/docs/api.md
	payload = {
		"model": model,
		"prompt": (
			"You are a computer control agent. Given the screenshot, return JSON with fields x and y (integers) "
			"representing the absolute pixel coordinates to click to fulfill the instruction. Do not include any "
			"text besides the JSON. Instruction: " + instruction
		),
		"images": [screenshot_b64],
		"stream": False
	}
	r = requests.post(host.rstrip('/') + '/api/generate', json=payload, timeout=60)
	r.raise_for_status()
	data = r.json()
	# some models return text in data['response']
	resp = data.get('response', '').strip()
	# Extract JSON - naive attempt: find first { ... }
	start = resp.find('{')
	end = resp.rfind('}')
	if start != -1 and end != -1 and end > start:
		try:
			obj = json.loads(resp[start:end+1])
			return obj
		except Exception:
			pass
	# Fallback: try to parse key-value pairs
	return {"error": "Could not parse JSON from model response", "raw": resp}


def main():
	ap = argparse.ArgumentParser()
	ap.add_argument('--instruction', required=True, help='Natural language instruction, e.g. "Open Spotify"')
	ap.add_argument('--model', default='llava:latest')
	ap.add_argument('--ollama-host', default='http://localhost:11434')
	ap.add_argument('--click', action='store_true')
	args = ap.parse_args()

	png_bytes = capture_screen_png_bytes()
	b64 = base64.b64encode(png_bytes).decode('utf-8')

	res = ask_llava_for_click(args.model, args.instruction, b64, args.ollama_host)
	if 'x' in res and 'y' in res and isinstance(res['x'], (int, float)) and isinstance(res['y'], (int, float)):
		x, y = int(res['x']), int(res['y'])
		if args.click:
			pyautogui.moveTo(x, y)
			pyautogui.click()
		print(json.dumps({'ok': True, 'x': x, 'y': y, 'model': args.model}))
		return 0
	else:
		print(json.dumps({'ok': False, 'error': res.get('error', 'no coordinates'), 'raw': res.get('raw')}))
		return 1

if __name__ == '__main__':
	sys.exit(main())
