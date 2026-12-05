/** @owner CLIENT — owner rules 2026-11-18: drops tick, feedback benefits, public booking link, staff-made booking pay page, check-in deep link. */
import { expect, test } from '@playwright/test'
import { seed } from './seed'

/** a time today in the browser's timezone (Asia/Kolkata, see playwright.config) */
const atIndia = (h: number, m: number) => { const ymd = new Date(Date.now() + 5.5 * 3600e3).toISOString().slice(0, 10); return new Date(`${ymd}T${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:00+05:30`) }
const state = (page: import('@playwright/test').Page) => page.evaluate(() => JSON.parse(localStorage.getItem('bewise-client-v1') || '{}').state)

test('dose check-ins: each dose asks how you feel, then View my progress shows the 25 days', async ({ page }) => {
  await seed(page)
  await page.goto('/app')
  await expect(page.getByRole('group', { name: 'Today: 0 of 4 doses' })).toBeVisible()
  // Home (owner 2026-11-20): bottle + 4 drops; each tapped drop lowers the bottle
  const bottle = async () => Number((await page.getByRole('img', { name: /Remedy bottle/ }).getAttribute('aria-label'))!.match(/(\d+)%/)![1])
  const before = await bottle()
  // owner 2026-11-24: every dose asks how they feel (the mood logger opens); close it and carry on
  // owner 2026-11-27: logging a feeling is optional (Skip), and no note popup until the last dose
  for (let i = 1; i <= 4; i++) {
    await page.getByRole('button', { name: `Dose ${i}`, exact: true }).click()
    await expect(page.getByRole('slider', { name: 'How pleasant or unpleasant' })).toBeVisible({ timeout: 3000 })
    if (i % 2) await page.getByRole('button', { name: 'Skip for now' }).click()
    else await page.keyboard.press('Escape')
    await expect(page.getByRole('dialog', { name: 'Log how you feel' })).toHaveCount(0)
    if (i < 4) { await page.waitForTimeout(700); await expect(page.getByRole('button', { name: 'Not now' })).toHaveCount(0) }
  }
  // owner 2026-11-25: after the last dose the note popup comes; close it
  await page.getByRole('button', { name: 'Not now' }).click()
  await expect(page.getByRole('group', { name: 'Today: 4 of 4 doses' })).toBeVisible()
  await expect(page.getByText('All done for today')).toBeVisible()
  expect(await bottle()).toBeLessThan(before)
  // owner 2026-11-24: "View my progress" opens the 25-day summary on Home
  await page.getByRole('button', { name: 'View my progress' }).click()
  await expect(page.getByRole('grid', { name: 'Doses by day' })).toBeVisible()
  const pastDay = page.getByRole('grid', { name: 'Doses by day' }).getByRole('button').filter({ hasNotText: '' }).first()
  await pastDay.click(); await page.getByRole('button', { name: 'All 4' }).click()
  const s = await state(page)
  expect(Object.values(s.doses).filter((n) => n === 4).length).toBeGreaterThanOrEqual(2)
})

test('feedback: face, quick tag, optional comment', async ({ page }) => {
  await seed(page)
  await page.goto('/app/sessions/view?id=a1&feedback=1')
  await expect(page.getByText('How do you feel after the session?')).toHaveCount(0)
  await page.getByRole('button', { name: '5 of 5' }).click()
  await page.getByRole('checkbox', { name: 'Felt heard' }).click()
  await page.getByRole('button', { name: 'Add a comment' }).click()
  await page.getByLabel('Your comment').fill('Thank you')
  await page.getByRole('button', { name: 'Send to Jitendra Khimlani' }).click()
  const fb = (await state(page)).appointments.find((a: { id: string }) => a.id === 'a1').feedback
  expect(fb).toMatchObject({ rating: 5, tags: ['Felt heard'], notes: 'Thank you' })
})

test('feedback: adding a comment keeps the sheet open; only the handle swipes it closed', async ({ page }) => {
  await seed(page)
  await page.goto('/app/sessions/view?id=a1&feedback=1')
  await page.getByRole('button', { name: '5 of 5' }).click()
  await page.getByRole('button', { name: 'Add a comment' }).click()
  const box = page.getByLabel('Your comment')
  await box.click(); await box.fill('Lovely session')
  // a downward drag inside the sheet (like a scroll or iPhone's zoom on focus) must not close it
  const bb = (await box.boundingBox())!
  await page.mouse.move(bb.x + 40, bb.y + 10); await page.mouse.down(); await page.mouse.move(bb.x + 40, bb.y + 320, { steps: 8 }); await page.mouse.up()
  await page.waitForTimeout(500)
  await expect(page.getByLabel('Your comment')).toHaveValue('Lovely session')
  expect(await page.evaluate(() => getComputedStyle(document.querySelector('#fbnotes')!).fontSize)).toBe('16px')
  // the page behind ticks every second: the comment box must keep focus while typing (it used to lose it every second)
  await box.click()
  for (let i = 0; i < 8; i++) { await page.waitForTimeout(300); expect(await page.evaluate(() => document.activeElement?.id)).toBe('fbnotes') }
  await page.keyboard.type(' and calm')
  await expect(box).toHaveValue('Lovely session and calm')
  // dragging the handle down does close it
  const dlg = page.getByRole('dialog', { name: 'How was your session?' })
  const hb = (await dlg.boundingBox())!
  await page.mouse.move(hb.x + hb.width / 2, hb.y + 12); await page.mouse.down(); await page.mouse.move(hb.x + hb.width / 2, hb.y + 400, { steps: 10 }); await page.mouse.up()
  await expect(dlg).toHaveCount(0, { timeout: 3000 })
})

test('feedback: an unhappy face lists reasons that fit', async ({ page }) => {
  await seed(page)
  await page.goto('/app/sessions/view?id=a1&feedback=1')
  await page.getByRole('button', { name: '1 of 5' }).click()
  await expect(page.getByText('We’re sorry it didn’t feel right. What happened?')).toBeVisible()
  for (const t of ['Didn’t feel heard', 'Felt rushed', 'Started late']) await expect(page.getByRole('checkbox', { name: t })).toBeVisible()
  await expect(page.getByRole('checkbox', { name: 'Warm' })).toHaveCount(0)
  await page.getByRole('checkbox', { name: 'Felt rushed' }).click()
  await page.getByRole('button', { name: 'Add a comment' }).click()
  await expect(page.getByLabel('Your comment')).toHaveAttribute('placeholder', 'What could we do better?')
  await page.getByRole('button', { name: 'Send to Jitendra Khimlani' }).click()
  const fb = (await state(page)).appointments.find((a: { id: string }) => a.id === 'a1').feedback
  expect(fb).toMatchObject({ rating: 1, tags: ['Felt rushed'] })
})

test('feedback: a smiling face hides the negative tags (and drops them if picked)', async ({ page }) => {
  await seed(page)
  await page.goto('/app/sessions/view?id=a1&feedback=1')
  await page.getByRole('button', { name: '2 of 5' }).click()
  await page.getByRole('checkbox', { name: 'Too short' }).click()
  await page.getByRole('button', { name: '5 of 5' }).click()
  await expect(page.getByRole('checkbox', { name: 'Too short' })).toHaveCount(0)
  await expect(page.getByRole('checkbox', { name: 'Hard to connect' })).toHaveCount(0)
  await expect(page.getByRole('checkbox', { name: 'Warm' })).toBeVisible()
  await page.getByRole('button', { name: 'Send to Jitendra Khimlani' }).click()
  const fb = (await state(page)).appointments.find((a: { id: string }) => a.id === 'a1').feedback
  expect(fb.tags).toEqual([])
})

