"""R1 refocus: module-aware skip markers for the labs test suites.

A labs test SKIPs (never vacuously passes, never fails) when its module is not
in LABS_MODULES. The condition reads the SAME Settings instance the router
gating uses, so "skipped" and "route not registered" can never disagree - if
they ever did, the gate test (test_labs_gate.py) catches it.

Usage at the top of a labs test module:

    from labs_marks import need
    pytestmark = need("youtube")

Multiple modules: need("tasks", "knowledge") skips unless ALL are enabled.
"""
import pytest

from app.core.config import settings

_ENABLED = frozenset(settings.LABS_MODULES)


def need(*modules: str):
    missing = [m for m in modules if m not in _ENABLED]
    return pytest.mark.skipif(
        bool(missing),
        reason=f"labs module(s) not enabled: {', '.join(missing)} (set LABS_MODULES to run)",
    )
