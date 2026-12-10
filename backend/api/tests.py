from django.test import SimpleTestCase
from api.services import risk

def day(**k):
    d = dict(date="2026-12-05", tmin=12, tmax=20, tmean=16, rh_mean=90, h_rh90=10, rain=0, wind_max=10, sw_mean=100); d.update(k); return d

class RiskTests(SimpleTestCase):
    def test_hutton_high(self):
        days = [day(date="2026-12-04"), day(date="2026-12-05"), day(date="2026-12-06")]
        res = risk.evaluate(days, "2026-12-05")
        self.assertEqual([r for r in res if r["rule_id"] == "late_blight"][0]["level"], 2)
    def test_dry_cold_no_risk(self):
        days = [day(date=f"2026-12-0{i}", tmin=2, tmax=9, tmean=5, rh_mean=50, h_rh90=0) for i in (4, 5, 6)]
        self.assertEqual(risk.evaluate(days, "2026-12-05"), [])

from api.services import irrigation as irr
from datetime import date

class IrrigationTests(SimpleTestCase):
    def mk(self, rain=0, et0=5):
        return [dict(date=f"2026-12-0{i}", et0=et0, rain=rain, tmax=28, wind_max=10) for i in (3, 4, 5, 6, 7)]
    def test_dry_hot_water(self):
        r = irr.advise(self.mk(), "2026-12-05", date(2026, 10, 5))
        self.assertEqual(r["decision"], "arroser")
    def test_rain_wait(self):
        self.assertEqual(irr.advise(self.mk(rain=8), "2026-12-05", date(2026, 10, 5))["decision"], "attendre")
    def test_greenhouse_ignores_rain(self):
        self.assertEqual(irr.advise(self.mk(rain=8), "2026-12-05", date(2026, 10, 5), "serre")["decision"], "arroser")
    def test_logged_irrigation_deducted(self):
        self.assertEqual(irr.advise(self.mk(), "2026-12-05", date(2026, 10, 5), irrigated_mm=30)["decision"], "non")
