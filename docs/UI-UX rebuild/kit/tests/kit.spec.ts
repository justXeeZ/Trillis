import { expect, test } from "@playwright/test"
import AxeBuilder from "@axe-core/playwright"

test.describe("Trillis UI Kit — Light, Dark, RTL & Accessibility", () => {
  test("passes axe-core WCAG AA checks and has no horizontal overflow in Light, Dark, and RTL", async ({
    page,
  }) => {
    await page.goto("/")
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible()

    // 1. Light (LTR)
    const lightResults = await new AxeBuilder({ page })
      .withTags(["wcag2a", "wcag2aa"])
      .analyze()
    expect(lightResults.violations, JSON.stringify(lightResults.violations, null, 2)).toEqual([])

    const lightOverflow = await page.evaluate(
      () => document.documentElement.scrollWidth > document.documentElement.clientWidth
    )
    expect(lightOverflow).toBe(false)

    // 2. Dark (LTR)
    await page.getByRole("button", { name: /Switch to Dark mode/i }).click()
    await expect(page.locator("html")).toHaveClass(/dark/)
    await page.waitForTimeout(260)

    const darkResults = await new AxeBuilder({ page })
      .withTags(["wcag2a", "wcag2aa"])
      .analyze()
    expect(darkResults.violations, JSON.stringify(darkResults.violations, null, 2)).toEqual([])

    // 3. Dark (RTL / Arabic)
    await page.getByRole("button", { name: /Toggle language direction/i }).click()
    await expect(page.locator("html")).toHaveAttribute("dir", "rtl")
    await expect(page.locator("html")).toHaveAttribute("lang", "ar")

    const rtlDarkResults = await new AxeBuilder({ page })
      .withTags(["wcag2a", "wcag2aa"])
      .analyze()
    expect(
      rtlDarkResults.violations,
      JSON.stringify(rtlDarkResults.violations, null, 2)
    ).toEqual([])

    const rtlOverflow = await page.evaluate(
      () => document.documentElement.scrollWidth > document.documentElement.clientWidth
    )
    expect(rtlOverflow).toBe(false)
  })

  test("wired CommandDialog search opens and jumps to sections; Tabs height is crisp h-8", async ({
    page,
  }) => {
    await page.goto("/")

    // Open search via navbar button
    await page.getByRole("button", { name: /Search kit sections/i }).click()
    const searchInput = page.getByPlaceholder(/Jump to section/i)
    await expect(searchInput).toBeVisible()

    await searchInput.fill("Overlays")
    await page.getByRole("option", { name: /6\. Overlays & Menus/i }).click()
    await expect(searchInput).toBeHidden()

    // Verify TabsList height matches radix-nova h-8 (32px) now that shadcn/tailwind.css is loaded
    const tabsHeight = await page
      .locator('[data-slot="tabs-list"]')
      .first()
      .evaluate((el) => el.getBoundingClientRect().height)
    expect(tabsHeight).toBeLessThanOrEqual(34)

    // Verify Sheet opens cleanly from logical end
    await page.getByRole("button", { name: /Open Sheet/i }).click()
    await expect(page.getByRole("dialog")).toBeVisible()
    await page.getByRole("button", { name: "Done" }).click()
    await expect(page.getByRole("dialog")).toBeHidden()
  })
})
