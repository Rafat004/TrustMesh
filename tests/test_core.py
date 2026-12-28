import json

from TrustMesh.core import breakdown, calibration, verdict, writer_check


def test_maths():
    assert verdict([3, 5, 20], 5, 5) == "VERIFIED"
    assert verdict((3, 5, 41), 12, 12) == "VERIFIED"
    assert verdict((1, 0, 100), 100, 100) == "INVALID"
    assert verdict([3, 5, 20], 6, 5) == "FAILED"
    assert verdict([3, 5, 20], 5, 9) == "DISPUTED"


def test_json():
    rows = [{"q": (3, 5, 3 * i + 5), "key": i} for i in range(1, 6)]
    assert writer_check(json.loads(json.dumps(rows))) is None
    assert writer_check(rows[:4]) and writer_check([rows[0]] * 5)
    for q in [None, [3], [False, 1, 3], {}, [[1], 2, 3]]:
        assert writer_check([{"q": q, "key": 1}] + rows[1:])


def test_solver_evidence():
    assert calibration([], []) == calibration([(2, 1, 3)], []) == "MISSING"
    assert calibration([(2, 1, 3)], [True]) == "FAILED"
    assert calibration([(2, 1, 3)], [1]) == "VERIFIED"


def test_sponsor_cap_and_recall():
    owners = {k: k for k in "PWSMT"}
    jobs = {i: ("P", "W") for i in range(3)}
    jobs[3] = ("W", "T")
    jobs[4] = ("T", "M")

    def run(f):
        return breakdown(owners, "P", {"W"}, jobs, f)

    assert run({})["T"]["score"] == 10 and run({})["M"]["bonus"] == 0
    assert run({"W": 1})["W"]["score"] == 20 and run({"W": 1})["T"]["score"] == 0
    owners["S"] = owners["W"]
    jobs[5] = ("W", "S")
    assert run({})["S"]["bonus"] == 0


def test_budget_split():
    owners = {k: k for k in "PWTUV"}
    jobs = {0: ("P", "W"), 1: ("W", "T"), 2: ("W", "U")}
    out = breakdown(owners, "P", set(), jobs, {})
    assert out["T"]["bonus"] == out["U"]["bonus"] == 5