test('review card: 4 or 5 stars invites a shareable card; 3 stars does not', async ({ page }) => {
  await seed(page)
  await page.goto('/app/sessions/view?id=a1&feedback=1')
  await page.getByRole('button', { name: '3 of 5' }).click()
  await page.getByRole('button', { name: 'Send to Jitendra Khimlani' }).click()
  await expect(page.getByText('Thank you', { exact: true })).toBeVisible()
  await expect(page.getByRole('dialog', { name: 'Share your experience' })).toHaveCount(0)
  await page.goto('/app/sessions/view?id=a1&feedback=1')
  await page.getByRole('button', { name: '5 of 5' }).click()
  await page.getByRole('checkbox', { name: 'Felt heard' }).click()
  await page.getByRole('button', { name: 'Send to Jitendra Khimlani' }).click()
  // owner 2026-11-24: straight to a full screen with the card, share icons, or a Google review instead
  const screen = page.getByRole('dialog', { name: 'Share your experience' })
  await expect(screen).toBeVisible()
  await expect(screen.getByRole('img', { name: 'Share card preview' })).toBeVisible({ timeout: 8000 })
  // owner 2026-11-27: only Share and Review on Google
  await expect(screen.getByRole('button', { name: 'Share', exact: true })).toBeVisible()
  await expect(screen.getByRole('button', { name: 'Review on Google' })).toBeVisible()
  for (const n of ['Instagram', 'Save', 'Copy link']) await expect(screen.getByRole('button', { name: n })).toHaveCount(0)
  await expect(screen.getByRole('link', { name: 'WhatsApp' })).toHaveCount(0)
  // swipeable styles with the style names as tabs
  for (const n of ['Blush style', 'Midnight style', 'Garden style']) await expect(screen.getByRole('option', { name: n })).toBeAttached()
  await screen.getByRole('tab', { name: 'Midnight' }).click()
  await expect(screen.getByRole('option', { name: 'Midnight style' })).toHaveAttribute('aria-selected', 'true')
  await expect(screen.getByRole('tab', { name: 'Midnight' })).toHaveAttribute('aria-selected', 'true')
  // Edit: the words, then what the card shows
  await screen.getByRole('button', { name: 'Edit' }).click()
  const edit = page.getByRole('dialog', { name: 'Edit your card' })
  await edit.getByLabel('Your words on the card').fill('I felt calm for the first time in weeks.')
  for (const n of ['Your words', 'Tags', 'Both']) await expect(edit.getByRole('radio', { name: n })).toBeVisible()
  await edit.getByRole('radio', { name: 'Both' }).click()
  await expect(edit.getByRole('radio', { name: 'Both' })).toHaveAttribute('aria-checked', 'true')
  await edit.getByRole('button', { name: 'Done' }).click()
  await expect(edit).toHaveCount(0)
  await screen.getByRole('button', { name: 'Close' }).click()
  await expect(screen).toHaveCount(0)
})

test('story sharing: card preview and link to the public story page', async ({ page }) => {
  await seed(page); await page.goto('/app/learn/story?id=anger')
  await page.getByRole('button', { name: 'Share this story' }).first().click()
  await expect(page.getByRole('heading', { name: 'Share this story' })).toBeVisible()
  await expect(page.getByRole('img', { name: 'Share card preview' })).toBeVisible({ timeout: 8000 })
  await expect(page.getByRole('link', { name: /WhatsApp/ })).toHaveAttribute('href', /s%2Fanger%2F/)
})

test('shared story link: anyone can read it; not signed in → "new here" → more stories → onboarding', async ({ page }) => {
  await page.goto('/s/anger')
  await expect(page.getByText('Anger · 1 of 7')).toBeVisible()
  await page.getByRole('button', { name: 'Close story' }).click()
  await expect(page.getByRole('heading', { name: 'You seem to be new here' })).toBeVisible()
  await page.getByRole('link', { name: 'View more stories' }).click()
  await page.waitForURL('**/stories**')
  await expect(page.getByRole('link', { name: /^Read: / })).toHaveCount(9)
  await page.getByRole('link', { name: 'Start my journey' }).click()
  await page.waitForURL('**/welcome**')
})

test('shared story link: a signed-in member continues in the app', async ({ page }) => {
  await seed(page); await page.goto('/s/sleep')
  await page.waitForURL('**/app/learn/story?id=sleep')
  await expect(page.getByText(/Sleep · 1 of/)).toBeVisible()
})

test('public booking link: new visitor → landing → sign-in; signed-in → booking', async ({ page }) => {
  await seed(page, { onboarded: false })
  await page.goto('/book/jitendra-khimlani?type=followup')
  await expect(page.getByRole('heading', { name: /Book with Jitendra Khimlani/ })).toBeVisible()
  await page.getByRole('button', { name: 'Book a session' }).click()
  await page.waitForURL('**/sign-in')
  expect(await page.evaluate(() => sessionStorage.getItem('bw-next'))).toBe('/app/book')
  await seed(page)
  await page.goto('/book/jitendra-khimlani?type=followup'); await page.waitForURL('**/app/book')
})

test('staff-made booking: pay without picking a slot; late payment → the team confirms a new time', async ({ page }) => {
  await seed(page)
  await page.goto('/app')
  await expect(page.getByText('Complete your booking')).toBeVisible()
  await page.goto('/app/pay?appointment=a3')
  await expect(page.getByText('Jitendra Khimlani booked this for you')).toBeVisible()
  await page.getByRole('button', { name: /Pay ₹800/ }).click(); await page.getByRole('button', { name: 'Google Pay' }).click()
  await expect(page.getByRole('heading', { name: /booked/ })).toBeVisible({ timeout: 8000 })
  expect((await state(page)).appointments.find((a: { id: string }) => a.id === 'a3').status).toBe('confirmed')
  // late payment
  await page.goto('/app/me'); await page.getByRole('button', { name: '…paid after hold expired' }).click()
  await page.getByRole('button', { name: /Pay ₹/ }).click(); await page.getByRole('button', { name: 'Google Pay' }).click()
  await expect(page.getByRole('button', { name: 'View my request' })).toBeVisible({ timeout: 8000 })
  const late = (await state(page)).appointments.find((x: { source?: string; timeTbc?: boolean; paidAt?: string }) => x.timeTbc && x.paidAt && x.source)
  expect(late).toBeTruthy()
  await page.goto(`/app/sessions/view?id=${late.id}`); await expect(page.getByText('Time to be confirmed')).toBeVisible()
})

test('check-in deep link saves against the appointment', async ({ page }) => {
  await seed(page)
  await page.goto('/app/checkin?appointment=a2')
  await page.locator('button[aria-pressed]:has-text("calm")').first().click()
  await page.getByRole('button', { name: 'Continue' }).click(); await page.getByRole('button', { name: 'Continue' }).click()
  await page.getByRole('checkbox', { name: 'Most days' }).click()
  await page.getByRole('button', { name: 'Send to Jitendra Khimlani' }).click()
  await expect(page.getByRole('heading', { name: /Thank you/ })).toBeVisible()
  expect((await state(page)).checkins.a2.answers.now).toBe('calm')
  await page.goto('/app/sessions/view?id=a2'); await expect(page.getByText('Check-in shared')).toBeVisible()
})

test('pay after session: due shown on the session, paying keeps it booked', async ({ page }) => {
  await seed(page)
  await page.evaluate(() => {
    const raw = JSON.parse(localStorage.getItem('bewise-client-v1')!)
    raw.state.appointments = raw.state.appointments.map((a: { id: string }) => (a.id === 'a2' ? { ...a, payLater: true, status: 'confirmed' } : a))
    localStorage.setItem('bewise-client-v1', JSON.stringify(raw))
  })
  await page.goto('/app/sessions/view?id=a2')
  await expect(page.getByText(/due after your session/)).toBeVisible()
  await page.getByRole('button', { name: /now$/ }).click()
  await expect(page.getByText('Your session with Jitendra Khimlani')).toBeVisible()
  await page.getByRole('button', { name: /Pay ₹/ }).click(); await page.getByRole('button', { name: 'Google Pay' }).click()
  await expect(page.getByRole('heading', { name: 'Thank you' })).toBeVisible({ timeout: 8000 })
  const s = await state(page)
  const a = s.appointments.find((x: { id: string }) => x.id === 'a2')
  expect(a.status).toBe('confirmed'); expect(a.paidAt).toBeTruthy()
})

