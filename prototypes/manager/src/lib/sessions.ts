/**
 * Session types (owner 2026-12-02): Fresh · Follow-up · Scanning.
 * Fees: Fresh ₹1,000 and Follow-up ₹800 include the remedy (D-09). Scanning ₹1,200 / 45 min is the same
 * placeholder the consultant app uses until the owner sets it.
 */
export type SessionType = 'Fresh' | 'Follow-up' | 'Scanning'
export const SESSION_TYPES: SessionType[] = ['Fresh', 'Follow-up', 'Scanning']
export const SESSION: Record<SessionType, { fee: number; minutes: number; phrase: string }> = {
  Fresh: { fee: 100000, minutes: 60, phrase: 'fresh session' },
  'Follow-up': { fee: 80000, minutes: 30, phrase: 'follow-up' },
  Scanning: { fee: 120000, minutes: 45, phrase: 'scanning session' }, // @decision fee & duration to confirm
}
