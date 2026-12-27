import test from "node:test";
import assert from "node:assert/strict";
import { formatDate, isLocale, translate } from "../src/lib/i18n";
import { CATEGORIES } from "../src/lib/categories";

test("isLocale only accepts nl and en", () => {
  assert.equal(isLocale("nl"), true);
  assert.equal(isLocale("en"), true);
  assert.equal(isLocale("fr"), false);
  assert.equal(isLocale(null), false);
});

test("translate returns Dutch and English strings and fills variables", () => {
  assert.equal(translate("nl", "trip.save"), "Opslaan");
  assert.equal(translate("en", "trip.save"), "Save");
  assert.equal(translate("en", "nonexistent.key" as never), "nonexistent.key");
});

test("formatDate renders in the requested locale", () => {
  const nl = formatDate("2027-03-25", "nl");
  const en = formatDate("2027-03-25", "en");
  assert.match(nl, /2027/);
  assert.match(en, /2027/);
  assert.notEqual(nl, en);
  assert.equal(formatDate(null, "en"), "");
  assert.equal(formatDate("not-a-date", "en"), "");
});

test("all eight categories have a unique id, colour variable and translation", () => {
  assert.equal(CATEGORIES.length, 8);
  assert.equal(new Set(CATEGORIES.map((c) => c.id)).size, 8);
  assert.equal(new Set(CATEGORIES.map((c) => c.colorVar)).size, 8);
  for (const category of CATEGORIES) {
    for (const locale of ["nl", "en"] as const) {
      const label = translate(locale, category.labelKey);
      assert.ok(label.length > 0, `missing label for ${category.id} (${locale})`);
      assert.notEqual(label, category.labelKey);
    }
  }
});