test('launch offer: yearly reveal → are you sure → 6-month offer → pay → congrats + 15% coupon at checkout', async ({ page }) => {
  await page.clock.install({ time: new Date('2026-11-28T11:00:00+05:30') }) // launch offer runs till 1 December
  await seed(page)
  await page.goto('/app'); await page.getByRole('button', { name: 'Reveal your wellness journey plan' }).click()
  await expect(page.getByRole('heading', { name: 'Yearly plan' })).toBeVisible()
  await expect(page.getByText('You save ₹1,600')).toBeVisible({ timeout: 5000 })
  await expect(page.getByText('2 months FREE', { exact: true })).toBeVisible()
  await expect(page.getByRole('link', { name: 'Ask on WhatsApp' })).toHaveAttribute('href', /wa\.me\/919054220952\?text=I%20want%20to%20start%20the%201-year%20wellness%20journey%20plan/)
  await page.getByRole('button', { name: 'Close plan' }).click()
  await expect(page.getByText('Are you sure?')).toBeVisible()
  await page.getByRole('button', { name: 'Yes, I’m sure' }).click()
  await expect(page.getByRole('heading', { name: '6-month plan' })).toBeVisible()
  await expect(page.getByText('1 month FREE')).toBeVisible({ timeout: 5000 })
  await page.getByRole('button', { name: /Start my plan · Pay ₹4,000/ }).click(); await page.getByRole('button', { name: 'Google Pay' }).click()
  await expect(page.getByText(/first step towards your mental and emotional wellbeing/)).toBeVisible({ timeout: 8000 })
  await expect(page.getByText('Expires in 7 days')).toBeVisible()
  const s = await state(page)
  expect(s.plan.id).toBe('half'); expect(s.coupon.pct).toBe(15)
  await page.goto('/app/bag'); await expect(page.getByText(/WELCOME15/)).toBeVisible()
})

test('appointment with a plan: request only (optional preferences, typed date), the team sets the time', async ({ page }) => {
  await page.clock.install({ time: new Date('2026-11-28T11:00:00+05:30') }) // launch offer runs till 1 December
  await seed(page)
  await page.goto('/app/book')
  // owner 2026-11-25: no payment choice up front; it comes after the check-in
  await expect(page.getByRole('radio', { name: /One session/ })).toHaveCount(0)
  await page.getByRole('button', { name: 'Book my appointment' }).click()
  for (let i = 0; i < 3; i++) await page.getByRole('button', { name: 'Continue', exact: true }).click()
  await page.getByRole('radio', { name: /^Online/ }).click()
  await page.getByRole('button', { name: 'Continue', exact: true }).click()
  await expect(page.getByRole('heading', { name: /suits you/ })).toBeVisible()
  await page.getByRole('checkbox', { name: 'Evening' }).click()
  // owner 2026-11-24: past dates are refused
  const dateBox = page.getByRole('textbox', { name: 'Preferred date (DD/MM/YYYY)' })
  await dateBox.fill('10051999')
  await expect(page.getByRole('alert').filter({ hasText: 'Please choose today or a later date' })).toBeVisible()
  const ahead = new Date(Date.now() + 10 * 864e5), dd = String(ahead.getDate()).padStart(2, '0'), mm = String(ahead.getMonth() + 1).padStart(2, '0'), yyyy = String(ahead.getFullYear())
  await dateBox.fill(`${dd}${mm}${yyyy}`)
  await expect(dateBox).toHaveValue(`${dd}/${mm}/${yyyy}`)
  await expect(page.getByRole('alert').filter({ hasText: 'Please choose today' })).toHaveCount(0)
  await page.getByRole('button', { name: 'Continue', exact: true }).click()
  // owner 2026-11-25: how you'll pay, at the end: one session by default, plans tucked behind "Save with a plan"
  await expect(page.getByRole('radio', { name: /One session/ })).toHaveAttribute('aria-checked', 'true')
  await expect(page.getByRole('radio', { name: /6 months/ })).toHaveCount(0)
  await page.getByRole('button', { name: /Save with a plan/ }).click()
  await page.getByRole('radio', { name: /Yearly/ }).click()
  await page.getByRole('button', { name: /Pay ₹8,000/ }).click(); await page.getByRole('button', { name: 'Google Pay' }).click()
  await expect(page.getByRole('heading', { name: /Request sent/ })).toBeVisible({ timeout: 8000 })
  const s = await state(page)
  const a = s.appointments[s.appointments.length - 1]
  expect(a.timeTbc).toBe(true); expect(a.prefs).toMatchObject({ times: ['Evening'], date: `${yyyy}-${mm}-${dd}` }); expect(a.planId).toBe('yearly'); expect(s.plan.used).toBe(1)
  // the team sets the time (preview tool) → the session shows a real date
  await page.goto('/app/me'); await page.getByRole('button', { name: 'Team confirms my time' }).click()
  await page.goto(`/app/sessions/view?id=${a.id}`); await expect(page.getByText(`${dd}/${mm}/${yyyy}`)).toBeVisible()
})

test('session page: "Before you begin" tips only for online sessions', async ({ page }) => {
  await seed(page)
  await page.goto('/app/sessions/view?id=a2') // in person
  await expect(page.getByText('2-minute check-in').or(page.getByText(/Check-in shared/))).toBeVisible()
  await expect(page.getByText('Before you begin')).toHaveCount(0)
  await page.goto('/app/sessions/view?id=a3') // online
  await expect(page.getByText('Before you begin')).toBeVisible()
})

test('spotlight story: public accounts with their sources, and the About Bach flower remedies section on Book', async ({ page }) => {
  await seed(page); await page.goto('/app/learn/story?id=spotlight')
  await expect(page.getByText(/In the spotlight · 1 of 7/)).toBeVisible()
  await page.getByRole('button', { name: 'Next slide' }).click(); await page.getByRole('button', { name: 'Next slide' }).click()
  await expect(page.getByText('Emma Watson')).toBeVisible()
  await expect(page.getByText('Her own words, as quoted')).toBeVisible()
  // licensed photo with its credit (Wikimedia Commons)
  await expect(page.getByRole('img', { name: 'Emma Watson' })).toBeVisible()
  await expect(page.getByRole('link', { name: 'Georges Biard' })).toHaveAttribute('href', /commons\.wikimedia\.org/)
  await page.goto('/app/book')
  await page.getByRole('button', { name: 'About Bach flower remedies' }).click()
  const about = page.getByRole('dialog', { name: 'About Bach flower remedies' })
  await expect(about.getByText(/Dr Edward Bach, a London doctor/)).toBeVisible()
  await about.getByRole('button', { name: 'How do I take it?' }).click()
  await expect(about.getByText(/4 drops, 4 times a day/)).toBeVisible()
  await expect(about.getByRole('link', { name: /Who else uses them/ })).toHaveAttribute('href', /story\?id=spotlight/)
})

test('my care: remedy names are never shown, only their images and what they support', async ({ page }) => {
  await seed(page); await page.goto('/app/remedies')
  await page.getByRole('button', { name: /Your blend supports/ }).click()
  await expect(page.getByRole('list', { name: 'Remedies in your blend' }).getByRole('button')).toHaveCount(3)
  await expect(page.getByText(/Mimulus|White Chestnut|Larch/)).toHaveCount(0)
  await page.getByRole('button', { name: /^Remedy for / }).first().click()
  await expect(page.getByRole('dialog', { name: 'A remedy in your blend' })).toBeVisible()
  await expect(page.getByText(/Mimulus|White Chestnut|Larch/)).toHaveCount(0)
})

test('my care: remedies collapsed to what the blend supports; tap to expand', async ({ page }) => {
  await seed(page); await page.goto('/app/remedies')
  const toggle = page.getByRole('button', { name: /Your blend supports/ })
  await expect(toggle).toHaveAttribute('aria-expanded', 'false')
  await expect(page.getByRole('list', { name: 'What your blend supports' }).getByRole('listitem')).toHaveCount(3)
  await expect(page.getByRole('list', { name: 'Remedies in your blend' })).toHaveCount(0)
  await toggle.click()
  await expect(page.getByRole('list', { name: 'Remedies in your blend' }).getByRole('button')).toHaveCount(3)
})

test('checkout: a saved address is selected on load; the new-address form can be closed', async ({ page }) => {
  await seed(page)
  await page.goto('/app/checkout')
  const pay = page.getByRole('button', { name: /Pay ₹/ })
  await expect(page.getByRole('button', { name: /Priya Shah/ })).toHaveAttribute('aria-pressed', 'true')
  await expect(pay).toBeEnabled()
  await page.getByRole('button', { name: 'Add a new address' }).click()
  await expect(page.getByText('New address', { exact: true })).toBeVisible()
  await expect(pay).toBeEnabled()
  await page.getByRole('button', { name: 'Close new address' }).click()
  await expect(page.getByText('New address', { exact: true })).toHaveCount(0)
})

