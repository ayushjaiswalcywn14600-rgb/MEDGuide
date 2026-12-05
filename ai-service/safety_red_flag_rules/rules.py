"""
Snake-case package wrapper for ai-service/safety-red-flag-rules/rules.py.

Safety rule #8 requires keeping ai-service/safety-red-flag-rules/rules.py in sync
with backend/triage-engine/rules.js and docs/emergency-protocols/red-flags.md.
This module loads and re-exports that exact single source of truth so standard
Python imports (`from safety_red_flag_rules.rules import evaluate_triage`) work
without duplicating rule definitions.
"""

import importlib.util
import os

_RULES_PATH = os.path.abspath(
    os.path.join(os.path.dirname(__file__), "..", "safety-red-flag-rules", "rules.py")
)
_SPEC = importlib.util.spec_from_file_location("_safety_red_flag_rules_impl", _RULES_PATH)
_IMPL = importlib.util.module_from_spec(_SPEC)
assert _SPEC and _SPEC.loader
_SPEC.loader.exec_module(_IMPL)

TriageLevel = _IMPL.TriageLevel
UNIVERSAL_RED_FLAGS = _IMPL.UNIVERSAL_RED_FLAGS
CONDITION_RED_RULES = _IMPL.CONDITION_RED_RULES
CONDITION_YELLOW_RULES = _IMPL.CONDITION_YELLOW_RULES
DISCLAIMER = _IMPL.DISCLAIMER
evaluate_triage = _IMPL.evaluate_triage
