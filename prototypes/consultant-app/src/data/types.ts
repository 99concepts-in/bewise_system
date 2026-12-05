/**
 * @module   prototype/consultant-app
 * @owner    CONSULTANT
 * @screens  CN-03, CN-12, CN-13, CN-14, CN-16, CN-26
 * Purpose:  Domain types for the consultant prototype (demo data only — real data comes from src/modules/* later).
 */
export type Mode = 'online' | 'in_person'
export type Kind = 'first' | 'followup'
/** Two kinds of appointment (owner 2026-11-20). Scanning sessions keep only notes; Bach flower sessions lead to a remedy. */
export type Service = 'bach' | 'scanning'
export type Staff = 'Jitendra Khimlani' | 'Haresh bhai' | 'Shivani di'
export type Mood = 'calm' | 'joyful' | 'grateful' | 'hopeful' | 'tired' | 'anxious' | 'sad' | 'irritated'
export type ApptStatus = 'awaiting_payment' | 'confirmed' | 'checked_in' | 'in_session' | 'completed' | 'no_show'
export type RemedyStage = 'given' | 'preparing' | 'dispatched' | 'delivered'

export interface Person {
  id: string
  name: string
  first: string
  pronoun: 'she' | 'he' | 'they'
  city: string
  phone: string
  joinedAt: number
  dob?: string // 'YYYY-MM-DD', entered by the member in the client app (CL-05) → Lo Shu grid
  /** how they found BeWise (client app sign-up 'How did you hear about us'): a source like 'Instagram', or the name of who referred them */
  ref?: string
  moods: { day: number; mood: Mood }[] // journal entries (shared with him), newest last
  checkin?: { at: number; better: string[]; same: string[]; harder: string[] }
  drops?: { day: number; taken: boolean }[] // client ticks "took my drops" in their app (CL-26); missing day = not logged
  notes?: { id: string; at: number; text: string }[] // his notes added from the profile (not tied to a session)
  /** remedies he gives between sessions (refills, a changed blend) — sessions keep their own on Appt.remedy */
  remedies?: ({ id: string; flowers: string[]; givenAt: number; stage: RemedyStage; weeks?: number; refs?: RemedyRef[]; price?: number } & Adjust)[]
  /** BeWise app usage (from the client app): not installed, or the last time it was opened */
  app?: { installed: boolean; lastOpen?: number }
  archived?: boolean // hidden from the mood board and remedy lists; restorable
}

/** Price changes on an order (owner 2026-12-04; 2026-12-05: "complimentary for the product or consultation he selects,
 *  and discount also in %, hidden, ₹ by default").
 *  - complimentary: the whole order is free.
 *  - freeItems: only these lines are free ('session' = the session or remedy fee, or a product key); freeValue is their ₹.
 *  - discount: ₹ off what is left after the free lines; discountPct is set when he gave it as a percentage. */
export interface Adjust { discount?: number; discountPct?: number; complimentary?: boolean; freeItems?: string[]; freeValue?: number; adjustNote?: string }

/** Object / possessive forms — "they" is the default when a person is added without a pronoun. */
export function pron(p: Pick<Person, 'pronoun'>) {
  return p.pronoun === 'she' ? { obj: 'her', poss: 'her' } : p.pronoun === 'he' ? { obj: 'him', poss: 'his' } : { obj: 'them', poss: 'their' }
}

export interface Appt {
  id: string
  personId: string
  start: number
  durationMin: number
  service: Service
  kind: Kind // first / follow-up (Bach flower); scanning keeps 'followup' after the first scan
  mode: Mode
  meetingUrl?: string // online sessions: shared with the client on WhatsApp and in the app
  assignedBy?: Staff // who fixed the time (clients only request; the team assigns)
  status: ApptStatus
  note?: string
  troubling?: string[]
  remedy?: { flowers: string[]; stage: RemedyStage; givenAt: number; weeks?: number; refs?: RemedyRef[]; price?: number }
  rating?: number
  feedback?: string
  benefits?: string[] // what the client said they felt after the session (feedback tags, client's words)
  followUpWeeks?: number
  privateNote?: string // 🔒 only him
  startedAt?: number // when he tapped Start session (the clock counts from here)
  endedAt?: number
  sharedSummary?: string // D-26, retired 2026-12-06 (owner: "we will never share notes with the client"); no longer written
  greeting?: string // the WhatsApp greeting he sent when booking
  remedyOnly?: boolean // synthetic: a remedy given between sessions (never stored in appts)
  /** owner 2026-12-01: products added with the remedy after the session (shop items, billed with it) */
  products?: { key: string; qty: number; at: number; price?: number }[]
  /** v7 (owner 2026-12-03): the fee he confirmed on the remedy review screen (sent to the manager); default is the list price */
  fee?: number
  /** v10 (owner 2026-12-04): a discount (₹ off the whole order) or the whole order complimentary, with an optional reason.
   *  Sent to the office with the order; the Finance report lists them. */
  discount?: number
  complimentary?: boolean
  adjustNote?: string
  /** v11 (owner 2026-12-05): see Adjust — only some lines free, and a discount given as a % */
  discountPct?: number
  freeItems?: string[]
  freeValue?: number
  // v5 (HUB 2026-11-20): from the client's intake quiz (client app "Book" flow, API shape unchanged)
  feelings?: string[] // feelings the client chose when booking, up to 3 (shown as coloured chips on Today)
  safety?: boolean // the intake safety question needs his attention before the session (shown as a small dot)
  /** v9 (owner 2026-12-03: "first of all their form"): the rest of the client's intake answers (apps/client book/intake.tsx) */
  intake?: Intake
}

/** The client app's intake form (IntakeAnswers in apps/client/src/lib/store.ts), as the consultant reads it. 1–5 scales. */
export interface Intake {
  sleep?: 1 | 2 | 3 | 4 | 5
  hours?: number
  wakes?: boolean
  energy?: number
  stress?: number
  life?: string[]
  body?: string[]
  doctor?: boolean
  medicines?: string
  pregnant?: boolean
  allergies?: string
  selfHarm?: 'No' | 'Sometimes' | 'Often'
}

/** Clients only ask for an appointment; Jitendra Khimlani's timings are never fixed, so Haresh bhai / Shivani di call and assign a time.
 *  Backend: an appointment row with starts_at = NULL (api/migrations/0001_core.sql). */
export interface ApptRequest { id: string; personId: string; service: Service; kind: Kind; mode: Mode; preferred: string; note?: string; at: number }

export interface Message { id: string; from: 'client' | 'jb'; text: string; at: number }
export interface Thread { personId: string; messages: Message[]; readAt: number }

export interface Notice {
  id: string
  at: number
  kind: 'booked' | 'rescheduled' | 'feedback' | 'delivered' | 'payment' | 'checkin' | 'request' | 'message'
  text: string
  personId?: string
  seen?: boolean
}

/** Why a flower is in the blend: the knowledge-base passage it rests on (owner 2026-12-01). Sent with the remedy so the client can read it too. */
export interface RemedyRef { flower: string; bookId: string; passageId: string; cite: string; text: string }

/** A calendar entry that is not a session (owner 2026-12-03: "see appointments and events on those days"). */
export interface CalEvent { id: string; day: number; time?: string; title: string; kind: 'talk' | 'personal' }