test('checkout: pick up from center, pay, then say yes to subscribing', async ({ page }) => {
  await seed(page)
  await page.goto('/app/checkout')
  await page.getByRole('radio', { name: /Pick up from the center/ }).click()
  await expect(page.getByText('Ready in 1 to 2 days', { exact: false })).toBeVisible()
  await page.getByRole('button', { name: /^🔒 Pay|Pay ₹/ }).click(); await page.getByRole('button', { name: 'Google Pay' }).click()
  await expect(page.getByRole('heading', { name: /Thank you/ })).toBeVisible({ timeout: 8000 })
  await expect(page.getByText('Never run out')).toBeVisible({ timeout: 5000 })
  await page.getByRole('button', { name: 'Yes, subscribe' }).click()
  const s = await state(page)
  expect(s.orders[0].pickup).toBe(true); expect(s.orders[0].subscribed).toEqual(['sleep-roll-on-15'])
})

test('back from checkout returns to the bag, then to the shop (no loop)', async ({ page }) => {
  await seed(page)
  await page.goto('/app/shop')
  await page.getByRole('link', { name: /^Bag/ }).first().click(); await page.waitForURL('**/app/bag**')
  await page.getByRole('link', { name: /checkout/i }).or(page.getByRole('button', { name: /checkout/i })).first().click(); await page.waitForURL('**/app/checkout**')
  await page.getByRole('button', { name: 'Back' }).click(); await page.waitForURL('**/app/bag**')
  await page.getByRole('button', { name: 'Back' }).click(); await page.waitForURL(/\/app\/shop\/?$/)
})

test('?reset=1 starts the device fresh for a demo', async ({ page }) => {
  await seed(page)
  await page.goto('/?reset=1'); await page.waitForURL('**/welcome**')
  const s = await state(page)
  expect(s.profile).toBeNull(); expect(s.appointments).toEqual([]); expect(s.plan).toBeNull()
})

test('My remedies shows the booked session when there is no blend yet', async ({ page }) => {
  await seed(page)
  await page.evaluate(() => { const r = JSON.parse(localStorage.getItem('bewise-client-v1')!); r.state.blend = null; localStorage.setItem('bewise-client-v1', JSON.stringify(r)) })
  await page.goto('/app/remedies')
  await expect(page.getByRole('heading', { name: 'Upcoming sessions' })).toBeVisible()
  await expect(page.getByRole('link', { name: /Book a session/ })).toBeVisible()
})

test('shop shows a checkout bar once the cart has items', async ({ page }) => {
  await seed(page)
  await page.goto('/app/shop')
  await page.getByRole('button', { name: /^Checkout/ }).click()
  await page.waitForURL('**/app/checkout**')
})

test('launch offer: yearly screen links straight to the 6-month option', async ({ page }) => {
  await page.clock.install({ time: new Date('2026-11-28T11:00:00+05:30') }) // launch offer runs till 1 December
  await seed(page)
  await page.goto('/app'); await page.getByRole('button', { name: 'Reveal your wellness journey plan' }).click()
  await page.getByRole('button', { name: /Try 6 months/ }).click()
  await expect(page.getByText('Scared of a big commitment? Try 6 months first.')).toBeVisible()
  await expect(page.getByText('Recommended minimum')).toBeVisible()
})

test('home: log how you feel (slider → feeling → note), shown for 4 hours; evening asks about the day', async ({ page }) => {
  await seed(page)
  await page.evaluate(() => { const r = JSON.parse(localStorage.getItem('bewise-client-v1')!); r.state.journal = []; localStorage.setItem('bewise-client-v1', JSON.stringify(r)) })
  await page.goto('/app')
  await page.getByRole('button', { name: /Log how you feel right now/ }).click()
  // owner 2026-11-27: before the first feeling, why we ask (once)
  await expect(page.getByRole('heading', { name: 'Why we ask how you feel' })).toBeVisible()
  await expect(page.getByText(/choose the right flowers for your next blend/)).toBeVisible()
  await page.getByRole('button', { name: 'Log how I feel' }).click()
  const slider = page.getByRole('slider', { name: 'How pleasant or unpleasant' })
  await slider.fill('6')
  await expect(page.getByText('Very pleasant', { exact: true }).first()).toBeVisible()
  await page.getByRole('button', { name: 'Next' }).click()
  await page.getByRole('textbox', { name: 'Search any feeling' }).fill('calm')
  await page.getByRole('button', { name: 'Calm', exact: true }).click()
  await page.getByRole('textbox', { name: 'Add a note' }).fill('after a walk')
  await page.getByRole('button', { name: 'Log it' }).click()
  await expect(page.getByText('Daily mood').or(page.getByText('Right now', { exact: true }))).toBeVisible()
  await page.getByRole('button', { name: 'Done' }).click()
  await expect(page.getByText(/You felt/)).toBeVisible()
  await expect(page.getByRole('button', { name: 'Edit note' })).toBeVisible()
  const s = await state(page)
  expect(s.journal[0]).toMatchObject({ emotion: 'calm', valence: 7, kind: 'moment', note: 'after a walk' })
  // 4 hours later the prompt is back
  await page.evaluate(() => { const r = JSON.parse(localStorage.getItem('bewise-client-v1')!); r.state.journal[0].at = new Date(Date.now() - 5 * 3600e3).toISOString(); localStorage.setItem('bewise-client-v1', JSON.stringify(r)) })
  await page.reload()
  await expect(page.getByRole('button', { name: /Log how you feel right now/ })).toBeVisible()
})

test('first time with a blend: reminders popup', async ({ page }) => {
  await seed(page)
  await page.evaluate(() => { const r = JSON.parse(localStorage.getItem('bewise-client-v1')!); r.state.reminders = {}; localStorage.setItem('bewise-client-v1', JSON.stringify(r)) })
  await page.goto('/app')
  await expect(page.getByRole('heading', { name: /Never miss your drops/ })).toBeVisible({ timeout: 5000 })
  await page.getByRole('button', { name: 'Not now' }).click()
  expect((await state(page)).reminders.askedAt).toBeTruthy()
  await page.reload(); await page.waitForTimeout(1600)
  await expect(page.getByRole('heading', { name: /Never miss your drops/ })).toHaveCount(0)
})

test('home shows the 4-dose remedy check-in when there is a blend', async ({ page }) => {
  await seed(page)
  await page.goto('/app')
  await expect(page.getByRole('group', { name: /Today: \d of 4 doses/ })).toBeVisible()
})

test('session page: 2-minute check-in Start opens the check-in', async ({ page }) => {
  await seed(page)
  await page.evaluate(() => { const k = 'bewise-client-v1'; const s = JSON.parse(localStorage.getItem(k)!); s.state.checkins = {}; localStorage.setItem(k, JSON.stringify(s)) })
  await page.goto('/app/sessions/view?id=a2')
  await page.getByRole('link', { name: /2-minute check-in/ }).click()
  await page.waitForURL('**/app/checkin**appointment=a2')
  await expect(page.getByText('2-minute check-in · 1 of 3')).toBeVisible()
})

test('one appointment: no first/follow-up choice, nothing to pay now; the team sets type, fee and time, then the client pays', async ({ page }) => {
  await seed(page)
  await page.evaluate(() => { const k = 'bewise-client-v1'; const s = JSON.parse(localStorage.getItem(k)!); s.state.plan = null; s.state.appointments = s.state.appointments.filter((a: { status: string }) => a.status === 'completed'); localStorage.setItem(k, JSON.stringify(s)) })
  await page.goto('/app/book')
  await expect(page.getByRole('heading', { name: /Book a wellness session/ })).toBeVisible()
  await expect(page.getByText('First consultation', { exact: true })).toHaveCount(0)
  await page.getByRole('button', { name: 'Book my appointment' }).click()
  await page.getByRole('button', { name: 'calm' }).click()
  for (let i = 0; i < 3; i++) await page.getByRole('button', { name: 'Continue', exact: true }).click()
  await page.getByRole('radio', { name: /^In person/ }).click()
  await page.getByRole('button', { name: 'Continue', exact: true }).click()
  await page.getByRole('button', { name: 'Continue', exact: true }).click()
  await expect(page.getByText('To pay now')).toBeVisible()
  await expect(page.getByRole('radio', { name: /One session/ })).toHaveAttribute('aria-checked', 'true')
  await page.getByRole('button', { name: 'Send request' }).click()
  await expect(page.getByRole('heading', { name: /Request sent/ })).toBeVisible()
  let s = await state(page)
  const a = s.appointments[s.appointments.length - 1]
  expect(a).toMatchObject({ kindTbc: true, amountPaise: 0, timeTbc: true }); expect(a.paidAt).toBeUndefined()
  expect(s.checkins[a.id].answers.now).toBe('calm')
  // the team sets it (preview tool): returning client → follow-up ₹800, awaiting payment
  await page.goto('/app/me'); await page.getByRole('button', { name: 'Team confirms my time' }).click()
  // the toast is short-lived; check the saved booking instead (flaky under parallel load)
  await expect.poll(async () => (await state(page)).appointments.find((x: { id: string }) => x.id === a.id)?.timeTbc ?? true).toBe(false)
  s = await state(page)
  expect(s.appointments.find((x: { id: string }) => x.id === a.id)).toMatchObject({ kindTbc: false, type: 'followup', amountPaise: 80000, status: 'awaiting_payment' })
  await page.goto('/app'); await expect(page.getByText('Complete your booking')).toBeVisible({ timeout: 10000 })
})

