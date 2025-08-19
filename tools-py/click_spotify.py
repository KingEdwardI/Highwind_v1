#!/usr/bin/env python3
import argparse, base64, io, json, sys
import numpy as np
import cv2
import mss
import pyautogui


def load_template(arg: str) -> np.ndarray:
	# Accept base64 or file path
	try:
		if arg.startswith('data:'):
			data = base64.b64decode(arg.split(',')[-1])
			arr = np.frombuffer(data, np.uint8)
			img = cv2.imdecode(arr, cv2.IMREAD_COLOR)
			return img
		# Heuristic: looks like base64
		maybe_b64 = all(c in 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/=\n' for c in arg[:80])
		if maybe_b64 and len(arg) > 60:
			data = base64.b64decode(arg)
			arr = np.frombuffer(data, np.uint8)
			img = cv2.imdecode(arr, cv2.IMREAD_COLOR)
			return img
	except Exception:
		pass
	img = cv2.imread(arg, cv2.IMREAD_COLOR)
	return img


def main():
	ap = argparse.ArgumentParser()
	ap.add_argument('--template', required=True, help='path or base64 of spotify icon template (PNG/JPEG)')
	ap.add_argument('--threshold', type=float, default=0.85)
	ap.add_argument('--click', action='store_true')
	ap.add_argument('--scales', type=float, nargs='*', default=[1.0, 1.25, 0.85, 0.75])
	args = ap.parse_args()

	tmpl = load_template(args.template)
	if tmpl is None:
		print(json.dumps({'ok': False, 'error': 'Failed to load template'}))
		return 1

	# Capture whole desktop (primary monitor)
	with mss.mss() as sct:
		mon = sct.monitors[0]
		shot = np.array(sct.grab(mon))[:, :, :3]  # BGRA -> BGR

	gray = cv2.cvtColor(shot, cv2.COLOR_BGR2GRAY)
	tmpl_gray_base = cv2.cvtColor(tmpl, cv2.COLOR_BGR2GRAY)
	h, w = tmpl_gray_base.shape[:2]

	best = None
	for scale in args.scales:
		tw, th = max(5, int(w*scale)), max(5, int(h*scale))
		tmpl_gray = cv2.resize(tmpl_gray_base, (tw, th), interpolation=cv2.INTER_AREA if scale < 1 else cv2.INTER_CUBIC)
		res = cv2.matchTemplate(gray, tmpl_gray, cv2.TM_CCOEFF_NORMED)
		min_val, max_val, min_loc, max_loc = cv2.minMaxLoc(res)
		if best is None or max_val > best[0]:
			best = (max_val, max_loc, (tw, th))

	if best is None or best[0] < args.threshold:
		print(json.dumps({'ok': True, 'found': False, 'score': best[0] if best else None}))
		return 0

	score, (x, y), (tw, th) = best
	cx, cy = x + tw//2, y + th//2
	if args.click:
		pyautogui.moveTo(cx, cy)
		pyautogui.click()
	print(json.dumps({'ok': True, 'found': True, 'x': int(cx), 'y': int(cy), 'score': float(score)}))
	return 0


if __name__ == '__main__':
	sys.exit(main())
