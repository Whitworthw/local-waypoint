import { ArrowRight, Shapes, Zap } from 'lucide-react'
import { extras } from './progress'
import { levels } from './arcade-levels.js'

export function Play() {
  const { arcade, company } = extras
  const won = levels.filter((l) => arcade.levels[l.id]).length
  return (
    <main className="wrap page">
      <h1 tabIndex={-1}>Play</h1>
      <p className="lead">Two games that teach what an interview asks. Your progress saves as you go.</p>
      <div className="duo games">
        <a className="panel feature game arcadeCard" href="#arcade">
          <span className="gameArt" aria-hidden="true">
            <CometArt />
          </span>
          <h2>Comet Coder</h2>
          <p>
            Fly through 24 levels of code. Blast the right answer, build a line in order, then debug the
            boss.
          </p>
          <span className="row between gameFoot">
            <small>{won ? `${won} of ${levels.length} levels cleared` : 'About 3 minutes a level'}</small>
            <span className="btn primary">
              {won ? 'Continue' : 'Play'} <ArrowRight />
            </span>
          </span>
        </a>
        <a className="panel feature game companyCard" href="#company">
          <span className="gameArt" aria-hidden="true">
            <RunwayArt />
          </span>
          <h2>Runway</h2>
          <p>
            Start a company at a kitchen table. Hire, plan, ship and handle the problems that real teams run
            into.
          </p>
          <span className="row between gameFoot">
            <small>
              {company.game
                ? 'Your company is waiting'
                : company.best
                  ? 'Best: ' + company.best + ' points'
                  : 'A year takes about 20 minutes'}
            </small>
            <span className="btn primary">
              {company.game ? 'Continue' : 'Play'} <ArrowRight />
            </span>
          </span>
        </a>
      </div>
      <div className="duo">
        <a className="panel padded row shortcut" href="#playground">
          <Shapes className="accent" />
          <span className="grow">
            <strong>Playground</strong>
            <small>Build whatever you like</small>
          </span>
          <ArrowRight size={18} />
        </a>
        <a className="panel padded row shortcut" href="#quick">
          <Zap className="accent" />
          <span className="grow">
            <strong>Micro tests</strong>
            <small>A quick round of five questions</small>
          </span>
          <ArrowRight size={18} />
        </a>
      </div>
    </main>
  )
}

const CometArt = () => (
  <svg className="scene" viewBox="0 0 400 168" preserveAspectRatio="xMidYMid slice">
    <rect width="400" height="168" fill="#191a2c" />
    {[...Array(34)].map((_, i) => (
      <circle
        key={i}
        cx={(i * 97) % 400}
        cy={(i * 53) % 168}
        r={0.7 + (i % 3) * 0.6}
        fill="#cfd2f5"
        opacity={0.3 + (i % 4) * 0.17}
      />
    ))}
    <circle cx="352" cy="26" r="42" fill="#7fd2ff" opacity=".9" />
    <path d="M296 44Q350 58 408 16" stroke="#ffca79" strokeWidth="5" fill="none" />
    <g
      className="float"
      fontFamily="Jet, monospace"
      fontWeight="600"
      fontSize="15"
      textAnchor="middle"
      fill="#f1f1fa"
    >
      {[
        [82, 52, 'map()', '#ffa3c7'],
        [196, 38, 'filter()', '#70dcc1'],
        [286, 74, 'push()', '#ffca79'],
      ].map(([x, y, text, c]) => (
        <g key={text}>
          <path d={`M${x - 32} ${y}L${x} ${y - 54}L${x + 32} ${y}z`} fill={c} opacity=".28" />
          <rect
            x={x - 44}
            y={y - 17}
            width="88"
            height="34"
            rx="12"
            fill="#232438"
            stroke={c}
            strokeWidth="2"
          />
          <text x={x} y={y + 5}>
            {text}
          </text>
        </g>
      ))}
    </g>
    <rect x="193.5" y="78" width="5" height="22" rx="3" fill="#b9a2ff" />
    <g transform="translate(196 136)" strokeLinecap="round" strokeLinejoin="round">
      <path d="M-6 15L0 30L6 15" fill="#ffb45c" />
      <path d="M-9-13L-21 6L-9 15M9-13L21 6L9 15" stroke="#f1f1fa" strokeWidth="4.5" fill="none" />
      <path d="M0-24Q9-4 6 14H-6Q-9-4 0-24" fill="#b9a2ff" />
    </g>
  </svg>
)
const RunwayArt = () => (
  <svg className="scene" viewBox="0 0 400 168" preserveAspectRatio="xMidYMid slice">
    <rect width="400" height="168" fill="#2a2f4d" />
    <circle cx="322" cy="44" r="22" fill="#ffe2a3" />
    <path d="M0 116l44-34 40 24 52-44 60 42 48-30 62 38 40-22 54 28v50H0z" fill="#222742" />
    <g className="float">
      <rect x="96" y="58" width="208" height="112" rx="8" fill="#3c4470" />
      <rect x="82" y="50" width="236" height="14" rx="6" fill="#b9a2ff" />
      {[0, 1, 2].map((i) => (
        <g key={i} transform={`translate(${118 + i * 60} 78)`}>
          <rect width="44" height="42" rx="5" fill="#ffe9bd" />
          <path d={`M8 42v-12q0-10 14-10t14 10v12z`} fill={['#7fd2ff', '#ffa3c7', '#70dcc1'][i]} />
          <circle cx="22" cy="14" r="8" fill={['#c98f62', '#f2c9a5', '#5f3d2a'][i]} />
        </g>
      ))}
      <path
        d="M120 150l34-9 30 5 34-16 30 4 34-14"
        stroke="#70dcc1"
        strokeWidth="4"
        fill="none"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </g>
  </svg>
)