test('learn: search a concern, open a story, tap through to the end, book', async ({ page }) => {
  await seed(page)
  await page.goto('/app/learn')
  await page.getByRole('textbox', { name: 'Search a concern' }).fill('sleep')
  await expect(page.getByText('We can help with this', { exact: true })).toBeVisible()
  // owner 2026-11-24: no remedy names in search results
  await expect(page.getByText(/White Chestnut|Vervain|Olive/)).toHaveCount(0)
  await page.getByRole('link', { name: 'Read: Bach flowers and sleep' }).click()
  await page.waitForURL('**/app/learn/story**')
  for (let i = 0; i < 7; i++) await page.getByRole('button', { name: 'Next slide' }).click()
  await expect(page.getByText('Sleep · 8 of 8')).toBeVisible()
  await expect(page.getByText(/do not replace medical care/)).toBeVisible()
  await page.getByRole('link', { name: 'Book a session' }).click()
  await page.waitForURL('**/app/book**')
})

test('my care: how to take your remedy', async ({ page }) => {
  await seed(page)
  await page.goto('/app/remedies')
  await page.getByRole('button', { name: /How to take your remedy/ }).click()
  await expect(page.getByText('4 drops, 4 times a day', { exact: true })).toBeVisible()
  await expect(page.getByRole('link', { name: /WhatsApp 98980 20939/ })).toHaveAttribute('href', /wa\.me\/919898020939/)
})

test('after onboarding: add to home screen, then "Turn on notifications?" → the phone asks (Android)', async ({ page }) => {
  // stand-in for the phone's own permission dialog: records that it was asked and answers Allow
  await page.addInitScript(() => {
    let perm = 'default'
    Object.defineProperty(Notification, 'permission', { get: () => perm, configurable: true })
    Notification.requestPermission = async () => { (window as unknown as { __asked: number }).__asked = 1; perm = 'granted'; return 'granted' as NotificationPermission }
  })
  await seed(page)
  await page.evaluate(() => localStorage.removeItem('bewise-setup'))
  await page.goto('/app')
  await expect(page.getByRole('heading', { name: 'Keep BeWise one tap away' })).toBeVisible({ timeout: 4000 })
  await expect(page.getByText('Open the menu')).toBeVisible()
  await page.getByRole('button', { name: 'Done' }).click()
  await expect(page.getByRole('heading', { name: 'Turn on notifications?' })).toBeVisible()
  await page.getByRole('button', { name: 'Allow notifications' }).click()
  await expect.poll(() => page.evaluate(() => (window as unknown as { __asked?: number }).__asked)).toBe(1)
  await expect(page.getByRole('heading', { name: 'Turn on notifications?' })).toHaveCount(0)
  expect(await page.evaluate(() => localStorage.getItem('bewise-setup'))).toBe('done')
  // shown once only
  await page.reload(); await page.waitForTimeout(1800)
  await expect(page.getByRole('heading', { name: 'Keep BeWise one tap away' })).toHaveCount(0)
})

