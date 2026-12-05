/**
 * @module   evening
 * @owner    CLIENT
 * Purpose:  owner 2026-12-05: the evening and morning rhythm. Gratitude journal from 7 PM (a gentle prompt after 8 PM),
 *           the sleep ritual from 7 PM (a gentle prompt after 10 PM), and "How did you sleep?" in the morning.
 *           Wellbeing language only; no medical claims.
 */
import { dayKey } from './format'

export const EVENING_FROM = 19, GRATITUDE_ASK = 20, SLEEP_ASK = 22, MORNING = [5, 12] as const
/** a night belongs to the day it started: 1 AM still counts as last night */
export const nightKey = (d = new Date()) => { const x = new Date(d); if (x.getHours() < 5) x.setDate(x.getDate() - 1); return dayKey(x) }
export const isEvening = (d = new Date()) => d.getHours() >= EVENING_FROM || d.getHours() < 3
export const isMorning = (d = new Date()) => d.getHours() >= MORNING[0] && d.getHours() < MORNING[1]

export const GRATITUDE_BENEFITS = [
  'Noticing good moments trains your mind to look for them.',
  'Ending the day on something good helps you wind down for the night.',
  'Gratitude gently moves your attention from what is missing to what is here.',
  'Writing it down makes a small good moment last a little longer.',
  'Over time, this becomes a list of reasons to smile.',
  'A thankful thought often brings us closer to the people around us.',
  'A grateful note is a calm way to close the day.',
]
export const benefitOfDay = (d = new Date()) => GRATITUDE_BENEFITS[(d.getDate() + d.getMonth() * 3) % GRATITUDE_BENEFITS.length]

export const SLEEP_RATINGS = [
  { v: 1, label: 'Very poorly', mood: 'sad' },
  { v: 2, label: 'Poorly', mood: 'tired' },
  { v: 3, label: 'Okay', mood: 'calm' },
  { v: 4, label: 'Well', mood: 'happy' },
  { v: 5, label: 'Very well', mood: 'joyful' },
] as const

/** true when nothing else is on screen (no sheet, dialog or full-screen flow) */
export const nothingOpen = () => typeof document !== 'undefined' && !document.querySelector('[role="dialog"]')
