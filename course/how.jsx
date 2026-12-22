import { ExternalLink } from 'lucide-react'
import { extras, keep } from './progress'

const toggles = [
  ['steps', 'One step at a time', 'Lessons show one instruction, then the next when you’re ready.'],
  ['calm', 'Calm motion', 'Turns off animation. Your device’s reduced motion setting does the same.'],
  ['score', 'Show XP and streaks', 'Hide them if points feel like pressure.'],
  ['sound', 'Sounds', 'Short tones in micro tests and games.'],
]
export function Comfort() {
  return (
    <section className="panel padded comfort">
      <h2>Comfort</h2>
      {toggles.map(([id, label, note]) => (
        <label key={id} className="row switchRow">
          <span className="grow">
            {label}
            <small>{note}</small>
          </span>
          <input
            type="checkbox"
            role="switch"
            checked={extras.comfort[id]}
            onChange={(e) => keep('comfort', { [id]: e.target.checked })}
          />
        </label>
      ))}
    </section>
  )
}
const Source = ({ url, children }) => (
  <a className="accent" href={url} target="_blank" rel="noreferrer">
    {children} <ExternalLink size={12} />
  </a>
)
const ideas = [
  {
    title: 'Answer from memory',
    here: 'Recall questions in lessons, micro tests, and crams that ask before they tell.',
    evidence:
      'Three of four small lab studies found that self-testing helps college students with ADHD about as much as their classmates. One found no benefit. It didn’t make up for weaker first learning in students who weren’t taking medication, so each lesson also asks you to build or decide something.',
    links: [['https://pmc.ncbi.nlm.nih.gov/articles/PMC10397724/', 'Minear and colleagues, 2023']],
    strength: 'Fairly good evidence, but only four small studies',
  },
  {
    title: 'Feedback now, not later',
    here: 'Every answer is checked at once, with the reason. Progress shows after each step.',
    evidence:
      'Across 37 comparisons, people with ADHD chose small rewards now over bigger ones later more often than others did. The difference was small to medium. We take it as a reason to show results at once.',
    links: [['https://eprints.soton.ac.uk/420008', 'Meta-analysis of delay choices']],
    strength: 'Good evidence for the pattern. Using it in lesson design is our inference.',
  },
  {
    title: 'One step in view',
    here: 'Lessons reveal one instruction at a time. Focus mode hides everything but the exercise.',
    evidence:
      'A 2007 guide from the US Department of Education’s research arm recommends worked examples mixed with practice, review after a break, and quizzes. It’s about school learners in general. Showing one step at a time is our own idea: less on screen means less to filter out.',
    links: [
      ['https://ies.ed.gov/ncee/wwc/PracticeGuide/1', 'IES practice guide'],
      ['https://udlguidelines.cast.org/', 'CAST design guidelines'],
    ],
    strength: 'Strong for quizzes, moderate for examples and spacing. One step in view is our inference.',
  },
  {
    title: 'See the time',
    here: 'Every lesson shows its length. The timer is optional and never locks you out.',
    evidence:
      'A review of 55 studies found that judging time is harder with ADHD. Most tasks lasted milliseconds to several seconds, not a whole afternoon. We found no solid trial showing that a visible timer fixes it, so use it only if it helps you.',
    links: [['https://eprints.soton.ac.uk/456003', 'Meta-analysis of timing studies']],
    strength: 'Good evidence for very short times, little for the fix',
  },
  {
    title: 'Decide when in advance',
    here: 'The “When I…, I’ll…” line on your Today card.',
    evidence:
      'Plans in that form helped children with ADHD hold back a response in a lab task. That’s a long way from starting a lesson as an adult, but a plan takes ten seconds to try.',
    links: [
      [
        'https://www.socmot.uni-konstanz.de/publications/implementation-intentions-facilitate-response-inhibition-adhd-children',
        'Gawrilow and Gollwitzer, 2008',
      ],
    ],
    strength: 'Early evidence, children only',
  },
  {
    title: 'Games for energy, exercises for skill',
    here: 'The arcade and the company game use the same ideas as the lessons and link back to them.',
    evidence:
      'A review of eight trials with children and teenagers found gains in two memory tests, but no clear change in everyday self-control. Those games trained attention and memory, not job skills. So games here are for fun and repetition, and never replace the exercises.',
    links: [
      ['https://link.springer.com/article/10.1007/s00787-025-02788-5', 'Review and meta-analysis, 2025'],
    ],
    strength: 'Weak evidence for carry-over, children and teenagers only',
  },
]
export function How() {
  return (
    <main className="wrap page slim">
      <h1 tabIndex={-1}>How learning works here</h1>
      <p className="lead">
        Built for a busy or restless mind: small steps, quick feedback and an easy way back in. Here is what
        each choice rests on and how sure we can be.
      </p>
      <div className="stack">
        {ideas.map((i) => (
          <section className="panel padded flow idea" key={i.title}>
            <h2>{i.title}</h2>
            <p>
              <b>Here:</b> {i.here}
            </p>
            <p>{i.evidence}</p>
            <p className="row wrapButtons">
              {i.links.map(([url, label]) => (
                <Source key={url} url={url}>
                  {label}
                </Source>
              ))}
            </p>
            <small>{i.strength}</small>
          </section>
        ))}
        <Comfort />
        <section className="panel padded flow">
          <h2>When it isn’t working</h2>
          <ul className="plain">
            <li>Can’t start? Pick 2 minutes and do the first item. You may stop after it.</li>
            <li>Lost your place? The Today card always opens where you left off.</li>
            <li>Bored? Switch to a game or the playground, then come back to one exercise.</li>
            <li>Missed a week? Start with a 60-second check. Nothing here resets.</li>
          </ul>
          <small>
            This is a study tool, not medical advice. If attention problems get in the way of daily life, a
            clinician can help in ways a website can’t.
          </small>
        </section>
      </div>
    </main>
  )
}
