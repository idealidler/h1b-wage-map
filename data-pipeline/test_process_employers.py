import unittest

from process_employers import (
    CountyLookup,
    assign_unique_slugs,
    build_profile_json,
    choose_display_name,
    entity_group_key,
    evaluate_exposure_record,
    link_related_entities,
    new_employer_acc,
    normalize_company_core_name,
    normalize_fein,
    normalize_pw_level,
    normalize_survey_name,
    normalize_wage_to_annual,
    process_row,
    resolve_base_soc_2018,
    slugify_employer,
    WageLookup,
)
from collections import Counter


class FakeWageLookup:
    def __init__(self, mapping):
        self.mapping = mapping
        self.soc_titles = {"15-1252": "Software Developers", "15-2051": "Data Scientists"}

    def get_pair(self, base_soc_2018: str, fips: str):
        return self.mapping.get((base_soc_2018, fips), (None, None))


class TestProcessEmployers(unittest.TestCase):
    def test_wage_unit_normalization(self):
        self.assertEqual(normalize_wage_to_annual(100, "Hour"), 208000.0)
        self.assertEqual(normalize_wage_to_annual(2000, "Week"), 104000.0)
        self.assertEqual(normalize_wage_to_annual(4000, "Bi-Weekly"), 104000.0)
        self.assertEqual(normalize_wage_to_annual(10000, "Month"), 120000.0)
        self.assertEqual(normalize_wage_to_annual(150000, "Year"), 150000.0)
        self.assertIsNone(normalize_wage_to_annual(150000, "Unknown"))
        self.assertIsNone(normalize_wage_to_annual(0, "Year"))
        self.assertIsNone(normalize_wage_to_annual(-10, "Hour"))

    def test_fein_and_entity_deduplication(self):
        self.assertEqual(normalize_fein("77-0493581"), "770493581")
        self.assertEqual(normalize_fein("00-0000000"), "")
        self.assertEqual(normalize_fein("12345"), "")

        # Same valid FEIN merges legal name variants
        k1, m1 = entity_group_key("GOOGLE LLC", "77-0493581")
        k2, m2 = entity_group_key("Google, Inc.", "77-0493581")
        self.assertEqual(k1, k2)
        self.assertEqual(m1, "fein")
        self.assertEqual(m2, "fein")

        # Distinct valid FEINs are never merged even if names look similar
        k3, _ = entity_group_key("Amazon.com Services LLC", "91-1646860")
        k4, _ = entity_group_key("Amazon Web Services, Inc.", "20-4938068")
        self.assertNotEqual(k3, k4)

        # Missing FEIN falls back conservatively to normalized core name
        k5, m5 = entity_group_key("DELOITTE CONSULTING LLP", None)
        k6, m6 = entity_group_key("Deloitte Consulting, L.L.P.", "")
        k7, _ = entity_group_key("DELOITTE TAX LLP", "")
        self.assertEqual(m5, "name_fallback")
        self.assertEqual(k5, k6)
        self.assertNotEqual(k5, k7)

        self.assertEqual(normalize_company_core_name("AMAZON.COM SERVICES LLC"), "AMAZON COM SERVICES")
        self.assertEqual(normalize_company_core_name("AMAZON WEB SERVICES, INC."), "AMAZON WEB SERVICES")

    def test_display_name_and_slug_uniqueness(self):
        self.assertEqual(
            choose_display_name(Counter({"GOOGLE LLC": 500, "Google LLC": 100})),
            "Google LLC",
        )
        self.assertEqual(
            choose_display_name(Counter({"Meta Platforms, Inc.": 400, "META PLATFORMS INC": 50})),
            "Meta Platforms, Inc.",
        )
        self.assertEqual(slugify_employer("Amazon.com Services LLC"), "amazon-com-services-llc")
        self.assertEqual(slugify_employer("AT&T Services, Inc."), "at-and-t-services-inc")

        a1 = new_employer_acc()
        a1["variants"]["Acme Corp"] = 10
        a2 = new_employer_acc()
        a2["variants"]["ACME CORP."] = 5
        assigned = assign_unique_slugs([("fein:111111111", a1), ("fein:222222222", a2)])
        self.assertEqual(assigned[0][1], "acme-corp")
        self.assertEqual(assigned[1][1], "acme-corp-2")

    def test_soc_repair_and_legacy_crosswalk(self):
        self.assertEqual(resolve_base_soc_2018("3021-11-01 00:00:00"), ("11-3021", "11-3021"))
        self.assertEqual(resolve_base_soc_2018("15-1132.00"), ("15-1132", "15-1252"))
        self.assertEqual(resolve_base_soc_2018("15-1252.00"), ("15-1252", "15-1252"))
        self.assertEqual(resolve_base_soc_2018("INVALID"), ("", ""))

    def test_county_lookup_normalization(self):
        counties = {
            "48113": ["Dallas County", "TX"],
            "51059": ["Fairfax County", "VA"],
            "51600": ["Fairfax city", "VA"],
            "36061": ["New York County", "NY"],
            "17043": ["DuPage County", "IL"],
            "29510": ["St. Louis city", "MO"],
        }
        cl = CountyLookup(counties)
        self.assertEqual(cl.resolve("DALLAS COUNTY", "TX"), "48113")
        self.assertEqual(cl.resolve("DALLAS", "TX"), "48113")
        self.assertEqual(cl.resolve("FAIRFAX CITY", "VA"), "51600")
        self.assertEqual(cl.resolve("FAIRFAX", "VA"), "51059")
        self.assertEqual(cl.resolve("MANHATTAN", "NY"), "36061")
        self.assertEqual(cl.resolve("DU PAGE", "IL"), "17043")
        self.assertEqual(cl.resolve("SAINT LOUIS CITY", "MO"), "29510")
        self.assertEqual(cl.resolve("NONEXISTENT", "ZZ"), "")

    def test_exposure_evaluation(self):
        cur = [100000, 125000, 150000, 175000]
        est = [125000, 155000, 185000, 215000]

        self.assertEqual(evaluate_exposure_record(220000, cur, est, "IV")["bucket"], "holds")
        self.assertEqual(evaluate_exposure_record(160000, cur, est, "III")["bucket"], "drop1")
        self.assertEqual(evaluate_exposure_record(176000, cur, est, "IV")["bucket"], "drop2plus")
        self.assertEqual(evaluate_exposure_record(110000, cur, est, "I")["bucket"], "dropsBelowL1")
        self.assertEqual(evaluate_exposure_record(95000, cur, est, "I")["bucket"], "belowCurrentL1")

        res = evaluate_exposure_record(130000, cur, est, "II")
        self.assertEqual(res["filed_gap"], 25000.0)
        self.assertEqual(res["below_est_l1"], False)

    def test_process_row_status_separation_and_profile_build(self):
        counties = {"06085": ["Santa Clara County", "CA"]}
        cl = CountyLookup(counties)
        wl = FakeWageLookup({
            ("15-1252", "06085"): ([140000, 170000, 200000, 230000], [170000, 205000, 240000, 275000]),
        })
        acc_map = {}

        # Certified full-time H-1B
        process_row({
            "visa_class": "H-1B",
            "status": "Certified",
            "employer_name": "Example Tech Inc",
            "employer_fein": "12-3456789",
            "employer_city": "San Jose",
            "employer_state": "CA",
            "naics": "541511",
            "soc_code": "15-1252.00",
            "soc_title": "Software Developers",
            "full_time": "Y",
            "total_workers": "2",
            "new_employment": "1",
            "change_employer": "1",
            "secondary_entity": "Yes",
            "secondary_entity_name": "Client Corp",
            "worksite_county": "SANTA CLARA",
            "worksite_state": "CA",
            "total_worksite_locations": "1",
            "wage_from": "160000",
            "wage_to": "190000",
            "wage_unit": "Year",
            "prevailing_wage": "150000",
            "pw_unit": "Year",
            "pw_level": "II",
            "h1b_dependent": "No",
            "willful_violator": "No",
        }, "2025", acc_map, cl, wl)

        # Certified hourly survey-based filing
        process_row({
            "visa_class": "H-1B",
            "status": "Certified",
            "employer_name": "EXAMPLE TECH, INC.",
            "employer_fein": "12-3456789",
            "soc_code": "15-1252.00",
            "full_time": "Y",
            "worksite_county": "SANTA CLARA COUNTY",
            "worksite_state": "CA",
            "wage_from": "100",
            "wage_unit": "Hour",
            "prevailing_wage": "80",
            "pw_unit": "Hour",
            "pw_other_source": "Survey",
            "pw_survey_name": "RADFORD GLOBAL TECHNOLOGY SURVEY",
            "h1b_dependent": "No",
            "secondary_entity": "No",
        }, "2026", acc_map, cl, wl)

        # Part-time certified (must be excluded from annual wage stats & exposure)
        process_row({
            "visa_class": "H-1B",
            "status": "Certified",
            "employer_name": "Example Tech Inc",
            "employer_fein": "12-3456789",
            "soc_code": "15-1252.00",
            "full_time": "N",
            "worksite_county": "SANTA CLARA",
            "worksite_state": "CA",
            "wage_from": "80",
            "wage_unit": "Hour",
        }, "2025", acc_map, cl, wl)

        # Withdrawn / Denied (must NOT pollute certified wage stats)
        process_row({
            "visa_class": "H-1B",
            "status": "Denied",
            "employer_name": "Example Tech Inc",
            "employer_fein": "12-3456789",
            "wage_from": "50000",
            "wage_unit": "Year",
        }, "2025", acc_map, cl, wl)

        # Non H-1B visa (ignored)
        process_row({
            "visa_class": "E-3 Australian",
            "status": "Certified",
            "employer_name": "Example Tech Inc",
            "employer_fein": "12-3456789",
        }, "2025", acc_map, cl, wl)

        self.assertEqual(len(acc_map), 1)
        gkey = "fein:123456789"
        prof = build_profile_json(gkey, 1, "example-tech-inc", acc_map[gkey], counties, ["FY2025 Q1"], [])
        self.assertEqual(prof["coverage"]["certifiedCount"], 3)
        self.assertEqual(prof["coverage"]["totalRows"], 4)
        self.assertEqual(prof["statusBreakdown"]["denied"], 1)
        self.assertEqual(prof["coverage"]["partTimeCertified"], 1)
        self.assertEqual(prof["salary"]["count"], 2)
        self.assertEqual(prof["salary"]["median"], 184000)  # median of [160000, 208000]
        self.assertEqual(prof["wageSource"]["survey"], 1)
        self.assertEqual(prof["wageSource"]["topSurveys"][0]["name"], "Radford Global Technology Survey")
        self.assertEqual(prof["compliance"]["secondaryEntity"]["yes"], 1)
        self.assertEqual(prof["exposure2027"]["modeledCount"], 2)
        self.assertEqual(prof["exposure2027"]["belowEst2027L1Count"], 1)  # 160k < 170k
        self.assertEqual(prof["entityConsolidation"]["variantCount"], 2)

    def test_survey_and_level_normalization(self):
        self.assertEqual(normalize_pw_level("ii"), "II")
        self.assertEqual(normalize_pw_level("N/A"), "NA")
        self.assertEqual(normalize_survey_name("RADFORD GLOBAL TECHNOLOGY SURVEY"), "Radford Global Technology Survey")
        self.assertEqual(normalize_survey_name("N/A"), "")

    def test_related_entity_linking(self):
        p1 = {"slug": "amazon-com", "name": "Amazon.com Services LLC", "coverage": {"certifiedCount": 10000}, "relatedEntities": []}
        p2 = {"slug": "amazon-aws", "name": "Amazon Web Services, Inc.", "coverage": {"certifiedCount": 5000}, "relatedEntities": []}
        p3 = {"slug": "google-llc", "name": "Google LLC", "coverage": {"certifiedCount": 8000}, "relatedEntities": []}
        link_related_entities([p1, p2, p3])
        self.assertEqual(len(p1["relatedEntities"]), 1)
        self.assertEqual(p1["relatedEntities"][0]["slug"], "amazon-aws")
        self.assertEqual(len(p3["relatedEntities"]), 0)


if __name__ == "__main__":
    unittest.main()
