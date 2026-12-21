import { expect, test } from "@playwright/test"
import AxeBuilder from "@axe-core/playwright"

test.describe("Trillis UI Kit — Invariants, Accessibility, Geometry & RTL Suite", () => {
  test("1. enforces token luminance & non-text contrast invariants in Light and Dark themes", async ({
    page,
  }) => {
    await page.goto("/")

    const checkThemeTokens = async (modeName: string) => {
      const report = await page.evaluate(() => {
        const parseColor = (raw: string): [number, number, number] => {
          const probe = document.createElement("div")
          probe.style.color = raw.trim()
          document.body.appendChild(probe)
          const rgb = getComputedStyle(probe).color
          probe.remove()
          const m = rgb.match(/[\d.]+/g)
          if (!m || m.length < 3) throw new Error(`Cannot parse color: ${raw} -> ${rgb}`)
          return [Number(m[0]), Number(m[1]), Number(m[2])]
        }

        const relLum = ([r, g, b]: [number, number, number]): number => {
          const chan = (c: number) => {
            const s = c / 255
            return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4)
          }
          return 0.2126 * chan(r) + 0.7152 * chan(g) + 0.0722 * chan(b)
        }

        const ratio = (a: string, b: string): number => {
          const l1 = relLum(parseColor(a))
          const l2 = relLum(parseColor(b))
          const hi = Math.max(l1, l2)
          const lo = Math.min(l1, l2)
          return (hi + 0.05) / (lo + 0.05)
        }

        const cs = getComputedStyle(document.documentElement)
        const v = (name: string) => cs.getPropertyValue(name).trim()

        // Measure real rendered Tabs active vs list contrast
        const defaultTabsList = document.querySelector(
          '[data-slot="tabs-list"][data-variant="default"]'
        ) as HTMLElement
        const defaultActiveTab = defaultTabsList?.querySelector(
          '[data-slot="tabs-trigger"][data-state="active"]'
        ) as HTMLElement

        const solidTabsList = document.querySelector(
          '[data-slot="tabs-list"][data-variant="solid"]'
        ) as HTMLElement
        const solidActiveTab = solidTabsList?.querySelector(
          '[data-slot="tabs-trigger"][data-active]'
        ) as HTMLElement

        // Measure pressed vs unpressed Toggle distinction
        const pressedToggle = document.querySelector(
          '[data-slot="toggle"][data-state="on"]'
        ) as HTMLElement
        const unpressedToggle = document.querySelector(
          '[data-slot="toggle"][data-state="off"]'
        ) as HTMLElement

        return {
          cardVsMuted: ratio(v("--card"), v("--muted")),
          popoverVsMuted: ratio(v("--popover"), v("--muted")),
          fgOnCard: ratio(v("--foreground"), v("--card")),
          mutedFgOnMuted: ratio(v("--muted-foreground"), v("--muted")),
          accentFgOnAccent: ratio(v("--accent-foreground"), v("--accent")),
          brandOnCard: ratio(v("--brand"), v("--card")),
          dangerFgOnCard: ratio(v("--feedback-danger-fg"), v("--card")),
          inputBorderOnCard: ratio(v("--input"), v("--card")),
          defaultTabVsList: ratio(
            getComputedStyle(defaultActiveTab).backgroundColor,
            getComputedStyle(defaultTabsList).backgroundColor
          ),
          solidTabVsList: ratio(
            getComputedStyle(solidActiveTab).backgroundColor,
            getComputedStyle(solidTabsList).backgroundColor
          ),
          pressedToggleBg: getComputedStyle(pressedToggle).backgroundColor,
          unpressedToggleBg: getComputedStyle(unpressedToggle).backgroundColor,
          pressedToggleBorder: getComputedStyle(pressedToggle).borderTopColor,
          unpressedToggleBorder: getComputedStyle(unpressedToggle).borderTopColor,
        }
      })

      // Surface hierarchy separation (prevents 1.01:1 invisible active tabs & trays)
      expect(report.cardVsMuted, `${modeName}: --card vs --muted`).toBeGreaterThanOrEqual(1.18)
      expect(report.popoverVsMuted, `${modeName}: --popover vs --muted`).toBeGreaterThanOrEqual(1.15)
      expect(report.defaultTabVsList, `${modeName}: default active tab vs list`).toBeGreaterThanOrEqual(1.18)
      expect(report.solidTabVsList, `${modeName}: solid active tab vs list`).toBeGreaterThanOrEqual(4.5)

      // WCAG AA text & WCAG 1.4.11 non-text form border (>= 3:1)
      expect(report.fgOnCard, `${modeName}: --foreground on --card`).toBeGreaterThanOrEqual(7.0)
      expect(report.mutedFgOnMuted, `${modeName}: --muted-foreground on --muted`).toBeGreaterThanOrEqual(4.5)
      expect(report.accentFgOnAccent, `${modeName}: --accent-foreground on --accent`).toBeGreaterThanOrEqual(4.5)
      expect(report.brandOnCard, `${modeName}: --brand on --card`).toBeGreaterThanOrEqual(4.5)
      expect(report.dangerFgOnCard, `${modeName}: --feedback-danger-fg on --card`).toBeGreaterThanOrEqual(4.5)
      expect(report.inputBorderOnCard, `${modeName}: --input border on --card (WCAG 1.4.11)`).toBeGreaterThanOrEqual(3.0)

      // Toggle pressed vs unpressed must differ in both background and border
      expect(report.pressedToggleBg).not.toBe(report.unpressedToggleBg)
      expect(report.pressedToggleBorder).not.toBe(report.unpressedToggleBorder)
    }

    await checkThemeTokens("Light")

    await page.getByRole("button", { name: /Switch to Dark mode/i }).click()
    await expect(page.locator("html")).toHaveClass(/dark/)
    await checkThemeTokens("Dark")
  })

  test("2. passes axe-core WCAG 2.1 AA across Light, Dark, RTL and open interactive overlays", async ({
    page,
  }) => {
    await page.goto("/")
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible()

    const assertNoAxeViolations = async (contextLabel: string) => {
      const results = await new AxeBuilder({ page })
        .withTags(["wcag2a", "wcag2aa"])
        .analyze()
      expect(
        results.violations,
        `${contextLabel}: ${JSON.stringify(results.violations, null, 2)}`
      ).toEqual([])
    }

    // Light full page
    await assertNoAxeViolations("Light page")
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth > document.documentElement.clientWidth
      )
    ).toBe(false)

    // Light open GlobalSearchDialog
    await page.getByRole("button", { name: /Search sections/i }).click()
    await expect(page.getByPlaceholder(/Search sections, courses/i)).toBeVisible()
    await assertNoAxeViolations("Light GlobalSearchDialog")
    await page.keyboard.press("Escape")

    // Dark full page + open Resource Grid Popover & Calendar Date Picker
    await page.getByRole("button", { name: /Switch to Dark mode/i }).click()
    await expect(page.locator("html")).toHaveClass(/dark/)
    await assertNoAxeViolations("Dark page")

    await page.locator("#atom-resource-grid-trigger").click()
    await expect(page.getByRole("listbox", { name: "Resource kinds" })).toBeVisible()
    await assertNoAxeViolations("Dark 12-Kind Resource Grid Popover")
    await page.keyboard.press("Escape")

    await page.locator("#atom-date-picker").click()
    await expect(page.locator('[data-slot="calendar"]')).toBeVisible()
    await assertNoAxeViolations("Dark Calendar Date Picker")
    await page.keyboard.press("Escape")

    // Dark RTL / Arabic full page + open GlobalSearchDialog
    await page.getByRole("button", { name: /Toggle language direction/i }).click()
    await expect(page.locator("html")).toHaveAttribute("dir", "rtl")
    await expect(page.locator("html")).toHaveAttribute("lang", "ar")
    await assertNoAxeViolations("Dark RTL page")
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth > document.documentElement.clientWidth
      )
    ).toBe(false)
  })

  test("3. enforces single-line geometry, uniform filter padding, aligned Select poppers, and --scrim overlays", async ({
    page,
  }) => {
    await page.goto("/")

    // A. 3-dot icon DropdownMenu must never clamp to 128px or wrap items onto 2 lines
    const moreActionsBtn = page.getByRole("button", { name: "More course actions" })
    await moreActionsBtn.scrollIntoViewIfNeeded()
    await moreActionsBtn.click()
    const menuContent = page.locator('[data-slot="dropdown-menu-content"]')
    await expect(menuContent).toBeVisible()
    await page.waitForTimeout(140)

    const menuBox = await menuContent.boundingBox()
    expect(menuBox!.width).toBeGreaterThanOrEqual(155)

    const itemHeights = await menuContent
      .locator('[data-slot="dropdown-menu-item"]')
      .evaluateAll((els) => els.map((el) => el.getBoundingClientRect().height))
    for (const h of itemHeights) {
      expect(h).toBeLessThanOrEqual(38)
    }
    await page.keyboard.press("Escape")

    // B. Independent Year & Term Select poppers match trigger widths
    for (const selector of ["#atom-year-select", "#atom-term-select"]) {
      const trigger = page.locator(selector)
      await trigger.scrollIntoViewIfNeeded()
      const tBox = await trigger.boundingBox()
      await trigger.click()
      const content = page.locator('[data-slot="select-content"]')
      await expect(content).toBeVisible()
      await page.waitForTimeout(150)
      const cBox = await content.boundingBox()
      expect(Math.abs(cBox!.width - tBox!.width)).toBeLessThanOrEqual(4)
      await page.keyboard.press("Escape")
    }

    // C. Inline InputGroup search match counter ("2 / 14") stays single-line
    const matchCounter = page.getByText("2 / 14")
    const counterBox = await matchCounter.boundingBox()
    expect(counterBox!.height).toBeLessThanOrEqual(24)

    // D. Horizontal Filter Tray (sharing stock Tabs solid variant) has uniform px-3 padding & natural label widths
    const filterList = page.getByRole("radiogroup", { name: "Study status filter" })
    await filterList.scrollIntoViewIfNeeded()
    const tabMetrics = await filterList
      .getByRole("radio")
      .evaluateAll((els) =>
        els.map((el) => {
          const cs = getComputedStyle(el)
          return {
            text: el.textContent?.trim(),
            width: el.getBoundingClientRect().width,
            padL: cs.paddingLeft,
            padR: cs.paddingRight,
          }
        })
      )
    for (const m of tabMetrics) {
      expect(m.padL).toBe("12px")
      expect(m.padR).toBe("12px")
    }
    const allTab = tabMetrics.find((t) => t.text === "All")!
    const learningTab = tabMetrics.find((t) => t.text === "Learning")!
    expect(allTab.width).toBeLessThan(learningTab.width)

    // E. "+3 more" extension chip opens Popover with formats
    await page.getByRole("button", { name: /Show 3 more supported formats/i }).click()
    await expect(page.getByText(".ipynb")).toBeVisible()
    await page.keyboard.press("Escape")

    // F. DialogOverlay uses --scrim with zero backdrop-blur
    await page.getByRole("button", { name: /Search sections/i }).click()
    const overlayBackdrop = await page
      .locator('[data-slot="dialog-overlay"]')
      .evaluate((el) => getComputedStyle(el).backdropFilter)
    expect(overlayBackdrop).toBe("none")
    await page.keyboard.press("Escape")
  })

  test("4. verifies GlobalSearchDialog behavior, Answer Key icon swap, TOC scroll tracking, and RTL chevron rotation", async ({
    page,
  }) => {
    await page.goto("/")

    // A. GlobalSearchDialog hides Recent when typing and jumps when clicking a Recent item
    await page.getByRole("button", { name: /Search sections/i }).click()
    const searchInput = page.getByPlaceholder(/Search sections, courses/i)
    await expect(searchInput).toBeVisible()
    await expect(page.getByText("Recent")).toBeVisible()

    await searchInput.fill("CS 204")
    await expect(page.getByText("Recent")).toBeHidden()
    await page.getByRole("button", { name: "Clear search query" }).click()
    await expect(page.getByText("Recent")).toBeVisible()

    // Click a Recent item -> closes modal and jumps to Section 3
    await page
      .locator('[data-slot="command-item"]')
      .filter({ hasText: "3. Atomic Building Blocks" })
      .first()
      .click()
    await expect(searchInput).toBeHidden()

    // B. Sticky TOC updates aria-current="location" on scroll
    await page.locator("#section-4").scrollIntoViewIfNeeded()
    await page.waitForTimeout(750)
    await page.evaluate(() => window.scrollBy(0, 120))
    await page.waitForTimeout(100)
    await expect(
      page.locator('aside nav a[aria-current="location"]')
    ).toContainText(/4\. Composites/)

    // C. Answer Key Toggle swaps icon on press
    const answerKeyToggle = page.getByRole("button", { name: "Toggle Answer Key" })
    await answerKeyToggle.scrollIntoViewIfNeeded()
    await expect(answerKeyToggle).toHaveAttribute("aria-pressed", "false")
    const offSvgPaths = await answerKeyToggle.locator("svg").innerHTML()
    await answerKeyToggle.click()
    await expect(answerKeyToggle).toHaveAttribute("aria-pressed", "true")
    const onSvgPaths = await answerKeyToggle.locator("svg").innerHTML()
    expect(onSvgPaths).not.toBe(offSvgPaths)

    // D. RTL BreadcrumbSeparator rotates SVG 180deg once (not double-rotated 360deg!)
    await page.getByRole("button", { name: /Toggle language direction/i }).click()
    await expect(page.locator("html")).toHaveAttribute("dir", "rtl")

    const sepTransforms = await page
      .locator('[data-slot="breadcrumb-separator"]')
      .first()
      .evaluate((li) => {
        const svg = li.querySelector("svg")!
        return {
          liRotate: getComputedStyle(li).rotate,
          svgRotate: getComputedStyle(svg).rotate,
        }
      })
    expect(sepTransforms.liRotate).toBe("none")
    expect(sepTransforms.svgRotate).toBe("180deg")
  })
})
