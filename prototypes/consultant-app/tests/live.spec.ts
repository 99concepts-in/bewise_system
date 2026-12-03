/**
 * Live site, phase 1 (owner 2026-12-01: "use the member's real birthdate"): the app signs in and reads members from the
 * backend (api/, mocked here with the same request/response shapes as api/modules/*.php).
 */
import { expect, test, type Page, type Route } from '@playwright/test'

const DAY = 864e5
type Client = { id: string; name: string; phone: string; city: string; dob: string | null; gender: string | null; createdAt: string; hasAccount: boolean; shareJournal: boolean }

async function mockApi(page: Page) {
  const calls: { fn: string; body: Record<string, unknown> }[] = []
  let signedIn = false
  const clients: Client[] = [
    { id: 'c1', name: 'Asha Mehta', phone: '9876500001', city: 'Vadodara', dob: '1987-08-15', gender: 'female', createdAt: new Date(Date.now() - 90 * DAY).toISOString(), hasAccount: true, shareJournal: true },
    { id: 'c2', name: 'Ravi Patel', phone: '9876500002', city: 'Surat', dob: null, gender: 'male', createdAt: new Date(Date.now() - 30 * DAY).toISOString(), hasAccount: false, shareJournal: false },
  ]
  const appt = { id: 'a1', type: 'followup', mode: 'in_person', startsAt: new Date(Date.now() - 20 * DAY).toISOString(), endsAt: new Date(Date.now() - 20 * DAY + 30 * 60e3).toISOString(), status: 'completed', client: { id: 'c1', name: 'Asha Mehta' }, feedback: { rating: 5, benefits: ['Calmer'] } }
  await page.addInitScript(() => { (window as Window & { BEWISE_API_BASE?: string }).BEWISE_API_BASE = `${location.origin}/mockapi` })
  await page.route('**/mockapi/v1/**', async (route: Route) => {
    const fn = route.request().url().split('/v1/')[1]
    const body = JSON.parse(route.request().postData() || '{}')
    calls.push({ fn, body })
    const ok = (data: unknown) => route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ ok: true, data }) })
    const fail = (status: number, code: string, message: string) => route.fulfill({ status, contentType: 'application/json', body: JSON.stringify({ ok: false, error: { code, message } }) })
    if (fn === 'auth.me') return signedIn ? ok({ id: 'u1', name: 'Jitendra Khimlani', roles: ['consultant'] }) : ok(null)
    if (fn === 'auth.login') { if (body.password === 'right-password') { signedIn = true; return ok({ id: 'u1' }) } return fail(401, 'bad_login', 'Email/username or password is not right.') }
    if (fn === 'auth.logout') { signedIn = false; return ok({ signedOut: true }) }
    if (!signedIn) return fail(401, 'unauthorized', 'Please sign in.')
    if (fn === 'crm.searchClients') return ok({ items: clients, total: clients.length })
    if (fn === 'scheduling.listAppointments') return ok({ items: body.from ? [] : [appt] })
    if (fn === 'remedies.listFormulaHistory') return ok(body.clientId === 'c1' ? [{ id: 'f1', version: 1, status: 'given', flowers: [{ name: 'Mimulus' }, { name: 'Larch' }], days: 21, givenAt: new Date(Date.now() - 20 * DAY).toISOString() }] : [])
    if (fn === 'remedies.listDrops') return ok([])
    if (fn === 'journal.listEntries') return body.clientId === 'c1' ? ok([{ emotion: 'calm', at: new Date(Date.now() - DAY).toISOString() }]) : fail(403, 'not_shared', 'This client keeps their journal private.')
    if (fn === 'crm.updateClientProfile') { const c = clients.find((x) => x.id === body.clientId)!; c.dob = String(body.dob); return ok(c) }
    return fail(404, 'not_found', fn)
  })
  return calls
}

