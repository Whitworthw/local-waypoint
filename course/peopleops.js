import { decision, round } from './workshop.js'

export default [
  {
    id: 'peopleops',
    since: '3.2.0',
    title: 'People & HR operations',
    summary: 'Hire fairly, welcome people well, handle hard conversations and use people data with care.',
    milestone: 'Handle a full HR partner case, from the first complaint to a fix in the system.',
    lessons: [
      decision({
        id: 'hr-structured',
        title: 'Run a structured interview',
        minutes: 6,
        why: 'Free conversation feels like a good judge of people. Google’s public hiring guide recommends structure instead: the same questions and a rating guide for everyone.',
        steps: [
          'Decide what the job needs before you meet anyone. Three to five skills are enough.',
          'Ask every candidate the same questions for each skill. Use past examples and “what would you do” cases.',
          'Describe in advance what a poor, a mixed and a strong answer sounds like.',
          'Each interviewer writes down a score with evidence before talking to the others.',
        ],
        example: `Skill      Handles unhappy customers
Question   “Tell me about a customer you couldn’t make happy.”
Strong     Listened first, set a clear limit, prevented the next case
Mixed      Solved it, but nothing changed afterward
Poor       Blamed the customer`,
        task: 'A hiring manager says, “I just chat with people. After 20 years, I know talent when I see it.” What do you propose?',
        options: [
          [
            'Tell them that chatting isn’t allowed and send them the interview policy.',
            'They may comply on paper and continue as before. You haven’t given them a reason.',
          ],
          [
            'Let them chat, and add three more interviewers whose opinions will balance it out.',
            'More unstructured talks add more noise, and the candidate loses another three hours.',
          ],
          [
            'Offer to turn what they look for into four questions with example answers.',
            'It uses their experience and makes it fair and repeatable. It also gives them less to prepare.',
          ],
        ],
        correct: 2,
        hint: 'How can their experience help other interviewers too?',
        takeaway: 'Same skills, same questions, same scale, written scores before the discussion.',
        challenge: 'Write one question and a strong, mixed and poor answer for “learns quickly”.',
        model:
          '“Tell me about something that you had to learn in under two weeks for work.” Strong: picked a goal, found a person or a source, used it on something real and can say what they still don’t know. Mixed: learned it, but only when someone told them how. Poor: names a course and no use of it.',
        docs: 'https://rework.withgoogle.com/intl/en/guides/a-guide-to-structured-interviewing-for-better-hiring-practices',
      }),
      decision({
        id: 'hr-funnel',
        title: 'Find the leak in a hiring funnel',
        minutes: 6,
        why: 'A role has been open for four months. Everyone says, “We need more applicants.” The numbers say something else.',
        steps: [
          'Count people at each step: applied, screened, interviewed, offered, accepted.',
          'Look at the share that moves on and at the days spent waiting between steps.',
          'Compare groups. If one group drops out much more at one step, look at that step.',
        ],
        example: `Applied      300
Screened      60   20%
Interviewed   24   40%   ← 19 days wait
Offered        8   33%
Accepted       2   25%   ← most teams here: 70–80%`,
        task: 'Look at the numbers in the example. Where do you start?',
        options: [
          [
            'Advertise the role more widely, to get far beyond 300 applicants.',
            'There are plenty of applicants. More would add screening work and the same bad ending.',
          ],
          [
            'Call the six people who declined and look at the 19-day wait.',
            'Three out of four said no at the end. Good people may have taken other offers while they waited.',
          ],
          [
            'Lower the bar in the interviews, so that more than eight people get an offer.',
            'You’d send more offers into the step that fails, and hire people you had doubts about.',
          ],
        ],
        correct: 1,
        hint: 'Which step is furthest from what’s normal for this company?',
        takeaway: 'Fix the step that leaks, not the one that people talk about.',
        challenge: 'Three candidates declined because of pay. What do you bring to the leader?',
        model:
          'Three of six people who declined named pay, and their other offers were 8 to 12 percent higher. We have three choices: raise the range, hire at a lower level and train, or offer more of something else, such as flexible hours. If we raise the range, two people in the team would be paid less than the new person, so we need to include them. I’d recommend the higher range, with those two adjustments.',
      }),
      decision({
        id: 'hr-onboard',
        title: 'Design an onboarding that works',
        minutes: 6,
        why: 'A new person’s first week often consists of forms and waiting for a laptop. They decide early whether they’ve made a mistake.',
        steps: [
          'Before day one: equipment, access, a schedule and a message from the manager.',
          'Week one: a buddy, a real first task and a talk about what success means.',
          'Day 30, 60 and 90: a short check with two questions. What’s unclear? What got in your way?',
          'Measure something real, such as the time until the first useful piece of work.',
        ],
        example: `Owner        Before    Week 1        Day 30
IT           laptop    access works  –
Manager      message   goals talk    feedback
Buddy        –         lunch, tour   –
People team  contract  benefits      short survey`,
        task: 'New hires rate the welcome day 4.8 out of 5. After 90 days, many say that they still don’t know what’s expected of them. What do you change?',
        options: [
          [
            'Add a longer session on goals and company strategy to the welcome day.',
            'People forget most of a packed first day. The missing piece is what their own manager expects.',
          ],
          [
            'Keep it as it is, because 4.8 is an excellent score and hard to improve.',
            'The score measures a nice day. The 90-day answer measures what onboarding is for.',
          ],
          [
            'Give managers a short guide for a goals talk in week one and a check at day 30.',
            'Expectations come from the manager. The guide makes the talk happen for everyone.',
          ],
        ],
        correct: 2,
        hint: 'Who knows what is expected in that particular job?',
        takeaway: 'Onboarding is the first 90 days, and the manager is its most important part.',
        challenge: 'Managers say that they have no time for onboarding. What do you offer?',
        model:
          'I’d make it smaller and tie it to something they feel. I’d show them that people who had a goals talk in week one needed less help by week six, if our data says so. Then I’d send one page with three talks, 20 minutes each, and put them in the calendar for them. I’d try it with three managers first and let them tell the others.',
        docs: 'https://handbook.gitlab.com/handbook/people-group/general-onboarding/',
      }),
      decision({
        id: 'hr-complaint',
        title: 'Take a complaint seriously',
        minutes: 7,
        why: 'Someone says, “Please keep this between us.” What you do next matters to them, to others and often legally. The laws differ by place. The examples here follow US practice.',
        steps: [
          'Listen, thank them and write down facts: who, what, when, where, who else was there.',
          'Don’t promise secrecy. Say that you’ll share it only with those who need to know.',
          'Tell the person or team that handles investigations, following your policy. Don’t investigate alone.',
          'Make sure that the person is safe and doesn’t suffer for speaking up. Check in again.',
        ],
        example: `“Thank you for telling me. I can’t promise to keep it only between us,
because I may have to act on it. I’ll share it only with the people who
need to know. Can you tell me what happened, in your own words?”`,
        task: 'An employee tells you that a senior manager makes comments about their body. They ask you to do nothing. What do you do?',
        options: [
          [
            'Explain what you must pass on, to whom, and what happens next. Then do it.',
            'It’s honest, protects the person and starts the right process. They keep some control over how it goes.',
          ],
          [
            'Respect the wish and take no action, but offer to talk at any time.',
            'You now know about possible harassment. In many places the company has to act once HR knows, and others may be affected.',
          ],
          [
            'Speak to the manager yourself, informally, to hear the other side before it becomes official.',
            'That can warn the person, lead to payback and damage a later investigation.',
          ],
        ],
        correct: 0,
        hint: 'What are you allowed to promise?',
        takeaway: 'Listen, write down facts, never promise secrecy, and start the proper process.',
        challenge: 'A week later the employee is left out of a project. What do you do?',
        model:
          'I’d take that as possible payback until I know more. I’d write down the date and the facts, tell the investigator or the employment lawyer today, and ask who made that decision and when. I’d also tell the employee that I’ve seen it and what happens now. In the US, punishing someone for a complaint they reasonably believed in can be illegal, whatever the investigation finds.',
        docs: 'https://www.eeoc.gov/harassment',
      }),
      decision({
        id: 'hr-calibrate',
        title: 'Keep reviews fair',
        minutes: 6,
        why: 'One manager calls everyone excellent and another calls nobody excellent. Pay and promotion follow those words.',
        steps: [
          'Agree on what each rating means, with examples from the actual jobs.',
          'Managers write down ratings and evidence first. Then they compare in a group.',
          'Watch for patterns: the last month counts too much, quiet people are overlooked, part-time staff are rated lower.',
          'Nobody should be surprised by a review. Surprise means that feedback was missing.',
        ],
        example: `“She’s a star.”            → What did she do, and what changed because of it?
“Not a team player.”       → Name two situations.
“He’s had a rough month.”  → What about the other eleven?`,
        task: 'In a calibration meeting, a manager says about someone: “Solid, but not very visible.” What do you ask?',
        options: [
          [
            '“Could you coach them to speak up more in meetings?”',
            'It accepts that being visible is the measure. You don’t know yet whether the work was good.',
          ],
          [
            '“What did they achieve against their goals?”',
            'It moves the talk from impression to results. Visibility depends a lot on the project and the personality.',
          ],
          [
            '“Does everyone else here share the feeling that this person isn’t visible enough?”',
            'You’d collect more impressions from people who may not know the work at all.',
          ],
        ],
        correct: 1,
        hint: 'Which question brings evidence into the room?',
        takeaway: 'Define the scale, ask for evidence, compare across teams, and look for patterns.',
        challenge: 'The data shows that people on parental leave got lower ratings. What do you recommend?',
        model:
          'I’d show the numbers without names and stop those ratings from being final. People should be rated on the time they worked, against goals for that time. I’d have the affected reviews checked again and involve our employment lawyer, since this can break the law. For next year I’d put the rule into the guide and check the numbers before ratings go out.',
      }),
      decision({
        id: 'hr-metrics',
        title: 'Read people numbers with care',
        minutes: 6,
        why: '“Turnover is 30% on that team.” The team has ten people, and one moved abroad. Small numbers create big stories.',
        steps: [
          'Turnover is the number of people who left in a period divided by the average number of people there.',
          'Always show the count next to the percentage. Look at several periods.',
          'Separate those who chose to leave, those who were let go and those who moved within the company.',
          'Protect people. Don’t show survey results for very small groups, because answers can be traced.',
        ],
        example: `Team A   3 of 10 left   30%   2 moved within the company
Team B  12 of 80 left   15%   9 chose to leave, 7 to the same competitor`,
        task: 'You can look into one team first. Which one, and why?',
        options: [
          [
            'Team B, because nine people chose to leave and seven went to one place.',
            'That’s a pattern with a possible cause that you can check, such as pay or a former manager.',
          ],
          [
            'Team A, because 30% is twice as high as 15%.',
            'It’s three people, and two of them are still in the company. That may be a good sign.',
          ],
          [
            'Neither. Wait for a full year of data, so that the numbers are reliable enough.',
            'Waiting could cost you more people. A pattern this clear is worth five phone calls.',
          ],
        ],
        correct: 0,
        hint: 'Which number points to a reason?',
        takeaway: 'Show counts, separate the reasons, look for patterns and protect small groups.',
        challenge:
          'A leader wants to see individual survey comments “to help the right people”. Your answer?',
        model:
          'I understand that you want to help. We promised that answers can’t be traced back. If we break that once, nobody will be honest again. I can show you the themes for your group of 40 and two examples, reworded. If you want to talk to people directly, I’ll help you plan three open sessions where they can choose to speak.',
      }),
      decision({
        id: 'hr-ai',
        title: 'Use AI in HR with limits',
        minutes: 6,
        why: 'AI tools screen résumés, write job ads and answer policy questions. A mistake here affects someone’s income, and several places regulate it.',
        steps: [
          'Low risk: a first draft of a job ad, a summary of a policy. A person checks it.',
          'High risk: ranking or rejecting people. Compare results between groups and keep a person responsible. In December 2026, the EEOC voted to drop the four-fifths rule from its guidelines. Unfair effects can still break the law.',
          'Know the local rules on telling people. New York City requires a yearly bias audit and a notice for some hiring tools. Illinois has rules too, and Colorado’s start in 2027.',
          'Never put personal data into a tool that your company hasn’t approved.',
        ],
        example: `Tool picks 40 of 100 men     40%
Tool picks 20 of 100 women   20%
20 / 40 = 0.5   → below 0.8 (four-fifths), so look closer. It isn’t proof.`,
        task: 'A vendor offers a tool that rejects the bottom half of applicants automatically. What do you ask for first?',
        options: [
          [
            'A discount for the first year, since the time saved is hard to predict.',
            'Price matters later. If the tool is unfair, no price is good.',
          ],
          [
            'A list of well-known customers, because large companies will have tested it thoroughly.',
            'Your company stays responsible for its own decisions, whoever else uses the tool.',
          ],
          [
            'Results by group, what it’s based on, and who reviews a rejection.',
            'You need to know whether it’s fair, whether it measures the job and who’s responsible.',
          ],
        ],
        correct: 2,
        hint: 'What would you have to explain to a rejected candidate, or to a judge?',
        takeaway: 'Draft with AI, decide with people, test for differences and get legal advice early.',
        challenge:
          'Your team wants to paste interview notes into a free chatbot to summarize them. What do you say?',
        model:
          'Please don’t. The notes hold names, health details and opinions, and we don’t know where that text ends up. We have an approved tool for this, or I’ll find out by Thursday whether we can get one. Until then, use the score sheet with three lines per skill. That’s nearly the summary already.',
        docs: 'https://www.nyc.gov/site/dca/about/automated-employment-decision-tools.page',
      }),
      decision({
        id: 'hr-change',
        title: 'Announce a change people won’t like',
        minutes: 6,
        why: 'Office days go from two to three. The rule is decided. How it’s announced decides whether people trust the next message.',
        steps: [
          'Tell managers first, with answers to the ten hardest questions.',
          'Say what changes, for whom, when, why, and what isn’t decided yet. In that order.',
          'Don’t dress it up. If the reason is cost, say cost.',
          'Offer a way to ask for an exception, and say how those are decided. For health or disability, a change may be a legal right and not a favor.',
        ],
        example: `From March 1, teams work in the office three days a week, up from two.
Why: new colleagues told us they learn too slowly.
What’s open: which days. Your team decides by February 10.
Exceptions: health, care and distance. Ask Mia. You’ll hear back in 5 days.`,
        task: 'The CEO wants to announce it by email on Friday at 5 pm “to give people the weekend to digest it”. Your advice?',
        options: [
          [
            'Agree. An email is quick, and everybody gets the same words at the same time.',
            'People would spend the weekend angry and without answers. Managers would learn it with everyone else.',
          ],
          [
            'Tell managers on Tuesday, everyone on Wednesday morning, and answer questions live.',
            'Managers are ready, and people can ask right away. Rumors don’t get a weekend.',
          ],
          [
            'Let each manager explain it in their own words whenever it suits their team best.',
            'Teams would hear different versions at different times, and most would hear it as a rumor first.',
          ],
        ],
        correct: 1,
        hint: 'What will people want five minutes after they read it?',
        takeaway: 'Managers first, plain reasons, clear exceptions and a person to ask.',
        challenge: 'Someone asks in the meeting: “Is this a way to make people quit?” Answer.',
        model:
          'I’d say this only if it’s true: “No. If we wanted fewer people, we’d say so and do it properly. The reason is that new colleagues told us they learn too slowly when their team isn’t there. I know that it’s hard for some of you, especially with children or a long trip. That’s what the exceptions are for. We’ll look at it again in June and share whether it helped.” If I didn’t know, I’d say that and find out.',
      }),
      round({
        id: 'hr-round',
        title: 'Mock round: HR partner case',
        why: 'HR partner interviews use cases with missing information. They listen for fairness, judgment and how you work with leaders.',
        steps: [
          'Answer out loud. Ask for missing facts, then say what you’d do with the likely answer.',
          'Name whom you’d involve and what you’d write down.',
          'Mark only what you said. Cover at least half of each to pass.',
        ],
        example: 'Listen → facts → policy and law → options → decision → follow-up → fix the system',
        hint: 'Say early when you’d involve an employment lawyer.',
        takeaway: 'Be fair to the person, useful to the leader and honest with both. Then fix the cause.',
        task: 'A director says, “Sam isn’t performing. I want them gone by Friday.” Sam has been there for four years.',
        prompts: [
          {
            ask: 'What do you say to the director in that conversation?',
            minutes: 4,
            points: [
              'Asked for concrete examples and dates',
              'Asked what Sam has been told so far',
              'Slowed down the Friday deadline and explained why',
              'Asked about anything else going on, such as leave or a complaint',
            ],
            model:
              'I can hear that you’re frustrated, and I want to help you solve it. Friday won’t work. I need to understand a few things first. What exactly isn’t good enough, since when, and what have you told Sam? What did the last review say? Has Sam raised a concern lately? I’ll check on our side whether there was leave or a complaint. If we act without that, it’s unfair to Sam and risky for the company.',
          },
          {
            ask: 'It turns out that the last review was good and Sam has never heard any criticism. What now?',
            minutes: 4,
            points: [
              'Said that Sam must get clear feedback first',
              'Set goals, support and a fair time frame',
              'Coached the director for the talk',
              'Planned regular checks and written notes',
            ],
            model:
              'Then we start with honest feedback. I’d help the director prepare: two examples, what good looks like and what help Sam gets. We’d agree on goals for about eight weeks with a talk every week, and we’d take notes. I’d join the first meeting if that helps. Sam may improve. If not, the decision will be fair, and no one will be surprised.',
          },
          {
            ask: 'This is the third case like this from the same director in a year. What do you do?',
            minutes: 4,
            points: [
              'Named the pattern with facts',
              'Talked to the director directly and offered support',
              'Told the director’s manager if nothing changes',
              'Suggested a fix in the system, such as training or earlier checks',
            ],
            model:
              'I’d bring the pattern to the director first: three people in a year, each with a good review and no feedback before. I’d ask what makes those talks hard and offer coaching. I’d agree on regular feedback notes for the whole team. If it happens again, I’d involve the director’s manager. I’d also suggest a short training for all new managers, because it probably isn’t only this one.',
          },
        ],
      }),
    ],
  },
]
