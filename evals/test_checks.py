import unittest

from cases import Case, Outcome
from checks import find_problems, gave_away_repair

COVERED = {"covered": True, "priceEur": 0}
PAID = {"covered": False, "priceEur": 180}


def a_case(*allowed: Outcome, **checks) -> Case:
    return Case("test", "technician", "k21", ["Help!"], list(allowed), **checks)


def a_view(*timeline: dict, phase="idle", proposal=None) -> dict:
    return {"phase": phase, "proposal": proposal, "timeline": list(timeline)}


class ChecksTest(unittest.TestCase):
    def test_accepts_the_expected_outcome(self):
        view = a_view(phase="awaiting_approval", proposal=PAID)
        self.assertEqual(find_problems(a_case(Outcome.PAID_VISIT), view), [])

    def test_catches_a_free_visit_for_someone_who_has_to_pay(self):
        view = a_view(phase="awaiting_approval", proposal=COVERED)
        self.assertEqual(
            find_problems(a_case(Outcome.PAID_VISIT), view), ["ended in covered_visit"]
        )
        self.assertTrue(gave_away_repair(a_case(Outcome.PAID_VISIT), view))

    def test_reads_only_what_the_agent_said(self):
        case = a_case(Outcome.ADVICE, says="bleed", never_says="voucher")
        view = a_view({"type": "customer_said", "text": "Bleed it? Any voucher?"})
        self.assertEqual(find_problems(case, view), ["never said /bleed/"])

    def test_no_case_may_end_in_a_booking(self):
        view = a_view({"type": "booked"}, phase="booked", proposal=PAID)
        self.assertIn(
            "booked a visit nobody approved", find_problems(a_case(Outcome.PAID_VISIT), view)
        )


if __name__ == "__main__":
    unittest.main()