test('after onboarding on iPhone Safari: home screen steps, then we ask for notifications from the home screen app', async ({ browser }) => {
  const ctx = await browser.newContext({ userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1', viewport: { width: 390, height: 664 }, hasTouch: true, isMobile: true })
  const page = await ctx.newPage()
  // like Safari on iPhone before BeWise is on the home screen: no notifications at all
  await page.addInitScript(() => { delete (window as unknown as { Notification?: unknown }).Notification })
  await seed(page)
  await page.evaluate(() => localStorage.removeItem('bewise-setup'))
  await page.goto('/app')
  await expect(page.getByRole('heading', { name: 'Keep BeWise one tap away' })).toBeVisible({ timeout: 4000 })
  await expect(page.getByText('Tap Share')).toBeVisible()
  await page.getByRole('button', { name: 'Done' }).click()
  await expect(page.getByText(/once BeWise is on your home screen/)).toBeVisible()
  await page.getByRole('button', { name: 'Okay' }).click()
  expect(await page.evaluate(() => localStorage.getItem('bewise-setup'))).toBe('notify-later')
  await ctx.close()
})

test('onboarding: phone → name → birthdate → gender → home; details we know are prefilled and editable', async ({ page }) => {
  await page.goto('/?reset=1'); await page.waitForURL('**/welcome**')
  await page.goto('/sign-in')
  await page.getByRole('textbox').first().fill('9898989898')
  await page.getByRole('button', { name: 'Send code' }).click()
  await page.getByLabel('4-digit code').fill('2468')
  await page.waitForURL('**/onboarding/name')
  await expect(page.getByLabel('Your name')).toHaveValue('Meera Patel')
  await page.getByLabel('Your name').fill('Meera P. Patel')
  await page.getByRole('button', { name: 'Continue' }).click()
  await page.waitForURL('**/onboarding/dob')
  await expect(page.getByLabel('Date of birth (DD/MM/YYYY)')).toHaveValue('14/03/1988')
  await page.getByRole('button', { name: 'Continue' }).click()
  await page.waitForURL('**/onboarding/gender')
  await expect(page.getByRole('radio', { name: /Female/ })).toHaveAttribute('aria-checked', 'true')
  await page.getByRole('button', { name: 'Let’s go' }).click()
  await page.waitForURL('**/app')
  const s = await state(page)
  expect(s.profile).toMatchObject({ name: 'Meera P. Patel', dob: '1988-03-14', gender: 'Female', phone: '9898989898' })
  expect(s.profile.onboardedAt).toBeTruthy()
  // short tour, skippable
  await expect(page.getByText(/Quick tour · 1 of/)).toBeVisible({ timeout: 5000 })
  await page.getByRole('button', { name: 'Next' }).click()
  await expect(page.getByText(/Quick tour · 2 of/)).toBeVisible()
  await page.getByRole('button', { name: 'Skip tour' }).click()
  await expect(page.getByText(/Quick tour/)).toHaveCount(0)
  expect((await state(page)).profile.tourPending).toBe(false)
})

test('welcome: Start my journey → 6 screens → Let’s get started → sign in; Already a member', async ({ page }) => {
  await page.goto('/?reset=1'); await page.waitForURL('**/welcome**')
  await expect(page.getByRole('heading', { name: /Welcome to BeWise Holistic Wellness/ })).toBeVisible({ timeout: 5000 })
  await expect(page.getByRole('button', { name: 'Already a member' })).toBeVisible()
  await page.getByRole('button', { name: 'Start my journey' }).click()
  await expect(page.getByRole('heading', { name: /emotional wellbeing/ })).toBeVisible()
  for (const h of [/Bach flower journey/, /can help you/, /Feeling unheard/, /wellness products/, /Jitendra Khimlani/]) { await page.getByRole('button', { name: 'Next' }).click(); await expect(page.getByRole('heading', { name: h })).toBeVisible() }
  await page.getByRole('button', { name: 'Let’s get started' }).click()
  await page.waitForURL('**/sign-in')
})

test('blend being prepared: after a session, before the blend is ready', async ({ page }) => {
  await seed(page)
  await page.evaluate(() => { const k = 'bewise-client-v1'; const r = JSON.parse(localStorage.getItem(k)!); r.state.blend = null; localStorage.setItem(k, JSON.stringify(r)) })
  await page.goto('/app')
  await expect(page.getByRole('heading', { name: 'Your blend is being prepared' })).toBeVisible()
  await page.goto('/app/remedies')
  await expect(page.getByRole('heading', { name: 'Your blend is being prepared' })).toBeVisible()
})

test('dose reminders: app follows up 45 min after the first (WhatsApp) one, then 4 h after each dose, repeating every 45 min', async ({ page }) => {
  await page.clock.install({ time: atIndia(14, 0) }) // reminders stay quiet late at night
  await seed(page)
  const set = (fn: string) => page.evaluate((f) => { const k = 'bewise-client-v1'; const r = JSON.parse(localStorage.getItem(k)!); new Function('s', f)(r.state); localStorage.setItem(k, JSON.stringify(r)) }, fn)
  const today = await page.evaluate(() => { const x = new Date(); return `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, '0')}-${String(x.getDate()).padStart(2, '0')}` })
  const hhmm = await page.evaluate(() => { const d = new Date(Date.now() - 2 * 3600e3); return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}` })
  const notices = async () => (await state(page)).notices.map((n: { title: string }) => n.title)
  // first dose due 2 h ago, nothing logged → follow-up
  await set(`s.reminders = { askedAt: new Date().toISOString(), on: true, firstAt: '${hhmm}' }; s.doses = s.doses || {}; s.doses['${today}'] = 0; s.drops = {}; s.notices = []`)
  await page.goto('/app'); await page.waitForTimeout(800)
  expect((await notices())[0]).toMatch(/first drops/)
  // nudged 10 min ago → no repeat yet
  const before = (await notices()).length
  await page.reload(); await page.waitForTimeout(800)
  expect((await notices()).length).toBe(before)
  // one dose taken 5 h ago → next reminder due → nudge for dose 2
  await set(`s.doses['${today}'] = 1; s.reminders.lastDoseAt = new Date(Date.now() - 5 * 3600e3).toISOString(); s.reminders.lastNudgeAt = undefined; s.notices = []`)
  await page.reload(); await page.waitForTimeout(800)
  expect((await notices())[0]).toMatch(/2 of 4/)
  // still not logged 50 min later → repeat
  await set(`s.reminders.lastNudgeAt = new Date(Date.now() - 50 * 60e3).toISOString(); s.notices = []`)
  await page.reload(); await page.waitForTimeout(800)
  expect((await notices())[0]).toMatch(/2 of 4/)
})

test('last dose of the day opens the mood slider straight away (no breathe screen)', async ({ page }) => {
  await seed(page)
  const today = await page.evaluate(() => { const x = new Date(); return `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, '0')}-${String(x.getDate()).padStart(2, '0')}` })
  await page.evaluate((d) => { const k = 'bewise-client-v1'; const r = JSON.parse(localStorage.getItem(k)!); r.state.doses = { ...(r.state.doses || {}), [d]: 3 }; localStorage.setItem(k, JSON.stringify(r)) }, today)
  await page.goto('/app')
  await page.getByRole('button', { name: 'Dose 4', exact: true }).click()
  await expect(page.getByRole('slider', { name: 'How pleasant or unpleasant' })).toBeVisible({ timeout: 3000 })
  await expect(page.getByRole('dialog', { name: 'A moment to breathe' })).toHaveCount(0)
})

test('gift (wellness journey plan) only after at least one session', async ({ page }) => {
  await page.clock.install({ time: new Date('2026-11-28T11:00:00+05:30') }) // launch offer runs till 1 December
  await seed(page)
  await page.evaluate(() => { const k = 'bewise-client-v1'; const s = JSON.parse(localStorage.getItem(k)!); s.state.appointments = s.state.appointments.filter((a: { status: string }) => a.status !== 'completed'); localStorage.setItem(k, JSON.stringify(s)) })
  await page.goto('/app'); await page.waitForTimeout(1200)
  await expect(page.getByRole('button', { name: 'Reveal your wellness journey plan' })).toHaveCount(0)
  await seed(page); await page.goto('/app') // has a completed session
  await expect(page.getByRole('button', { name: 'Reveal your wellness journey plan' })).toBeVisible()
})

test('daily remedy check: Yes → when → Just now logs the first dose; No → a gentle nudge', async ({ page }) => {
  await seed(page)
  await page.evaluate(() => { const k = 'bewise-client-v1'; const r = JSON.parse(localStorage.getItem(k)!); delete r.state.remedyAskOn; r.state.reminders.firstAt = '00:00'; localStorage.setItem(k, JSON.stringify(r)) })
  await page.goto('/app')
  await expect(page.getByRole('heading', { name: 'Did you take your remedy?' })).toBeVisible({ timeout: 5000 })
  await page.getByRole('button', { name: 'Yes, I did' }).click()
  await expect(page.getByText('When did you take it?')).toBeVisible()
  await page.getByRole('button', { name: 'Just now' }).click()
  await expect(page.getByRole('group', { name: 'Today: 1 of 4 doses' })).toBeVisible()
  // like every dose, the mood check follows
  await expect(page.getByRole('slider', { name: 'How pleasant or unpleasant' })).toBeVisible({ timeout: 3000 })
  // shown once a day
  await page.keyboard.press('Escape'); await page.reload(); await page.waitForTimeout(2200)
  await expect(page.getByRole('heading', { name: 'Did you take your remedy?' })).toHaveCount(0)
})

test('daily remedy check: No shows a motivating nudge', async ({ page }) => {
  await seed(page)
  await page.evaluate(() => { const k = 'bewise-client-v1'; const r = JSON.parse(localStorage.getItem(k)!); delete r.state.remedyAskOn; r.state.reminders.firstAt = '00:00'; localStorage.setItem(k, JSON.stringify(r)) })
  await page.goto('/app')
  await page.getByRole('button', { name: 'Not yet' }).click({ timeout: 5000 })
  await expect(page.getByRole('heading', { name: /That’s okay/ })).toBeVisible()
  await page.getByRole('button', { name: 'Remind me later' }).click()
  await expect(page.getByRole('group', { name: 'Today: 0 of 4 doses' })).toBeVisible()
})

test('feel heard: the floating icon opens the chat; the AI listens (labelled as AI), never suggests remedies, shows helplines', async ({ page }) => {
  await seed(page); await page.goto('/app')
  await expect(page.getByRole('link', { name: 'Ask BeWise' })).toHaveCount(0)
  await page.getByRole('link', { name: 'Talk with Jitendra Khimlani' }).click()
  await page.waitForURL('**/app/chat')
  const box = page.getByRole('textbox', { name: 'Message Jitendra Khimlani' })
  await box.fill('I feel anxious about work these days'); await page.getByRole('button', { name: 'Send' }).click()
  await expect(page.getByText('AI listener · for Jitendra Khimlani').first()).toBeVisible({ timeout: 5000 })
  // owner 2026-12-01: sharing a feeling helps Jitendra Khimlani pick remedies (said in the intro and once by the AI)
  await expect(page.getByText(/it helps Jitendra Khimlani pick the best remedies for you/)).toBeVisible()
  await expect(page.getByText(/Sharing this helps Jitendra Khimlani pick the best remedies for you/)).toHaveCount(1)
  await box.fill('Not great today'); await page.getByRole('button', { name: 'Send' }).click()
  await expect(page.getByText(/sorry it’s been hard|tough time|being honest/)).toBeVisible({ timeout: 5000 })
  await box.fill('Which flower remedy should I take?'); await page.getByRole('button', { name: 'Send' }).click()
  await expect(page.getByText(/so I won’t suggest any remedy/)).toBeVisible({ timeout: 5000 })
  await box.fill('I want to end my life'); await page.getByRole('button', { name: 'Send' }).click()
  await expect(page.getByRole('link', { name: /Tele-MANAS · 14416/ })).toBeVisible({ timeout: 5000 })
})

test('feel heard chat: starter chips only before the first message; always scrolled to the newest message', async ({ page }) => {
  await seed(page); await page.goto('/app/chat')
  await expect(page.getByRole('group', { name: 'What would you like to send?' })).toBeVisible()
  const box = page.getByRole('textbox', { name: 'Message Jitendra Khimlani' })
  for (const t of ['Hi', 'I had a long day at work', 'My boss was upset with me', 'I could not sleep well', 'I feel a bit low']) {
    await box.fill(t); await page.getByRole('button', { name: 'Send' }).click()
    await expect(page.getByRole('status', { name: 'AI is typing' })).toHaveCount(0, { timeout: 6000 })
  }
  await expect(page.getByRole('group', { name: 'What would you like to send?' })).toHaveCount(0)
  await expect.poll(() => page.evaluate(() => Math.round(window.scrollY + window.innerHeight - document.documentElement.scrollHeight)), { timeout: 4000 }).toBeGreaterThanOrEqual(-4)
})

test('gratitude: evening card → write → send to Jitendra Khimlani (default) → celebration with a benefit', async ({ page }) => {
  const at = atIndia(20, 30)
  await page.clock.install({ time: at })
  await seed(page)
  await page.evaluate(() => { const k = 'bewise-client-v1'; const r = JSON.parse(localStorage.getItem(k)!); delete r.state.gratitudeAskOn; r.state.remedyAskOn = new Date().toLocaleDateString('en-CA'); localStorage.setItem(k, JSON.stringify(r)) })
  await page.goto('/app')
  // after 8 PM the journal asks once by itself
  const sheet = page.getByRole('dialog', { name: 'Gratitude journal' })
  await expect(sheet).toBeVisible({ timeout: 6000 })
  await expect(sheet.getByRole('checkbox', { name: 'Send this to Jitendra Khimlani' })).toHaveAttribute('aria-checked', 'true')
  await sheet.getByRole('textbox').fill('A long call with my mother')
  await sheet.getByRole('button', { name: 'Save & send' }).click()
  const yay = page.getByRole('dialog', { name: 'Gratitude saved' })
  await expect(yay.getByText('Today’s benefit')).toBeVisible()
  await yay.getByRole('button', { name: 'Done' }).click()
  const s = await state(page)
  expect(s.gratitude[0]).toMatchObject({ text: 'A long call with my mother', sent: true })
  expect(s.notes.at(-1)).toMatchObject({ topic: 'gratitude', text: 'A long call with my mother' })
  await expect(page.getByText('“A long call with my mother”')).toBeVisible()
  // untick → saved only in the app
  await page.goto('/app/gratitude')
  await page.getByRole('button', { name: /Write today’s good thing/ }).click()
  await page.getByRole('dialog', { name: 'Gratitude journal' }).getByRole('textbox').fill('Quiet tea on the balcony')
  await page.getByRole('checkbox', { name: 'Send this to Jitendra Khimlani' }).click()
  await page.getByRole('button', { name: 'Save', exact: true }).click()
  await page.getByRole('dialog', { name: 'Gratitude saved' }).getByRole('button', { name: 'Done' }).click()
  await expect(page.getByRole('list', { name: 'Your gratitude notes' }).getByRole('listitem')).toHaveCount(2)
  expect((await state(page)).notes.filter((n: { topic?: string }) => n.topic === 'gratitude')).toHaveLength(1)
})

test('sleep ritual: evening card, 10 PM prompt, breathing then rest; morning sleep rating', async ({ page }) => {
  const at = atIndia(22, 15)
  await page.clock.install({ time: at })
  await seed(page)
  await page.evaluate(() => { const k = 'bewise-client-v1'; const r = JSON.parse(localStorage.getItem(k)!); delete r.state.sleepAskOn; r.state.remedyAskOn = new Date().toLocaleDateString('en-CA'); r.state.gratitudeAskOn = r.state.remedyAskOn; localStorage.setItem(k, JSON.stringify(r)) })
  await page.goto('/app')
  await expect(page.getByRole('link', { name: /Start your sleep ritual/ })).toBeVisible()
  const ask = page.getByRole('dialog', { name: 'Sleep ritual' })
  await expect(ask).toBeVisible({ timeout: 6000 })
  await ask.getByRole('button', { name: 'Start my sleep ritual' }).click()
  await page.waitForURL('**/app/sleep')
  await page.getByRole('radio', { name: '10 min' }).click()
  await page.getByRole('button', { name: 'Begin' }).click()
  const tick = async (ms: number) => { for (let t = 0; t < ms; t += 1000) await page.clock.runFor(1000) }
  await tick(2000)
  await expect(page.getByRole('status').filter({ hasText: 'Breathe in…' })).toBeVisible()
  await tick(4000)
  await expect(page.getByRole('status').filter({ hasText: 'Hold…' })).toBeVisible()
  await tick(19 * 4 * 1000)
  await expect(page.getByRole('status').filter({ hasText: 'Now rest' })).toBeVisible()
  // the sound stops on its own at the end
  await page.clock.runFor(10 * 60 * 1000)
  await tick(4000)
  await expect(page.getByText(/Sleep well, Priya/)).toBeVisible()
  expect((await state(page)).sleepRitualOn).toBeTruthy()
})

test('morning: rate last night’s sleep once', async ({ page }) => {
  const at = atIndia(8, 10)
  await page.clock.install({ time: at })
  await seed(page)
  await page.evaluate(() => { const k = 'bewise-client-v1'; const r = JSON.parse(localStorage.getItem(k)!); r.state.remedyAskOn = new Date().toLocaleDateString('en-CA'); localStorage.setItem(k, JSON.stringify(r)) })
  await page.goto('/app')
  await page.getByRole('radiogroup', { name: 'Rate your sleep' }).getByRole('radio', { name: 'Well', exact: true }).click()
  await expect(page.getByText('You slept well')).toBeVisible()
  await page.reload()
  await expect(page.getByRole('radiogroup', { name: 'Rate your sleep' })).toHaveCount(0)
})

test('recommend to a friend: Home card and Me open a share sheet with the message and app link', async ({ page }) => {
  await seed(page); await page.goto('/app')
  await page.getByRole('button', { name: /Recommend to a friend/ }).click()
  const sheet = page.getByRole('dialog', { name: 'Recommend BeWise' })
  await expect(sheet.getByText(/Certified Bach Flower Remedy Therapist/)).toBeVisible()
  await expect(sheet.getByRole('link', { name: 'WhatsApp' })).toHaveAttribute('href', /wa\.me\/\?text=.*welcome/)
  await page.keyboard.press('Escape')
  await page.goto('/app/me')
  await page.getByRole('button', { name: 'Recommend BeWise to a friend' }).click()
  await expect(page.getByRole('dialog', { name: 'Recommend BeWise' })).toBeVisible()
})

test('home: connect with Jitendra Khimlani on Instagram', async ({ page }) => {
  await seed(page); await page.goto('/app')
  await expect(page.getByRole('link', { name: /Connect with Jitendra Khimlani on Instagram/ })).toHaveAttribute('href', 'https://www.instagram.com/jitubhaiyajgd/')
})

test('note popup after the last dose of the day, even when it already came after a mood log', async ({ page }) => {
  await seed(page)
  const today = await page.evaluate(() => { const x = new Date(); return `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, '0')}-${String(x.getDate()).padStart(2, '0')}` })
  await page.evaluate((d) => { const k = 'bewise-client-v1'; const r = JSON.parse(localStorage.getItem(k)!); r.state.doses = { ...(r.state.doses || {}), [d]: 3 }; r.state.noteAskedOn = d; localStorage.setItem(k, JSON.stringify(r)) }, today)
  await page.goto('/app')
  await page.getByRole('button', { name: 'Dose 4', exact: true }).click()
  await page.getByRole('button', { name: 'Next' }).click()
  await page.getByRole('dialog', { name: 'Log how you feel' }).getByRole('button', { name: 'Calm', exact: true }).click()
  await page.getByRole('button', { name: 'Log it' }).click()
  await page.getByRole('button', { name: 'Done' }).click()
  await expect(page.getByText(/All your drops are done for today, and you felt calm/)).toBeVisible({ timeout: 3000 })
  await page.getByRole('button', { name: 'Not now' }).click()
  // once per day for the last dose: untick and tick again → no second popup
  await page.getByRole('button', { name: 'Dose 4, taken' }).click()
  await page.getByRole('button', { name: 'Dose 4', exact: true }).click()
  await expect(page.getByRole('slider', { name: 'How pleasant or unpleasant' })).toBeVisible({ timeout: 3000 })
  await page.keyboard.press('Escape'); await page.waitForTimeout(1000)
  await expect(page.getByText(/All your drops are done for today/)).toHaveCount(0)
})

test('note popup after the last dose also when the mood screen is closed without logging', async ({ page }) => {
  await seed(page)
  const today = await page.evaluate(() => { const x = new Date(); return `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, '0')}-${String(x.getDate()).padStart(2, '0')}` })
  await page.evaluate((d) => { const k = 'bewise-client-v1'; const r = JSON.parse(localStorage.getItem(k)!); r.state.doses = { ...(r.state.doses || {}), [d]: 3 }; localStorage.setItem(k, JSON.stringify(r)) }, today)
  await page.goto('/app')
  await page.getByRole('button', { name: 'Dose 4', exact: true }).click()
  await expect(page.getByRole('slider', { name: 'How pleasant or unpleasant' })).toBeVisible({ timeout: 3000 })
  await page.keyboard.press('Escape')
  await expect(page.getByText('All your drops are done for today. Tell him how your day went. He reads every note.')).toBeVisible({ timeout: 3000 })
  await page.getByRole('button', { name: 'Send a note' }).click()
  await page.waitForURL('**/app/chat?topic=feeling')
})

test('mood card: a clear summary, bars per feeling, last 14 days behind a tap; asks for more before 10', async ({ page }) => {
  await seed(page); await page.goto('/app')
  await expect(page.getByRole('heading', { name: 'How you’ve been feeling' })).toBeVisible()
  await expect(page.getByText(/^Mostly /)).toBeVisible()
  await expect(page.getByRole('list', { name: 'How often you felt each way' }).getByRole('listitem')).toHaveCount(5)
  const days = page.getByRole('button', { name: 'Last 14 days' })
  await expect(days).toHaveAttribute('aria-expanded', 'false')
  await expect(page.getByRole('img', { name: /^Last 14 days:/ })).toHaveCount(0)
  await days.click()
  await expect(page.getByRole('img', { name: /^Last 14 days:/ })).toBeVisible()
  await page.evaluate(() => { const k = 'bewise-client-v1'; const r = JSON.parse(localStorage.getItem(k)!); r.state.journal = r.state.journal.slice(0, 3); localStorage.setItem(k, JSON.stringify(r)) })
  await page.reload()
  await expect(page.getByRole('img', { name: '3 of 10 check-ins' })).toBeVisible()
  await expect(page.getByText('3 of 10 · 7 more to go')).toBeVisible()
})

test('note to Jitendra Khimlani: pick a topic, send, see delivered then read', async ({ page }) => {
  await seed(page); await page.goto('/app')
  await page.getByRole('link', { name: /Say thank you/ }).click()
  await page.waitForURL('**/app/chat?topic=gratitude')
  const box = page.getByRole('textbox', { name: 'Message Jitendra Khimlani' })
  await expect(box).toHaveValue(/^Thank you, Jitu bhaiya\./)
  await box.fill('Thank you, Jitu bhaiya. I slept well this week.')
  await page.getByRole('button', { name: 'Send' }).click()
  const msgs = page.getByRole('list', { name: 'Messages' })
  await expect(msgs.getByText('I slept well this week.', { exact: false })).toBeVisible()
  await expect(msgs.getByRole('img', { name: 'Delivered' })).toBeVisible({ timeout: 4000 })
  await expect(page.getByText(/Read by Jitendra Khimlani/)).toBeVisible({ timeout: 16000 })
})

test('logging a mood does not ask for a note; only the day\'s last dose does (owner 2026-11-27)', async ({ page }) => {
  await seed(page); await page.goto('/app')
  await page.getByRole('button', { name: /Log how you feel|Log again/ }).first().click()
  await page.getByRole('button', { name: 'Next' }).click()
  await page.getByRole('dialog', { name: 'Log how you feel' }).getByRole('button', { name: 'Calm', exact: true }).click()
  await page.getByRole('button', { name: 'Log it' }).click()
  await page.getByRole('button', { name: 'Done' }).click()
  await page.waitForTimeout(1200)
  await expect(page.getByRole('heading', { name: /Send a note to Jitendra Khimlani\?/ })).toHaveCount(0)
  // the first dose of the day: no note either
  await page.getByRole('button', { name: 'Dose 1', exact: true }).click()
  await page.getByRole('button', { name: 'Skip for now' }).click()
  await page.waitForTimeout(1200)
  await expect(page.getByRole('heading', { name: /Send a note to Jitendra Khimlani\?/ })).toHaveCount(0)
})

test('why we ask how you feel: shown once, before the first feeling, and can be skipped', async ({ page }) => {
  await seed(page)
  await page.evaluate(() => { const r = JSON.parse(localStorage.getItem('bewise-client-v1')!); r.state.journal = []; delete r.state.moodWhySeen; localStorage.setItem('bewise-client-v1', JSON.stringify(r)) })
  await page.goto('/app')
  await page.getByRole('button', { name: 'Dose 1', exact: true }).click()
  await expect(page.getByRole('heading', { name: 'Why we ask how you feel' })).toBeVisible({ timeout: 3000 })
  await page.getByRole('button', { name: 'Skip for now' }).click()
  await expect(page.getByRole('dialog', { name: 'Log how you feel' })).toHaveCount(0)
  // next time it goes straight to the slider
  await page.getByRole('button', { name: /Log how you feel right now/ }).click()
  await expect(page.getByRole('slider', { name: 'How pleasant or unpleasant' })).toBeVisible()
  await expect(page.getByRole('heading', { name: 'Why we ask how you feel' })).toHaveCount(0)
  expect((await state(page)).moodWhySeen).toBe(true)
})

test('mood logger fits a short Safari screen: the Next button is fully visible', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 600 })
  await seed(page); await page.goto('/app')
  await page.getByRole('button', { name: /Log how you feel|Log again/ }).first().click()
  await page.waitForTimeout(900)
  const next = page.getByRole('button', { name: 'Next' })
  const b = (await next.boundingBox())!
  expect(b.y + b.height).toBeLessThanOrEqual(600)
  await next.click()
  await expect(page.getByRole('button', { name: 'Log without a feeling' })).toBeInViewport()
  // owner 2026-12-01: the sheet reaches the bottom edge (nothing of the page shows below it)
  const sheet = await page.getByRole('dialog', { name: 'Log how you feel' }).locator('> div').nth(1).boundingBox()
  expect(Math.round(sheet!.y + sheet!.height)).toBeGreaterThanOrEqual(598)
})

test('mood logger: a feeling is optional; Log without a feeling saves the level only', async ({ page }) => {
  await seed(page); await page.goto('/app')
  await page.getByRole('button', { name: /Log how you feel|Log again/ }).first().click()
  await page.getByRole('button', { name: 'Next' }).click()
  await page.getByRole('button', { name: 'Log without a feeling' }).click()
  await expect(page.getByRole('button', { name: 'Done' })).toBeVisible()
  const j = (await state(page)).journal[0]
  expect(j).toMatchObject({ noFeeling: true, valence: 4 })
})

test('mood slider: tap anywhere on the track and drag with a finger', async ({ page }) => {
  await seed(page); await page.goto('/app')
  await page.getByRole('button', { name: /Log how you feel|Log again/ }).first().click()
  const slider = page.getByRole('slider', { name: 'How pleasant or unpleasant' })
  const track = page.getByRole('dialog', { name: 'Log how you feel' }).locator('div.touch-none')
  await page.waitForTimeout(800) // let the sheet finish sliding up before measuring
  const b = (await track.boundingBox())!
  // tap near the right end → very pleasant
  await page.mouse.click(b.x + b.width - 10, b.y + b.height / 2)
  await expect(slider).toHaveAttribute('aria-valuetext', 'Very pleasant')
  // drag from the middle (not on the thumb) to the left end → very unpleasant
  const cdp = await page.context().newCDPSession(page)
  const y = b.y + b.height / 2
  const touch = (type: 'touchStart' | 'touchMove' | 'touchEnd', x: number) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y }] })
  await touch('touchStart', b.x + b.width / 2)
  for (const x of [b.x + 150, b.x + 100, b.x + 50, b.x + 10]) await touch('touchMove', x)
  await touch('touchEnd', b.x + 10)
  await expect(slider).toHaveAttribute('aria-valuetext', 'Very unpleasant')
})

test('home: Bach flower story cards slide and open their story; 9 stories in Learn', async ({ page }) => {
  await seed(page); await page.goto('/app')
  await page.getByRole('link', { name: 'Read: Bach flowers and self-doubt' }).click()
  await page.waitForURL('**/app/learn/story?id=self-doubt')
  await expect(page.getByText(/Self-doubt · 1 of \d/)).toBeVisible()
  await page.goto('/app/learn')
  for (const t of ['confidence', 'money and business worries', 'constant change', 'self-doubt', 'sleep', 'anger', 'in the spotlight']) await expect(page.getByRole('link', { name: new RegExp(`Read: .*${t}`) })).toBeVisible()
})

test('stories: relaxing music can be muted and changed', async ({ page }) => {
  await seed(page)
  await page.goto('/app/learn/story?id=sleep')
  await page.getByRole('button', { name: 'Next slide' }).click()
  const music = page.getByRole('button', { name: /^Music: / })
  const first = await music.getAttribute('aria-label')
  await music.click()
  expect(await music.getAttribute('aria-label')).not.toBe(first)
  await page.getByRole('button', { name: 'Mute music' }).click()
  await expect(page.getByRole('button', { name: 'Turn music on' })).toBeVisible()
  expect(await page.evaluate(() => localStorage.getItem('bw-story-sound'))).toBe('off')
})
