/**
 * @module   prototype/consultant-app/ui/portrait
 * @owner    CONSULTANT
 * Purpose:  Demo profile pictures for every account (owner 2026-12-01: "add demo picture for all accounts").
 *           Illustrated portraits drawn in the app: no photos of real people. Each name always gets the same picture;
 *           she/he decides the hair style. When a client uploads a real photo (live), that photo replaces it.
 */
const SKIN = ['#F3CDAA', '#E8B892', '#DBA57E', '#C98F67', '#B77B53', '#9E6440', '#86522F']
const HAIR = ['#1E1714', '#2A1E18', '#35241A', '#47301F', '#1E1714', '#5B3A24']
const GREY = '#A7A3A0'
const CLOTH = ['#2FA39A', '#EE7F5F', '#3D5BD9', '#F2A93B', '#8E74DB', '#D9577F', '#4E8F5A', '#24345F', '#C2603F']
const BG = ['#E6EDFF', '#DDF4F1', '#FFF1D9', '#EEE8FF', '#DFF0FF', '#FDE3EB', '#FFE6DE', '#E8F5E3']

const pronouns = new Map<string, 'she' | 'he' | 'they'>()
/** The app tells the portraits who is who, so a name gets the right picture wherever it appears. */
const order = new Map<string, number>()
const seen = { she: 0, he: 0, they: 0 }
export function notePeople(people: { name: string; pronoun: 'she' | 'he' | 'they' }[]) {
  for (const p of people) { pronouns.set(p.name, p.pronoun); if (!order.has(p.name)) order.set(p.name, seen[p.pronoun]++) }
}
const KNOWN_HE = /^(jitendra|ravi|arjun|deep|aakash|yash|chirag|utsav|parth|jay|hardik|kunal|rohan|vivek|amit|rahul|sanjay|nikhil|harsh|karan|manish|raj)/i
function guess(name: string): 'she' | 'he' {
  const p = pronouns.get(name); if (p === 'she' || p === 'he') return p
  if (KNOWN_HE.test(name)) return 'he'
  return /^\S*(a|i|ee|di)\b/i.test(name) ? 'she' : 'he'
}
/** owner 2026-12-02: placeholder photos of the fictional models generated in Higgsfield (3 women, 3 men). */
const PHOTOS = { she: ['she-1', 'she-2', 'she-3'], he: ['he-1', 'he-2', 'he-3'] }
export function photoOf(name: string): string | null {
  const p = pronouns.get(name) ?? guess(name)
  if (p !== 'she' && p !== 'he') return null
  const list = PHOTOS[p]
  // people take the photos in turn (not by hash), so faces repeat as rarely as six photos allow
  return `./img/models/${list[(order.get(name) ?? hash(name)) % list.length]}.webp`
}
function hash(s: string) { let h = 2166136261; for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return h >>> 0 }

