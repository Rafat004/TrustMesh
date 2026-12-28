import pytest

from TrustMesh.cases import CASES, run_case


@pytest.mark.parametrize("case", CASES)
def test_case(case):
    result = run_case(case)
    assert result["passed"], result
    if case == "bad-work":
        assert result["before"] == 20 and result["after"] == 10
        assert "Nova" in result["response"]
