"""Pure arithmetic and scoring. Only the hub can record a fault or a receipt."""

from collections import Counter, defaultdict
from fractions import Fraction


def triple(q):
    if (
        type(q) not in (list, tuple)
        or len(q) != 3
        or any(type(n) is not int for n in q)
    ):
        return None
    a, b, c = q
    if 2 <= a <= 12 and 1 <= b <= 50 and b < c <= 500 and (c - b) % a == 0:
        return a, b, c
    return None


def expected(q):
    a, b, c = q
    return (c - b) // a


def verdict(q, key, answer):
    if not triple(q):
        return "INVALID"
    if type(key) is not int or key != expected(q):
        return "FAILED"
    if type(answer) is not int or answer != key:
        return "DISPUTED"
    return "VERIFIED"


def writer_check(rows):
    if not isinstance(rows, list) or len(rows) != 5:
        return "Expected five items"
    seen = set()
    for i, row in enumerate(rows, 1):
        if not isinstance(row, dict) or not triple(row.get("q")):
            return f"Item {i} has invalid coefficients"
        q = triple(row["q"])
        if q in seen:
            return f"Item {i} repeats an equation"
        seen.add(q)
        if verdict(q, row.get("key"), expected(q)) != "VERIFIED":
            return f"Item {i} has a wrong key. Expected {expected(q)} for {q[0]}x + {q[1]} = {q[2]}."
    return None


def calibration(items, answers):
    if not items or not isinstance(answers, list) or len(items) != len(answers):
        return "MISSING"
    if not all(triple(q) for q in items):
        return "MISSING"
    if any(type(a) is not int or expected(q) != a for q, a in zip(items, answers)):
        return "FAILED"
    return "VERIFIED"


def breakdown(owners, school, exams, jobs, faults):
    """jobs is a map from unique accepted contract ID to (requester, worker)."""
    direct = Counter()
    pairs = defaultdict(Counter)
    for buyer, worker in jobs.values():
        if owners[buyer] == owners[worker] or faults.get(buyer) or worker == school:
            continue
        if buyer == school:
            direct[worker] = min(30, direct[worker] + 10)
        else:
            pairs[buyer][worker] = min(3, pairs[buyer][worker] + 1)
    credit = defaultdict(dict)
    for buyer, workers in pairs.items():
        for worker, count in workers.items():
            share = Fraction(direct[buyer] * count, workers.total())
            if share:
                credit[worker][buyer] = min(10 * count, share)
    result = {}
    for agent in owners:
        exam = 10 if agent in exams else 0
        bonus = sum(credit[agent].values())
        n = faults.get(agent, 0)
        total = min(100, exam + direct[agent] + bonus) * 0.5**n
        result[agent] = {
            "score": round(float(total), 1),
            "exam": exam,
            "direct": direct[agent],
            "bonus": round(float(bonus), 1),
            "faults": n,
            "sponsors": {k: round(float(v), 1) for k, v in credit[agent].items()},
        }
    return result
