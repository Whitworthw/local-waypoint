import { decision, round } from './workshop.js'

export default [
  {
    id: 'people',
    since: '3.1.0',
    title: 'Manager interviews',
    summary: 'Practice the hard cases: performance, hiring, conflict, delivery and writing.',
    milestone: 'Answer a full people-management round with real examples.',
    lessons: [
      decision({
        id: 'people-perf',
        title: 'Handle a performance problem early',
        minutes: 7,
        why: 'An engineer who used to be reliable has missed three deadlines in two months. Everyone on the team has noticed. Nobody has said anything to them.',
        steps: [
          'Talk soon and in private. Describe what you saw and what it caused, then ask what is going on. The reason may be health, workload, unclear goals or a lack of skill.',
          'Agree on clear expectations, the support you will give and dates when you will look at it together. Write it down and send it to them.',
          'Talk to HR early, and the same day if health or family care comes up. If things do not improve, follow your company’s process. The person should never be surprised by a formal step.',
        ],
        example:
          'Seen      three deadlines missed, help asked for after each one\nEffect    two teammates worked a weekend\nExpect    raise a risk two days before a date\nSupport   smaller tasks, pairing on Tuesdays\nReview    every Friday for four weeks',
        task: 'You had that talk and agreed on the plan above. Two of the four Friday reviews showed no progress. What do you do now?',
        options: [
          [
            'Give the plan another month, because you do not want to add any pressure.',
            'They still do not know how serious it is, and the team keeps carrying the work.',
          ],
          [
            'Say plainly that it is not enough, ask what got in the way and talk to HR.',
            'They hear the truth while there is still time to act on it, and the next step is fair.',
          ],
          [
            'Move their work to others for now and raise the topic at the next formal review.',
            'It hides the problem from the person who could fix it. The review will feel like a trap.',
          ],
        ],
        correct: 1,
        hint: 'What does the person need to know today?',
        takeaway: 'Be early, specific and kind. Then agree on what good looks like, with dates.',
        challenge: 'They tell you that a family member is very ill. What changes and what stays?',
        model:
          'I would thank them for telling me. I do not ask about the illness, only what they need from work. We talk about time off, fewer tasks or different hours, and I ask HR the same day what help is available. I keep it private. I tell the team that we are moving some work around, and nothing about the reason. What stays is honesty: we agree on what they can take on now and when we will talk again.',
      }),
      decision({
        id: 'people-exit',
        title: 'Let someone go with respect',
        minutes: 7,
        why: '“Tell me about someone you had to let go” is a common question for managers. The answer shows whether you are fair when it is hard.',
        steps: [
          'A formal plan names the gap, the help, the dates and what happens if it does not work. Mean it. Some people do get back on track.',
          'Decide with HR and your manager, based on what you wrote down. The person should have heard every concern before.',
          'Prepare the meeting with HR: who is there, what you say first, pay, access and the handover. Rules on notice and final pay differ by state and country. Keep it short, and do not argue about the past.',
        ],
        example:
          'Open   “We have decided to end your employment.\n        Today is your last day.”\nHR     pay, benefits, laptop\nThen   listen, answer, thank them for real contributions\nTeam   same day: “Robin has left the company.\n        I can’t share more. Here is who covers what.”',
        task: 'The formal plan has ended without enough progress, and the decision is made. How do you run the meeting?',
        options: [
          [
            'Start with their strengths and lead up to the news slowly and gently.',
            'They sense that something is wrong and have to wait for it. That is harder for both of you.',
          ],
          [
            'Ask what they think should happen, so that the decision feels shared.',
            'The decision has been made. Asking now gives false hope.',
          ],
          [
            'Say the decision in the first minute, then explain the next steps.',
            'It is clear and respectful, and it leaves time for their questions.',
          ],
        ],
        correct: 2,
        hint: 'What would you want to know first if you were sitting there?',
        takeaway: 'No surprises before, clear words on the day, privacy after.',
        challenge:
          'Answer the interview question in two minutes. If you have not done this, say so and explain how you would.',
        model:
          'An engineer on my team kept missing what we had agreed on. For three months we had weekly check-ins, smaller tasks and a mentor, and then a formal plan with HR. Some things improved, but others still had to redo the work. I told them in a short meeting with HR, said it clearly and answered their questions. That afternoon I told the team who would cover what, without giving reasons. I learned to talk about the first missed agreement. That time, I had waited six weeks.',
      }),
      decision({
        id: 'people-promo',
        title: 'Build a fair case for promotion',
        minutes: 6,
        why: 'Two engineers want to be promoted. One gives great demos. The other one keeps three teams unblocked, and hardly anyone sees it.',
        steps: [
          'Compare each person with the written expectations for the next level, not with each other.',
          'Collect evidence of repeated work at that level: decisions, results, how others got better. One heroic week is not a pattern.',
          'Ask people from other teams for feedback. Look for work that is easy to miss, such as reviews, mentoring and cleaning up.',
        ],
        example:
          'Expected at the next level\n  leads work across teams       API change, 3 teams, 2 quarters\n  raises the quality of others  review guide used by 11 people\nMissing\n  sets direction                one plan so far',
        task: 'The evidence for one expectation is thin. What do you tell the engineer?',
        options: [
          [
            '“You’re basically there. I’ll push for it, and then we’ll see what happens.”',
            'It sounds supportive and hides the gap. A rejection will come as a surprise.',
          ],
          [
            '“Others are ahead of you this time. Keep up the good work.”',
            'They cannot do anything with it. It also compares people instead of using the expectations.',
          ],
          [
            '“Two of three are strong. Let’s find work where you set the direction.”',
            'They know what is missing, and you help them get the chance.',
          ],
        ],
        correct: 2,
        hint: 'After which sentence do they know what to do next?',
        takeaway: 'Evidence, gap, opportunity. Repeat until the answer is obvious.',
        challenge: 'The committee says no. What do you say the same day?',
        model:
          'I have the result, and it is a no for this round. The committee saw strong evidence for your work across teams. They did not see enough where you set the direction. I agree that we only had one example. I should have found you that work earlier. Take some time. On Thursday, let’s look at two projects that would show it and pick one.',
      }),
      decision({
        id: 'people-hire',
        title: 'Plan a hire and keep your best people',
        minutes: 7,
        why: 'You may hire one person this year. In the same week, your strongest engineer tells you about an offer from another company.',
        steps: [
          'Start with the work that is missing, not with a title. Check whether training, a move inside the company or a stopped project would solve it.',
          'Write down what the new person should achieve in six months. Look beyond your own network, and ask every candidate the same core questions.',
          'Do not wait for an outside offer to talk about pay, growth and interesting work. Ask what would make people stay, and what would make them leave.',
        ],
        example:
          'Risk         only one person knows the payment service\nTry first    train Kim, two days a week until May\nStill open   nobody can lead the move to the new provider\nIn 6 months  the new hire leads that move, shares on-call',
        task: 'The engineer says, “I have an offer, and it pays 20% more.” What do you do first?',
        options: [
          [
            'Ask what made them start looking, and by when they have to answer.',
            'You learn whether it is about pay, growth or something else that you can really change.',
          ],
          [
            'Match the offer today, so that the question is settled right away.',
            'You may not be allowed to, and pay may not be the reason. It also teaches people to bring offers.',
          ],
          [
            'Remind them of what the company has done for them over the years.',
            'Guilt rarely keeps anyone, and you still do not know the reason.',
          ],
        ],
        correct: 0,
        hint: 'What do you not know yet?',
        takeaway: 'Hire for missing work. Keep people by asking early.',
        challenge:
          'They would stay if they could lead the payment work. Pay is fixed until April. What do you say?',
        model:
          'Let me say what I can promise and what I cannot. From Monday, you can lead the payment move, with time for it in the plan. I cannot change your pay today. I will make the case for April, and I will show you what I send. If it is turned down, you will hear it from me the same day. Is that enough for you to stay, or is something missing?',
      }),
      decision({
        id: 'people-debrief',
        title: 'Run a split hiring debrief',
        minutes: 6,
        why: 'Two interviewers say yes and two say no. The loudest voice is about to decide.',
        steps: [
          'Have everyone write their rating and evidence before they talk. Opinions shift once the first person speaks.',
          'Ask for what the candidate said or did. “Not a culture fit” and “great energy” are not evidence.',
          'Go back to the skills you agreed on. If the evidence for one is missing, say so. A short follow-up may be better than a guess.',
        ],
        example:
          'Coding    yes   solved it, tested two edge cases\nDesign    no    “didn’t seem senior”\nTeamwork  yes   described a conflict and what changed\nProduct   no    could not name a measure, twice',
        task: 'What do you do with the “no” in Design?',
        options: [
          [
            'Ask what they saw against the agreed criteria, then judge that.',
            'There may be real evidence behind it. Right now there is only an impression.',
          ],
          [
            'Drop it, since the interviewer gave no evidence in their notes.',
            'You might lose something important. Ask before you throw it out.',
          ],
          [
            'Count it as a no, because an interviewer’s instinct has value.',
            'Impressions are where bias hides. The candidate deserves a decision based on what they did.',
          ],
        ],
        correct: 0,
        hint: 'What is missing behind “didn’t seem senior”?',
        takeaway: 'Write first, then talk. Discuss evidence, not impressions.',
        challenge:
          'The team is exhausted and wants to hire this person “just to have someone.” What do you say?',
        model:
          'I know that you have been two people short since August. If we hire someone who struggles with this job, we will carry that work and also let that person down. The product answer worries me, because this role talks to customers every week. I suggest a 30-minute call on that one topic tomorrow. Meanwhile, I will move the reporting project to next quarter so that you can breathe.',
      }),
      decision({
        id: 'people-seniors',
        title: 'Break a deadlock between seniors',
        minutes: 6,
        why: 'Two senior engineers have argued about the data layer for three weeks. Both have good points. The project is standing still.',
        steps: [
          'Get them to write down the options with the same criteria. Ask each one to state the other’s best argument.',
          'Say who decides and by when. If it is easy to undo, decide quickly. If it is hard to undo, buy a little evidence first.',
          'After the decision, everyone supports it. Note what would make you open it again.',
        ],
        example:
          'Criteria   works offline, time to first release, who maintains it\nOption A   faster start, weak offline support\nOption B   slower start, solid offline support\nFact       38% of users work with a poor connection',
        task: 'What do you do on Monday?',
        options: [
          [
            'Give them another week, since they need to agree on their own.',
            'Three weeks did not do it. More time without a method will not either.',
          ],
          [
            'Pick the option of the more experienced one and move on.',
            'It ends the argument without testing the reasons. The other one learns that seniority wins.',
          ],
          [
            'Set the criteria with them, name who decides and set Wednesday as the date.',
            'They shape the decision and it has an end. The offline fact can now count for something.',
          ],
        ],
        correct: 2,
        hint: 'What has been missing for three weeks?',
        takeaway: 'Shared criteria, one person who decides, one date.',
        challenge:
          'The engineer whose option lost keeps criticizing the decision in public. What do you do?',
        model:
          'I would talk to them alone. First I ask whether there is new information, because then we should look at it. If there is none, I say that I value the debate before a decision, and that afterward the team needs their support, mainly because others look up to them. I ask them to own the review date in six weeks, when we check whether the decision has held up.',
      }),
      decision({
        id: 'people-oncall',
        title: 'Fix an on-call rotation that burns people out',
        minutes: 6,
        why: 'Four people share the on-call duty. Last month they were woken up 31 times. One of them has started to look for another job.',
        steps: [
          'Reduce the load this week: let people rest after a night call, pause low-value alerts and share the duty with others who can help.',
          'Sort the pages by cause. Usually, a few causes create most of them. An alert that needs no action should not wake anyone.',
          'Reserve time to fix the top causes, and make that time visible in the plan. Watch the number of pages per week.',
        ],
        example:
          '31 pages last month\n  18  disk warning, clears itself within 10 minutes\n   9  import job fails, restarted by hand\n   4  real outages',
        task: 'What is the best plan for the next two weeks?',
        options: [
          [
            'Hire two more people so that the same load is shared by six instead of four.',
            'It takes months, and the same pages will wake more people.',
          ],
          [
            'Page for the disk only after 15 minutes, and fix the import job’s restart.',
            'It could have prevented up to 27 of the 31 pages. A disk that really fills up still wakes someone.',
          ],
          [
            'Pay a bonus for each page to thank the four people who are affected by it.',
            'Fair pay for on-call matters. It does not give anyone their sleep back.',
          ],
        ],
        correct: 1,
        hint: 'Which pages needed a person in the middle of the night?',
        takeaway: 'Every page should need a person. Fix the cause or change the alert.',
        challenge: 'Your product partner says there is no room for this in the plan. How do you respond?',
        model:
          'We already pay for it. The person who was woken up at 3 a.m. gets little done the next day, and that happened on 14 days last month. If one of the four leaves, we lose months. I am asking for two people for two weeks. In return, the import becomes reliable. Your customers have complained about it too. I will show you the page count each Friday.',
      }),
      decision({
        id: 'people-remote',
        title: 'Include everyone on a spread-out team',
        minutes: 6,
        why: 'Five people share an office in San Jose. Three work from Denver, Toronto and Lisbon. Decisions keep happening at lunch.',
        steps: [
          'Find out where decisions happen and who is missing. Look at who speaks, who gets the visible work and who hears about things late.',
          'Write decisions down where everyone can find them, with the reason and a time to object. Keep meetings for topics that need a conversation.',
          'Share the inconvenient meeting times and the thankless tasks. Give people credit by name.',
        ],
        example:
          'Noticed    the last four design decisions were made in the office\nChange     proposals in writing, open for two days\nMeetings   between 8 and 10 a.m. Pacific, everyone on their own screen\nCheck      who led a project in the last six months?',
        task: 'The engineer in Lisbon has not said anything in three meetings. What is the best next step?',
        options: [
          [
            'Call on them in the next meeting, so that they finally get to speak.',
            'It can feel like a test in front of others, and you still do not know the reason.',
          ],
          [
            'Ask in a 1:1 how the meetings work for them, then change one thing.',
            'It may be the time, the pace or the format. You act on what they tell you.',
          ],
          [
            'Leave it, because some people are quiet and their work is very good.',
            'They may be fine. You will not know until you ask, and the team may be missing their ideas.',
          ],
        ],
        correct: 1,
        hint: 'What could be the reason, apart from being quiet?',
        takeaway: 'Write it down, share the inconvenience and notice who is missing.',
        challenge: 'An interviewer asks how you build an inclusive team. Answer with something you did.',
        model:
          'I counted who had led projects in the last year. Four of five leads sat in the office, although the others were just as experienced. I had given the work to whoever was in the room. Since then, I post every project with a short description, and people can say that they want to lead it. In the next six months, two of four leads worked remotely. Twice a year, I also ask each person what makes it harder to do good work here.',
      }),
      decision({
        id: 'people-layoff',
        title: 'Lead a team through a layoff',
        minutes: 7,
        why: 'Two of the nine people on your team were laid off this morning. The other seven are sad, angry and wondering who is next.',
        steps: [
          'Ask HR what you may share, then meet the team the same day. Say what happened, what you know and what you don’t. Never promise that it is over unless you are certain.',
          'Cut the plan on purpose. Seven people cannot carry the work of nine. Say which projects stop.',
          'Talk to each person that week. Stay in touch with the people who left, and help them in the ways your company allows.',
        ],
        example:
          'Know         two roles ended today\nDon’t know   whether there will be more\nStops        the reporting project, until at least April\nNext         a 1:1 with each of you by Thursday',
        task: 'Someone asks, “Will there be more layoffs?” You don’t know. What do you say?',
        options: [
          [
            '“No, this was the only round. Let’s all try to get back to our work now.”',
            'If you are wrong, nobody will believe the next thing you say.',
          ],
          [
            '“I don’t know. When there is something I can share, I’ll tell you right away.”',
            'It is honest about what you know and about the limits of what you can share.',
          ],
          [
            '“I’m not allowed to talk about any of that, so please stop asking me.”',
            'It ends the conversation and sounds as if you were hiding something.',
          ],
        ],
        correct: 1,
        hint: 'Which answer is still true in three months?',
        takeaway: 'Tell the truth, cut the work and look after people.',
        challenge: 'Your director expects the same plan from seven people. What do you say?',
        model:
          'We planned five projects for nine people. With seven, and a week of handover, we can finish three of them well. I suggest that we keep checkout, the import and the audit, and stop reports and the redesign until April. If reports matter more than the audit, we can swap them, but we cannot add them. I would like to tell the team by Thursday, because uncertainty costs us more than a smaller plan.',
      }),
      decision({
        id: 'people-rescue',
        title: 'Rescue a late project',
        minutes: 7,
        why: 'You take over a project that is “90% done” for the third month in a row. The launch date has been announced.',
        steps: [
          'Find out what is true. Ask each person what is left and what they are unsure about. Look at working software, not at percentages.',
          'Choose which one gives way: scope, date or people. New people slow a late project at first, because others have to help them get started.',
          'Tell the people who depend on it early. Give a new plan with confidence levels, and then report every week in the same format.',
        ],
        example:
          'Reported   90% done\nWorks      sign-in, search\nPartly     payment (happy path only)\nMissing    refunds, data import, accessibility check\nDate       in 5 weeks, announced to customers',
        task: 'After three days, you know this. What do you recommend?',
        options: [
          [
            'Launch on the date with search and payment, and add import later.',
            'It is a clear first step, if payment errors and the accessibility check are finished and refunds are handled by hand.',
          ],
          [
            'Add four engineers so that everything is ready for the date.',
            'The team would spend much of the five weeks explaining the system to them.',
          ],
          [
            'Keep the plan and ask the whole team to work weekends until the date.',
            'Tired people make mistakes in payment code. The amount of missing work suggests that it would not be enough anyway.',
          ],
        ],
        correct: 0,
        hint: 'Which plan matches what already works?',
        takeaway: 'Look at what works, cut to a useful core and tell people early.',
        challenge: 'Write the message to your director.',
        model:
          'The full scope will not be ready on March 3. I looked at the working product with the team: sign-in and search work, payment covers only the simple case, and refunds and import have not been started. I recommend that we launch on March 3 for new customers, without import. We finish payment errors and the accessibility check first, and support handles refunds by hand until April. I am 80% sure of that plan. Existing customers would follow in April. I need your decision by Thursday, since sales has to tell 12 accounts.',
      }),
      decision({
        id: 'people-metrics',
        title: 'Measure delivery without games',
        minutes: 6,
        why: 'A director wants a chart that ranks engineers by pull requests per week. You can predict what will happen: more pull requests, all of them tiny.',
        steps: [
          'Once a number becomes a target, people work on the number. Use measures to ask questions about the system, not to rank people.',
          'Look at the flow of work: how long a change takes, how often you release, how many releases cause a problem and how quickly you recover.',
          'Add what customers get and how the team feels. A fast team that builds the wrong thing is not successful.',
        ],
        example:
          'Change to release   6 days, of which 4 wait for review\nReleases with trouble   4%\nTeam survey   “I wait for others too often”',
        task: 'What do these numbers suggest?',
        options: [
          [
            'Ask each engineer to finish two more pull requests a week.',
            'The changes are waiting for review. More of them would make the line longer.',
          ],
          [
            'Relax the testing rules, because only 4% of the releases cause trouble.',
            'Testing may be the reason for the 4%. It is also not where the time goes.',
          ],
          [
            'Agree on how fast reviews happen, then check the waiting time.',
            'Four of six days are spent waiting, and the survey says the same.',
          ],
        ],
        correct: 2,
        hint: 'Where do changes spend most of their time?',
        takeaway: 'Measure the system, talk about the cause and leave rankings out of it.',
        challenge: 'How do you answer the director who wants the ranking?',
        model:
          'I understand that you want to know whether the team is productive. A count of pull requests will not tell you, and it would push people away from reviews and hard problems. I can show you how long changes take, what we delivered for customers and where we are stuck. Right now that is reviews, and here is our plan. If you are worried about one person, let’s talk about that directly.',
        docs: 'https://dora.dev/guides/dora-metrics/',
      }),
      decision({
        id: 'people-write',
        title: 'Write for a decision',
        minutes: 8,
        why: 'Some companies ask management candidates for a written answer. Many work with short documents every day. Clear writing shows clear thinking.',
        steps: [
          'Start with the decision you need or the result you had. A busy reader may stop after the first paragraph.',
          'Use facts with dates and numbers. Replace “significant delays” with “11 of 40 orders were late.”',
          'Give the options you rejected and why. Then cut every sentence that does not help the reader to decide.',
        ],
        example:
          'Before  Over the past months, the team has been exploring\n        various approaches to improve reliability.\n\nAfter   I’m asking for two engineers until March to\n        replace the import job. It caused 9 of our 13 outages this year.',
        task: 'Which opening is strongest for a one-page proposal?',
        options: [
          [
            '“This document gives an overview of the history of our import system.”',
            'The reader does not know what you want. History can come later, if it is needed.',
          ],
          [
            '“We should stop building reports by hand. It costs 30 hours a week.”',
            'It has a clear position and a number that shows why it matters.',
          ],
          [
            '“As everyone knows, reporting has been a big pain point for a while.”',
            'It is vague, and someone new to the topic does not know it.',
          ],
        ],
        correct: 1,
        hint: 'After which first sentence could a reader already start to decide?',
        takeaway: 'Decision first, facts second, history last, if at all.',
        challenge: 'Take 20 minutes. Write one page about the hardest decision you made as a lead.',
        model:
          'A good page has: the decision in the first two sentences, the situation with two or three numbers, the options and why you rejected them, who disagreed and what you learned from them, the result with a date, and what you would do differently. Read it out loud once. Remove words such as “very,” “significant” and “leverage.” Check that you say what you did yourself.',
      }),
      round({
        id: 'people-round',
        title: 'Mock round: managing people',
        why: 'Every management loop has at least one round about people. Interviewers look for real situations, fair treatment and what you learned.',
        steps: [
          'Use your own examples. Leave out names and private details. If you have not managed yet, use a time when you led without the title.',
          'Set the timer, answer out loud, then mark what you covered.',
          'You pass with at least half of the points in every answer.',
        ],
        example:
          'Situation in two sentences → what you did, step by step → result → what you would change\n\nMost of the time belongs to what you did.',
        task: 'You are interviewing for a role that leads eight engineers.',
        prompts: [
          {
            ask: 'Why do you want to manage people?',
            minutes: 2,
            points: [
              'Gave a reason that is about people and results, not status',
              'Backed it up with something you have done',
              'Said what you give up, such as time for code',
              'Connected it to this team',
            ],
            model:
              'I like it when a group does something that none of us could do alone. Last year I led our checkout project without the title. The best moment was when a junior engineer ran the release and I had nothing to do. I know that I will write much less code, and some days I will miss it. Your team has doubled in a year. Helping people find their place in a growing team is the work I want to do.',
          },
          {
            ask: 'Tell me about someone on your team who was struggling. What did you do?',
            minutes: 5,
            points: [
              'Described the behavior and its effect without judging the person',
              'Asked for the cause before choosing a solution',
              'Set expectations, support and dates',
              'Told the outcome honestly, even if it was not a happy one',
              'Protected the person’s privacy',
            ],
            model:
              'I’ll leave out some details to protect the person. An experienced engineer had stopped finishing work, and others covered for them. In our next 1:1, I described two examples and asked what had changed. They had moved from a familiar system to one they did not understand, and felt embarrassed to ask. We agreed on smaller tasks, two hours of pairing a week and a check every Friday. After six weeks they delivered on their own. I should have asked in week two, not in week six.',
          },
          {
            ask: 'How do you help a strong engineer grow?',
            minutes: 4,
            points: [
              'Asked what the person wants',
              'Matched work to the next step instead of only giving advice',
              'Gave cover and feedback while they tried',
              'Named how you noticed the growth',
            ],
            model:
              'I ask where they would like to be in two years. One engineer wanted to lead technical work without managing people. I gave her the decision on our API format, with three teams involved. I helped her prepare the first meeting, stayed quiet in it and gave her feedback the same day. By the third project, other teams went to her directly. That was the sign for me, and it became the core of her promotion case.',
          },
          {
            ask: 'Tell me about a hiring decision you got wrong.',
            minutes: 4,
            points: [
              'Chose a real mistake and owned it',
              'Explained which signal was missed or overvalued',
              'Described how the person was treated fairly',
              'Changed the process afterward',
            ],
            model:
              'I hired someone who was brilliant in the coding rounds. In the debrief, one interviewer noted that they had ignored two hints. I waved that away. On the team, they rejected most of the feedback they got. I coached them for three months with clear examples, and it got better, but not enough. With HR, we agreed on a move to a role with more independent work, and I told the new manager openly what we had worked on. Since then, every loop has an exercise on taking feedback, and we discuss each written concern.',
          },
          {
            ask: 'Your best engineer and your product manager are no longer talking to each other. What do you do?',
            minutes: 4,
            points: [
              'Listened to both of them separately first',
              'Looked for the disagreement behind the tension',
              'Brought them together with a clear topic',
              'Agreed on how they will work from now on, and checked back',
            ],
            model:
              'I would talk to each of them within a day or two and ask what happened and what they need. Often it is about something concrete, such as scope changing late without a word. I would check that with recent examples. Then the three of us meet for 45 minutes on that one topic. They agree on something small, for example that changes after Wednesday are discussed in person. I ask both of them two weeks later whether it works.',
          },
          {
            ask: 'What would your first 30 days with this team look like?',
            minutes: 4,
            points: [
              'Planned to listen before changing things',
              'Talked to partners outside the team as well',
              'Looked at real work, such as incidents or releases',
              'Named one early improvement and how to choose it',
            ],
            model:
              'In the first two weeks, I meet each person for an hour with the same four questions: what goes well, what slows you down, what should I not change, and what would you do in my place? I talk to product, design and support too. I read the last three incident reports and follow one change to production. Then I share what I heard with the team, and we pick one annoyance to fix by day 30.',
          },
        ],
        hint: 'Pick a real moment, then say what you did next. If you say “we” three times in a row, stop and say what you did.',
        takeaway: 'Real people, clear actions, honest endings.',
      }),
    ],
  },
]
