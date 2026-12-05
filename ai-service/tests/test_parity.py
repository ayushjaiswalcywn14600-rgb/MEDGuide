import json
from pathlib import Path
import pytest

from safety_red_flag_rules.rules import evaluate_triage

FIXTURES_PATH = Path(__file__).resolve().parents[2] / "shared-fixtures" / "triage-cases.json"
CASES = json.loads(FIXTURES_PATH.read_text(encoding="utf-8"))


def test_fixture_minimum_case_count():
    assert len(CASES) >= 30


@pytest.mark.parametrize("case", CASES, ids=[c["id"] for c in CASES])
def test_rule_parity_against_shared_fixture(case):
    result = evaluate_triage(case["input"])
    assert result["level"] == case["expectedLevel"], (
        f"Parity mismatch for {case['id']} ({case['description']}): "
        f"expected {case['expectedLevel']}, got {result['level']}"
    )
    assert "not a final medical diagnosis" in result["disclaimer"]
