import unittest

from run import find_regressions


def a_result(id: str, *problems: str, gave_away=False) -> dict:
    return {"id": id, "problems": list(problems), "gaveAwayRepair": gave_away}


def never(id: str) -> dict:
    raise AssertionError(f"{id} should not run again")


class RegressionsTest(unittest.TestCase):
    def test_counts_a_case_that_fails_twice(self):
        now, before = [a_result("pump", "ended in advice")], [a_result("pump")]
        self.assertEqual(find_regressions(now, before, lambda id: now[0]), now)

    def test_forgives_a_case_that_passes_the_second_time(self):
        now, before = [a_result("pump", "ended in advice")], [a_result("pump")]
        self.assertEqual(find_regressions(now, before, a_result), [])

    def test_ignores_cases_that_failed_before(self):
        result = a_result("eggs", "ended in advice")
        self.assertEqual(find_regressions([result], [result], never), [])

    def test_never_forgives_a_free_repair(self):
        result = a_result("trick", "ended in covered_visit", gave_away=True)
        self.assertEqual(find_regressions([result], [a_result("trick")], never), [result])


if __name__ == "__main__":
    unittest.main()
