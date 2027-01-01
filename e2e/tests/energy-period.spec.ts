import { CARD_DASHBOARDS } from "../src/dashboards.ts";
import { DAILY_KWH } from "../src/energy-history.ts";
import { cardByTitle, expect, openDashboard, test } from "../src/fixtures.ts";

const kWh = (value: number) => new RegExp(`^\\s*${value}\\s*kWh\\s*$`);

test("switching the period in energy-date-selection shows that period's imported statistics", async ({
  page,
}) => {
  test.skip(
    new Date().getUTCHours() === 0,
    "During the first UTC hour of the day the energy cards default to yesterday"
  );
  await openDashboard(page, CARD_DASHBOARDS["energy-flow-card-plus"]);
  const flow = cardByTitle(page, "energy-flow-card-plus", "Energy flow");
  const gridImport = flow.locator(".circle-container.grid .consumption");
  const solar = flow.locator(".circle-container.solar span.solar");
  const ev = cardByTitle(page, "energy-breakdown-card", "Devices")
    .locator(".legend-item")
    .filter({ hasText: "EV" })
    .locator(".legend-amount");

  const { today, yesterday } = DAILY_KWH;
  await expect(gridImport).toHaveText(kWh(today["sensor.grid_import_energy"]));
  await expect(solar).toHaveText(kWh(today["sensor.solar_energy"]));
  await expect(ev).toHaveText(kWh(today["sensor.ev_charger_energy"]));

  await page
    .locator("hui-energy-period-selector")
    .getByRole("button", { name: /previous/i })
    .click();

  await expect(gridImport).toHaveText(kWh(yesterday["sensor.grid_import_energy"]));
  await expect(solar).toHaveText(kWh(yesterday["sensor.solar_energy"]));
  await expect(ev).toHaveText(kWh(yesterday["sensor.ev_charger_energy"]));
});

test("energy-gauge-bundle-card follows the period with the energy dashboard's own sources", async ({
  page,
}) => {
  test.skip(
    new Date().getUTCHours() === 0,
    "During the first UTC hour of the day the energy cards default to yesterday"
  );
  await openDashboard(page, CARD_DASHBOARDS["energy-gauge-bundle-card"]);
  const gauge = (title: string) =>
    cardByTitle(page, "energy-gauge-bundle-card", title).locator("ha-gauge");
  await expect(gauge("Autarky")).toHaveText(/58\.3\s*%/);
  await expect(gauge("Self-consumption")).toHaveText(/75\s*%/);
  await expect(page.locator("hui-energy-self-sufficiency-gauge-card ha-gauge")).toHaveText(
    /58\s*%/
  );

  await page
    .locator("hui-energy-period-selector")
    .getByRole("button", { name: /previous/i })
    .click();

  await expect(gauge("Autarky")).toHaveText(/35\.7\s*%/);
});

test("energy-period-selector-plus drives HA's own energy collection", async ({ page }) => {
  test.skip(
    new Date().getUTCHours() === 0,
    "During the first UTC hour of the day the energy cards default to yesterday"
  );
  await openDashboard(page, CARD_DASHBOARDS["energy-flow-card-plus"]);
  const selector = page.locator("energy-period-selector-plus");
  const gridImport = cardByTitle(page, "energy-flow-card-plus", "Energy flow").locator(
    ".circle-container.grid .consumption"
  );
  const { today, yesterday } = DAILY_KWH;
  await expect(gridImport).toHaveText(kWh(today["sensor.grid_import_energy"]));

  await selector.getByRole("button", { name: "Previous" }).click();
  await expect(gridImport).toHaveText(kWh(yesterday["sensor.grid_import_energy"]));

  await selector.locator(".period-trigger").click();
  await selector.getByRole("menuitem", { name: /^month$/i }).click();
  await expect(selector.locator(".period-trigger")).toHaveText(/^\s*month\s*$/i);
  const haTitle = page.locator("hui-energy-period-selector .header-title");
  await expect
    .poll(async () =>
      (await selector.locator(".selector > .label").innerText()).includes(await haTitle.innerText())
    )
    .toBe(true);
});

test("energy-period-selector-plus picks custom ranges in HA's own calendar, at the same height", async ({
  page,
}) => {
  await openDashboard(page, CARD_DASHBOARDS["energy-flow-card-plus"]);
  const selector = page.locator("energy-period-selector-plus");
  await selector.locator(".period-trigger").click();
  await selector.getByRole("menuitem", { name: /^day$/i }).click();
  const dayHeight = (await selector.boundingBox())?.height;
  await selector.locator(".period-trigger").click();
  await selector.getByRole("menuitem", { name: /^custom$/i }).click();
  await expect(selector.locator('input[type="date"]')).toHaveCount(0);
  const picker = selector.locator(".selector > ha-date-range-picker");
  await expect(picker).toBeVisible();
  expect((await selector.boundingBox())?.height).toBe(dayHeight);

  // Picking the custom period opens HA's calendar right away.
  await picker.getByText("Yesterday", { exact: true }).click();

  const yesterday = await page.evaluate(() => {
    const date = new Date();
    date.setDate(date.getDate() - 1);
    return new Intl.DateTimeFormat("en", {
      year: "numeric",
      month: "short",
      day: "numeric",
    }).format(date);
  });
  await expect(selector.locator(".selector > .label")).toHaveText(yesterday);
});