export function Portrait({ name, size }: { name: string; size: number }) {
  const h = hash(name)
  const r = (n: number, shift: number) => (h >>> shift) % n
  const she = guess(name) === 'she'
  const skin = SKIN[r(SKIN.length, 0)]
  const grey = r(9, 3) === 0
  const hair = grey ? GREY : HAIR[r(HAIR.length, 5)]
  const cloth = CLOTH[r(CLOTH.length, 8)]
  const bg = BG[r(BG.length, 11)]
  const style = r(3, 14)
  const glasses = r(6, 17) === 0
  const beard = !she && r(3, 19) === 0
  const bindi = she && r(3, 21) === 0
  const id = `pc${h.toString(36)}`
  return (
    <svg viewBox="15 9 70 70" width={size} height={size} aria-hidden focusable="false" className="portrait">
      <defs><clipPath id={id}><rect x="-10" y="-10" width="120" height="120" /></clipPath></defs>
      <g clipPath={`url(#${id})`}>
        <rect x="-10" y="-10" width="120" height="120" fill={bg} />
        {/* hair behind the head */}
        {she && style === 0 && <path d="M27 44 C27 20 73 20 73 44 L76 86 C66 92 34 92 24 86 Z" fill={hair} />}
        {she && style === 1 && <><circle cx="50" cy="19" r="10" fill={hair} /><path d="M30 44 C30 22 70 22 70 44 L70 56 L30 56 Z" fill={hair} /></>}
        {she && style === 2 && <path d="M29 44 C29 20 71 20 71 44 L72 66 C64 70 36 70 28 66 Z" fill={hair} />}
        {/* shoulders and neck */}
        <path d="M14 100 C16 78 32 70 50 70 C68 70 84 78 86 100 Z" fill={cloth} />
        <path d="M43 60 L57 60 L58 73 C53 77 47 77 42 73 Z" fill={skin} />
        <path d="M43 66 C47 70 53 70 57 66 L57 62 L43 62 Z" fill="#000" opacity=".08" />
        {she && <path d="M40 72 C45 79 55 79 60 72" stroke="#fff" strokeOpacity=".5" strokeWidth="2" fill="none" />}
        {/* head */}
        <ellipse cx="50" cy="45" rx="17" ry="20" fill={skin} />
        <ellipse cx="33.5" cy="47" rx="3" ry="4.5" fill={skin} />
        <ellipse cx="66.5" cy="47" rx="3" ry="4.5" fill={skin} />
        {she && <><circle cx="33.5" cy="53" r="1.6" fill="#F2C14E" /><circle cx="66.5" cy="53" r="1.6" fill="#F2C14E" /></>}
        {/* hair in front */}
        {she ? (
          style === 1
            ? <path d="M33 40 C34 26 66 26 67 40 C60 33 41 33 33 40 Z" fill={hair} />
            : <path d="M32 44 C31 24 69 24 68 44 C63 36 56 31 50 31 C45 34 38 38 32 44 Z" fill={hair} />
        ) : (
          style === 0
            ? <path d="M32 42 C31 23 69 23 68 42 C66 35 60 31 50 31 C41 31 35 35 32 42 Z" fill={hair} />
            : style === 1
              ? <path d="M32 43 C30 24 70 22 68 43 L66 36 C58 33 46 29 38 34 Z" fill={hair} />
              : <><circle cx="38" cy="30" r="7" fill={hair} /><circle cx="48" cy="26" r="8" fill={hair} /><circle cx="59" cy="28" r="7.5" fill={hair} /><circle cx="66" cy="35" r="5" fill={hair} /><circle cx="34" cy="37" r="5" fill={hair} /></>
        )}
        {beard && <path d="M34 48 C35 64 44 68 50 68 C56 68 65 64 66 48 C62 56 57 58 50 58 C43 58 38 56 34 48 Z" fill={hair} />}
        {/* face */}
        <path d="M40.5 41.5 Q44 39.5 47 41.5 M53 41.5 Q56 39.5 59.5 41.5" stroke={grey ? '#7d7874' : hair} strokeWidth="1.6" fill="none" strokeLinecap="round" />
        <ellipse cx="44" cy="46.5" rx="1.7" ry="2.1" fill="#2A1E18" />
        <ellipse cx="56" cy="46.5" rx="1.7" ry="2.1" fill="#2A1E18" />
        <path d="M50 48 Q48.6 52.5 50.6 53" stroke="#000" strokeOpacity=".18" strokeWidth="1.2" fill="none" strokeLinecap="round" />
        <path d={beard ? 'M45.5 57 Q50 59.5 54.5 57' : 'M45 56 Q50 60 55 56'} stroke="#8A3B2E" strokeWidth="1.6" fill="none" strokeLinecap="round" />
        <ellipse cx="40.5" cy="52.5" rx="3" ry="1.8" fill="#E07A6A" opacity=".18" />
        <ellipse cx="59.5" cy="52.5" rx="3" ry="1.8" fill="#E07A6A" opacity=".18" />
        {bindi && <circle cx="50" cy="38.6" r="1.4" fill="#C8243B" />}
        {glasses && <g stroke="#2A2A33" strokeWidth="1.3" fill="none"><circle cx="44" cy="46.5" r="4.6" /><circle cx="56" cy="46.5" r="4.6" /><path d="M48.6 46.3 L51.4 46.3" /></g>}
      </g>
    </svg>
  )
}
