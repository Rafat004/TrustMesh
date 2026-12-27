"""Offline writer and a small supervised nearest-neighbor text solver."""

import itertools
import os
import random
import re
from collections import Counter
from math import sqrt

import httpx

from .core import expected

# Labeled examples teach the solver which of the three numbers is a, b and c.
EXAMPLES = [
    ("A group pays a 3 taka fee plus 4 tickets for a total of 23 taka.", (1, 0, 2)),
    ("A class orders 3 notebooks plus a 4 taka fee for a total of 19 taka.", (0, 1, 2)),
    ("A total of 35 taka buys 3 passes and covers a 5 taka fee.", (1, 2, 0)),
]
THEMES = {
    "School": ["notebooks", "pencils", "folders", "markers", "rulers", "erasers"],
    "Market": ["apples", "mangoes", "oranges", "pears", "bananas", "lemons"],
    "Sports": ["tickets", "balls", "caps", "bats", "shirts", "rackets"],
}


def features(text):
    words = re.findall(r"[a-z]+|[0-9]+", text.lower())
    words = ["#" if w.isdigit() else w for w in words]
    return Counter(itertools.pairwise(words))


def classify(text):
    x = features(text)

    def similarity(row):
        y = features(row[0])
        return sum(x[k] * v for k, v in y.items()) / sqrt(
            max(1, sum(v * v for v in y.values()))
        )

    return max(EXAMPLES, key=similarity)[1]


def solve(text):
    values = re.findall(r"[0-9]+", text)
    if len(values) != 3 or any(len(n) > 4 for n in values):
        return None
    a, b, c = (int(values[i]) for i in classify(text))
    return (c - b) // a if a and (c - b) % a == 0 else None


def story(q, noun, style):
    a, b, c = q
    return [
        f"A group pays a {b} taka fee plus the price of {a} {noun} for a total of {c} taka.",
        f"A class orders {a} {noun} plus a {b} taka fee for a total of {c} taka.",
        f"A total of {c} taka buys {a} {noun} and covers a {b} taka fee.",
    ][style] + " Each item costs the same. What is the price of one item?"


def write(theme, seed):
    rng = random.Random(seed)
    rows = []
    for i, noun in enumerate(rng.sample(THEMES[theme], 5)):
        a, b, x = rng.randint(2, 10), rng.randint(2, 29), rng.randint(2, 24)
        while any(r["q"][:2] == [a, b] for r in rows):
            b = (b % 30) + 1
        q = [a, b, a * x + b]
        rows.append({"q": q, "key": x, "text": story(q, noun, (i + seed) % 3)})
    return rows


def rewrite(rows):
    model = os.getenv("RECEIPTS_MODEL", "")
    if not model or "cloud" in model.lower():
        raise ValueError("Configure a local Ollama model before using AI rewriting")
    output = []
    with httpx.Client(trust_env=False, timeout=40) as client:
        for row in rows:
            prompt = (
                "Rewrite this classroom question as one short word problem. Preserve the exact "
                "numbers, their order, fee and total. Use digits. No answer or heading. "
                + row["text"]
            )
            r = client.post(
                "http://127.0.0.1:11434/api/generate",
                json={
                    "model": model,
                    "prompt": prompt,
                    "stream": False,
                    "options": {"num_predict": 100},
                },
            )
            r.raise_for_status()
            text = r.json()["response"].strip()
            if len(text) > 420 or re.findall(r"\d+", text) != re.findall(
                r"\d+", row["text"]
            ):
                raise ValueError(
                    "Model changed the numbers or length. Retry in offline mode."
                )
            output.append(dict(row, text=text))
    return output


def exam(role):
    qs = [(3, 5, 20), (7, 3, 87), (4, 2, 30)]
    if role == "Writer":
        # A candidate must render three held-out equations that can be read back.
        return all(
            solve(story(q, "tickets", i)) == key
            for i, (q, key) in enumerate(zip(qs, (5, 12, 7)))
        )
    return all(solve(story(q, "books", i)) == expected(q) for i, q in enumerate(qs))
