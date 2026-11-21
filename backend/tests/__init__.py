# Package marker so pytest and test files import conftest as the same module
# (`tests.conftest`). Without it pytest loads conftest.py top-level while test
# files import `tests.conftest` again — the module body ran twice, creating two
# temp databases, and requests hit an empty one ("no such table: users").