test.describe('@flows live members', () => {
  test('sign in, real members, Lo Shu from the stored birthdate, change it and it saves', async ({ page }) => {
    const calls = await mockApi(page)
    await page.goto('./#/people')
    await expect(page.getByRole('heading', { name: 'Namaste, Jitendra Khimlani' })).toBeVisible()
    await page.getByLabel('Email or username').fill('jitendra')
    await page.getByLabel('Password').fill('wrong')
    await page.getByRole('button', { name: 'Sign in' }).click()
    await expect(page.getByRole('alert')).toContainText('not right')
    await page.getByLabel('Password').fill('right-password')
    await page.getByRole('button', { name: 'Sign in' }).click()

    // People = the two real members first; the sample clients follow under their own heading (owner 2026-12-03)
    await expect(page.locator('.live-note')).toContainText('Live clients, signed in as Jitendra Khimlani')
    await expect(page.locator('.title-count')).toHaveText('2 registered')
    await expect(page.getByText('Asha Mehta')).toBeVisible()
    await expect(page.getByText('Ravi Patel')).toBeVisible()
    await expect(page.locator('.cl-sample-head')).toContainText('Sample clients')
    expect(await page.locator('.client-row').nth(0).textContent()).toMatch(/Asha Mehta|Ravi Patel/)

    // Asha: 15 Aug 1987 → driver 6, conductor 3
    await page.locator('.client-row', { hasText: 'Asha Mehta' }).locator('.cl-hit').click()
    await page.getByRole('tab', { name: 'Lo Shu' }).click()
    await expect(page.locator('.ls-key').first()).toContainText('6')
    await expect(page.locator('.ls-key').nth(1)).toContainText('3')
    await expect(page.locator('.tab-sum')).toContainText('Driver 6, conductor 3.')
    // the blend from the database shows on the Remedy tab; demo-only actions are hidden
    await page.getByRole('tab', { name: 'Remedy' }).click()
    await expect(page.locator('.rm-hist2')).toContainText('Mimulus')
    await expect(page.locator('.rm-create')).toHaveCount(0)
    await expect(page.getByRole('button', { name: /^Book/ })).toHaveCount(0)

    // change the birthdate → saved to the backend, grid redraws (12 May 1994 → driver 3, conductor 4)
    await page.getByRole('tab', { name: 'Lo Shu' }).click()
    await page.getByRole('button', { name: 'Change' }).click()
    await page.getByLabel('Date of birth').fill('1994-05-12')
    await page.getByRole('button', { name: 'Save' }).click()
    await expect(page.locator('.ls-key').first()).toContainText('3')
    await expect(page.locator('.ls-key').nth(1)).toContainText('4')
    expect(calls.find((c) => c.fn === 'crm.updateClientProfile')!.body).toEqual({ clientId: 'c1', dob: '1994-05-12' })

    // Ravi has no birthdate yet: add it here
    await page.goto('./#/people')
    await page.locator('.client-row', { hasText: 'Ravi Patel' }).locator('.cl-hit').click()
    await page.getByRole('tab', { name: 'Lo Shu' }).click()
    await expect(page.getByRole('heading', { name: 'No date of birth yet' })).toBeVisible()
    await page.getByLabel('Date of birth').fill('1990-03-07')
    await page.getByRole('button', { name: 'Show grid' }).click()
    await expect(page.locator('.ls-key').first()).toContainText('7')

    // other screens say they are sample data
    await page.goto('./#/')
    await expect(page.locator('.sample-banner')).toContainText('Sample data on this screen')
  })

  test('temporary: see sample data without signing in, then go back to sign in', async ({ page }) => {
    await mockApi(page)
    await page.goto('./#/')
    await page.getByRole('button', { name: 'See sample data (no sign-in)' }).click()
    await expect(page.locator('.sample-banner')).toContainText("You're looking at sample data")
    await expect(page.locator('.t7-person').first()).toBeVisible()
    await page.goto('./#/people')
    await expect(page.locator('.client-row').first()).toBeVisible()
    await page.locator('.sample-banner').getByRole('button', { name: 'Sign in' }).click()
    await expect(page.getByRole('heading', { name: 'Namaste, Jitendra Khimlani' })).toBeVisible()
  })
})
