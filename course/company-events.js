// Workplace situations for Runway. Each one is a problem that real teams run into.
// options: [label, what happened, grade 0–2, effects, later?]. later: [weeks, message, effects].
// Effects: cash in dollars, users in percent, everything else in points.
const e = (id, area, who, title, text, lesson, principle, options, when) => ({
  id,
  area,
  who,
  title,
  text,
  lesson,
  principle,
  options: options.map(([label, outcome, grade, effects, later]) => ({
    label,
    outcome,
    grade,
    effects,
    later: later && { weeks: later[0], text: later[1], effects: later[2] },
  })),
  when,
})
const team = (n) => (g) => g.team.length >= n
const users = (n) => (g) => g.users >= n
export const areas = {
  people: 'People',
  planning: 'Planning',
  operations: 'Operations',
  product: 'Product',
  money: 'Money',
}
export const events = [
  // People
  e('quiet', 'people', 'A teammate', 'Someone went quiet', '{name} used to speak up in every meeting. For two weeks, there’s been almost nothing. The work is fine so far.', 'lead-one-on-one', 'Notice changes early, and ask in private before you guess.', [
    ['Ask in your weekly talk how things are going', '{name} was close to burning out and hadn’t told anyone. You move one project together.', 2, { morale: 6, energy: 8 }],
    ['Wait. The work is still fine', 'Nobody asked. {name} starts to look at job ads.', 0, { morale: -3 }, [4, '{name} seems checked out. Two weeks of work had to be redone.', { morale: -6, progress: -12 }]],
    ['Bring it up in the team meeting', '{name} turns red and says that everything’s fine. The others look at the table.', 0, { morale: -6 }],
  ], team(3)),
  e('friend', 'people', 'A friend', 'A friend wants the job', 'An old friend applies. Fun, loyal, and not quite what the role needs. Two others also applied.', 'hr-structured', 'Same questions, same scale for everyone, including friends.', [
    ['Same interview for all three, and someone else scores your friend', 'Your friend comes second and thanks you for a fair answer. The hire is strong.', 2, { morale: 3, rep: 2, skill: 1 }],
    ['Hire the friend. Trust is worth more than skill', 'It’s fun for two weeks. Then the others start doing the hard parts.', 0, { morale: -4 }, [5, 'You need to talk to your friend about their work. It’s as awkward as it sounds.', { morale: -5, quality: -4 }]],
    ['Tell your friend no right away, without an interview', 'It’s quick, but your friend may have been the best. Now you won’t know.', 1, {}],
  ], team(2)),
  e('raise', 'people', 'A teammate', 'A counteroffer', '{name} has an offer that pays 20% more. “I’d rather stay. Can you match it?”', 'people-exit', 'Find out what’s behind the offer, and check that pay is fair for all.', [
    ['Ask what else matters, check the pay of the whole team, then answer tomorrow', 'It’s partly money and partly boredom. You raise the pay by 10% and offer the lead of the next release.', 2, { cash: -4000, morale: 6 }],
    ['Match it at once', '{name} stays. Three weeks later, everyone knows the number.', 1, { cash: -7000, morale: -2 }, [4, 'Two others ask for the same raise. “We heard that you match.”', { cash: -6000, morale: -3 }]],
    ['“If you want to go, go.”', '{name} leaves on Friday and takes a lot of knowledge along.', 0, { morale: -8, progress: -15, quality: -4 }],
  ], team(3)),
  e('conflict', 'people', 'Two teammates', 'Two people stop talking', 'A designer and an engineer disagree about a screen. Now they only write to each other through you.', 'lead-align', 'Bring people together around the goal, not around who’s right.', [
    ['Meet with both, name the goal and agree on a test', 'They argue for 20 minutes and then sketch a third idea together.', 2, { morale: 5, quality: 4 }],
    ['Decide it yourself and move on', 'It’s decided. They still don’t talk.', 1, { progress: 4, morale: -3 }],
    ['Keep passing on messages. They’re adults', 'You’ve got a new full-time job as a messenger.', 0, { morale: -5, progress: -8 }],
  ], team(3)),
  e('credit', 'people', 'A teammate', 'The wrong name on the slide', 'An investor praises your idea for the new start screen. It was {name}’s idea.', 'lead-feedback', 'Give credit in public, with the name and what they did.', [
    ['“That was {name}. They tested four versions.”', '{name} hears about it and brings you two more ideas the next day.', 2, { morale: 6, rep: 1 }],
    ['Say thanks and tell {name} later', 'Better than nothing. {name} would have liked to hear it in the room.', 1, { morale: 1 }],
    ['Say thanks', 'Word gets around. Ideas get rarer.', 0, { morale: -5 }],
  ], team(2)),
  e('newhire', 'people', 'A new colleague', 'First week, no laptop', 'Your new colleague starts today. There’s no laptop, no account and no plan.', 'hr-onboard', 'Onboarding starts before day one, and the first week needs a real task.', [
    ['Say sorry, pair them with a buddy and write a plan for the first week together', 'By Friday they’ve shipped a small fix and written the setup guide that you were missing.', 2, { morale: 4, progress: 5 }],
    ['Give them the documents to read until it’s sorted out', 'They read for four days and wonder if they made a mistake.', 0, { morale: -3 }, [3, 'Your new colleague still asks who decides what. Nobody told them.', { progress: -8 }]],
    ['Lend them your own laptop and work from your phone', 'Kind, but now two people are half as fast.', 1, { morale: 2, progress: -5 }],
  ], team(3)),
  e('comment', 'people', 'A teammate', '“Please don’t tell anyone”', 'Someone tells you that a colleague keeps making comments about their body. They ask you to do nothing.', 'hr-complaint', 'Listen, don’t promise secrecy, and start the proper process.', [
    ['Thank them, explain what you must do and bring in outside HR help today', 'It’s hard, and it’s handled fairly. The comments stop. People learn that speaking up works.', 2, { cash: -2500, morale: 4 }],
    ['Respect the wish and do nothing', 'You knew about it, and it went on.', 0, { morale: -4 }, [5, 'A second person reports the same thing. “We heard that you already knew.”', { morale: -12, rep: -6 }]],
    ['Have a quick word with the colleague yourself', 'Now they know who talked. That’s exactly what the person was afraid of.', 0, { morale: -8 }],
  ], team(4)),
  e('perf', 'people', 'A teammate', 'Not good enough', '{name}’s work comes back with mistakes for the third time. The others quietly fix it.', 'people-perf', 'Be clear early: examples, what good looks like, help and a date.', [
    ['Show two examples, agree on what good looks like and meet weekly', 'Nobody had ever told {name}. After four weeks, the mistakes are rare.', 2, { quality: 6, morale: 3 }],
    ['Give {name} easier tasks and say nothing', 'The others get the hard work and the resentment.', 0, { morale: -6 }],
    ['Fire {name} today', 'It’s a shock. Everyone wonders who’s next.', 0, { morale: -10, progress: -10 }],
  ], team(4)),
  e('crunch', 'people', 'Your team', 'Weekend work?', 'The release is a week behind. Someone asks, “Do you need us this weekend?”', 'lead-prioritize', 'When time is short, cut scope before you cut sleep.', [
    ['No. Look for a part that can ship later', 'You drop the export button. Nobody notices for a month.', 2, { progress: 10, morale: 4 }],
    ['Yes, just this once, and Monday off', 'It works. People are tired, but you keep your word.', 1, { progress: 14, energy: -12, morale: -1 }],
    ['Yes, until it’s done', 'Three weekends later, there are more bugs than features.', 0, { progress: 18, energy: -30, morale: -10, debt: 10 }],
  ], team(3)),
  e('remote', 'people', 'A teammate', 'Moving away', '{name} wants to move to another time zone, five hours away, and keep the job.', 'people-remote', 'Agree on shared hours and write decisions down.', [
    ['Try it for three months with three shared hours a day', 'You start to write decisions down. It helps everybody, also those in the office.', 2, { morale: 5, quality: 2 }],
    ['Yes, no rules needed', 'Questions wait overnight. So do answers.', 1, { morale: 3, progress: -8 }],
    ['No. We’re an office company', '{name} finds a job that says yes.', 0, { morale: -6, progress: -8 }],
  ], team(4)),
  e('manager', 'people', 'Your best engineer', 'Reward or trap?', 'Your best engineer has been great for a year. Someone says, “Make them the manager!”', 'people-seniors', 'Managing is a different job, not a prize. Ask what the person wants.', [
    ['Ask what they want, and offer a trial or a senior expert role', 'They want to stay an expert. You find a title and pay that fit.', 2, { cash: -2000, morale: 6, quality: 3 }],
    ['Promote them. They’ve earned it', 'They’re in meetings all day and miss their old work. So do you.', 0, { progress: -12, morale: -3 }],
    ['Say that you’ll think about it next year', 'An honest delay is OK, if you really come back to it.', 1, { morale: -2 }],
  ], team(5)),
  // Planning
  e('scope', 'planning', 'A teammate', 'One small thing', '“While we’re at it, could we also add chat? It’s only a small thing.”', 'field-boundaries', 'Every addition is a trade. Ask what comes out.', [
    ['Ask what it replaces, and put it on the list for the next release', 'It turns out that three customers want it. Eleven want faster loading.', 2, { quality: 2 }],
    ['Sure, it’s small', 'It isn’t small.', 0, { progress: -20, debt: 5 }],
    ['No new ideas until the release', 'It protects the date. Next time, people keep good ideas to themselves.', 1, { morale: -3, progress: 3 }],
  ]),
  e('date', 'planning', 'An investor', '“When will it be done?”', 'An investor wants a date for the big release. Your team says between six and ten weeks.', 'plan-status', 'Give a range and the reason. A single date sounds like a promise.', [
    ['“Six to ten weeks. In two weeks I’ll know more, and I’ll tell you.”', 'They nod. Honest answers are rare.', 2, { rep: 3 }],
    ['“Six weeks.”', 'It sounds great today.', 0, { rep: 2 }, [6, 'It’s week six and nothing is ready. The investor had already told others.', { rep: -8, morale: -4 }]],
    ['“Twelve weeks, to be safe.”', 'They ask why everyone else is faster.', 1, { rep: -2 }],
  ]),
  e('green', 'planning', 'A teammate', 'Green, green, red', 'A project has been “on track” for five weeks. Today you hear that it’s a month late.', 'plan-status', 'Make bad news safe and early, or you’ll get it late.', [
    ['Thank them for telling you, then ask to see finished pieces every week', 'Next month, the first warning comes three weeks early.', 2, { morale: 2, progress: 6 }],
    ['Ask who’s responsible for the false reports', 'You get a name, and never again an honest yellow.', 0, { morale: -7 }],
    ['Do the reports yourself from now on', 'They’re accurate, and you’ve got no time left.', 1, { progress: -6 }],
  ], team(3)),
  e('two', 'planning', 'Sales and engineering', 'Both can’t come first', 'Sales wants an import tool for a big customer. Engineering wants to repair the login. There’s time for one.', 'strategy-capacity', 'Compare what each one costs if it waits.', [
    ['Ask what happens if each one waits a month, then choose', 'The login fails for 1 in 50 people every day. It goes first, and the customer gets a date.', 2, { quality: 6, users: 2, rep: 1 }],
    ['Start both at half speed', 'Eight weeks later, both are half done.', 0, { progress: -15, morale: -4 }],
    ['The big customer first. Money talks', 'They sign. Others keep failing to sign in.', 1, { cash: 8000, quality: -5, users: -3 }],
  ], users(200)),
  e('estimate', 'planning', 'A teammate', 'Only two days', '“That’s two days,” says {name}. The last three “two days” took two weeks.', 'plan-break', 'Plan with what happened last time, and cut the work into pieces.', [
    ['Look at the last three together and split the work into pieces', 'There’s testing, review and a surprise with the data. You plan for eight days and finish in seven.', 2, { progress: 8 }],
    ['Plan for two days', 'It takes two weeks.', 0, { progress: -12 }],
    ['Triple every estimate without telling anyone', 'The plan fits better. When people find out, they feel tricked.', 1, { morale: -4 }],
  ], team(2)),
  e('meeting', 'planning', 'Your calendar', 'Meeting day', 'Everyone has 14 hours of meetings this week. The most common comment: “This could have been a message.”', 'start-remote', 'A meeting needs a decision or a discussion. For updates, write.', [
    ['Move updates to one written note and keep the meetings that decide something', 'Everyone gets a free morning back.', 2, { progress: 12, morale: 5 }],
    ['Cancel all meetings', 'It’s heaven for a week. Then two people build the same thing.', 1, { progress: 5, morale: 1, debt: 4 }],
    ['Add a meeting to talk about the meetings', 'It takes an hour, and there’s a follow-up.', 0, { progress: -6, morale: -4 }],
  ], team(4)),
  e('depend', 'planning', 'A partner', 'The partner is late', 'Your release needs a partner’s payment service. They said “soon” three times.', 'plan-depend', 'A promise needs a name and a date. Have a plan B before you need it.', [
    ['Ask for a name, a date and an early version, and prepare another service', 'They miss the date again. You switch in two days.', 2, { cash: -1500, progress: 5 }],
    ['Trust them. They said soon', 'Soon is a long time.', 0, { progress: -18 }],
    ['Build your own payment service', 'It works a little. Payments are harder than they look.', 0, { progress: -25, debt: 12 }],
  ]),
  e('priority', 'planning', 'Your list', '84 ideas', 'The list of ideas has 84 entries. Everyone has a favorite.', 'plan-goal', 'Choose by the goal. A list without a goal is a wish list.', [
    ['Pick the goal for the quarter, keep the five ideas that move it most', '79 ideas go into a drawer. It feels surprisingly good.', 2, { progress: 10, morale: 3 }],
    ['Let everyone vote', 'The most popular idea wins, which is a darker dark mode.', 1, { morale: 3 }],
    ['Start with the easiest ones', 'You finish nine things that nobody asked for.', 0, { progress: -6, debt: 3 }],
  ]),
  // Operations
  e('outage', 'operations', 'Support', 'Nothing works', 'The app has been down for ten minutes. Six people talk at the same time. The last release was an hour ago.', 'ops-incident', 'One person leads. Restore first, find the cause later.', [
    ['You lead, one person rolls back, one writes to customers', 'It’s back after 14 minutes. Customers thank you for the clear messages.', 2, { rep: 1, users: -1 }],
    ['Everyone looks for the cause', 'You find it after two hours. It was the release from an hour ago.', 0, { rep: -8, users: -7, morale: -3 }],
    ['Keep quiet and hope that few people notice', 'They notice.', 0, { rep: -12, users: -5 }],
  ], users(150)),
  e('blame', 'operations', 'Your team', 'Who did it?', 'After the outage: {name} deleted the wrong table. Everyone knows. {name} looks at the floor.', 'ops-postmortem', 'Ask how the mistake was possible, not who made it.', [
    ['Review it without blame and add a safety check', 'It turns out that test and live look the same. You paint the live one red.', 2, { quality: 8, morale: 5 }],
    ['Tell {name} to be more careful', '{name} is careful. The next person isn’t.', 0, { morale: -5 }, [6, 'It happened again, with someone else and the same table.', { rep: -6, users: -4 }]],
    ['Take away everyone’s access except yours', 'It’s safe, and every small thing now waits for you.', 1, { progress: -14, quality: 3 }],
  ], (g) => team(3)(g) && g.seen.includes('outage')),
  e('backup', 'operations', 'A blog post', 'Have you tested it?', 'You read about a company that lost everything. They had backups. They had never tried to restore one.', 'ops-runbook', 'A backup that you haven’t restored is only a hope.', [
    ['Try a restore this week and write down the steps', 'The first try fails, because a password is missing. Good that you know now.', 2, { quality: 5, progress: -3 }],
    ['Check that the backups run every night', 'They do. Whether they can be read is another question.', 1, { quality: 1 }],
    ['Ours are fine', 'Probably.', 0, {}, [9, 'A disk fails. The backup can’t be read. You lose three days of customer data.', { rep: -12, users: -10 }]],
  ], users(100)),
  e('support', 'operations', 'Support', '300 open questions', 'Support is buried. Half of the questions are “How do I reset my password?”', 'ops-toil', 'Remove the reason before you add people.', [
    ['Build a reset page and answer the oldest questions first', 'The pile is gone in two weeks and doesn’t come back.', 2, { rep: 6, users: 3, progress: -4 }],
    ['Hire two more people for support', 'It works, and costs you every month.', 1, { cash: -9000, rep: 4 }],
    ['Send an automatic “We’re working on it”', 'Now there are 300 questions and 300 angry replies.', 0, { rep: -8, users: -4 }],
  ], users(400)),
  e('manual', 'operations', 'A teammate', 'Copy, paste, repeat', '{name} spends every Friday copying numbers into slides. Nobody has ever asked a question about them.', 'ops-toil', 'Stop, simplify, automate. In that order.', [
    ['Stop sending it for two weeks and see who asks', 'One person asks, for one number. You put it on the team page.', 2, { progress: 9, morale: 5 }],
    ['Automate it', 'It takes four days. The slides are now made by a script, for nobody.', 1, { progress: -4, morale: 2 }],
    ['It’s only one day', '52 days a year, to be exact.', 0, { morale: -4 }],
  ], team(3)),
  e('security', 'operations', 'A stranger', 'A polite email', '“I can open other people’s invoices by changing a number in the address. I haven’t told anyone.”', 'api-secrets', 'Take reports seriously, fix it at once and tell those affected.', [
    ['Thank them, fix it today, check the logs and tell those affected', 'Two people were affected. They’re glad to hear it from you.', 2, { quality: 6, rep: 2, progress: -6 }],
    ['Fix it quietly', 'It’s fixed. If it ever comes out, you’ll have to explain the silence.', 1, { quality: 5 }, [7, 'A newspaper asks why you never told anyone about the leak.', { rep: -10, users: -5 }]],
    ['Threaten to call a lawyer', 'They publish it the next morning.', 0, { rep: -15, users: -10 }],
  ], users(150)),
  e('vendor', 'operations', 'A supplier', 'Price goes up', 'Your hosting costs double next month. Moving away would take six weeks.', 'strategy-vendor', 'Know your way out before you need it.', [
    ['Ask for a year at a middle price, and prepare a move', 'They offer 30% more instead of 100%. You keep the plan B in a drawer.', 2, { cash: -3000 }],
    ['Pay. There’s no time for this', 'It’s simple and expensive.', 1, { cash: -9000 }],
    ['Move everything this weekend', 'It takes three weekends and one outage.', 0, { progress: -15, rep: -6, energy: -12 }],
  ], users(200)),
  e('tests', 'operations', 'A teammate', 'Red again', 'The tests fail at random. People press “run again” until they’re green.', 'test-flaky', 'A test that nobody trusts protects nobody.', [
    ['Fix or remove the five worst ones this week', 'Green means green again.', 2, { quality: 8, progress: -3, debt: -6 }],
    ['Run each test three times automatically', 'It’s green more often and much slower.', 1, { progress: -4 }],
    ['Turn the tests off until after the release', 'You’re faster, straight into the wall.', 0, { progress: 6, quality: -10, debt: 8 }],
  ], team(2)),
  e('process', 'operations', 'Customers', 'Four days for a refund', 'Refunds take four days. Three and a half of them are waiting for your OK.', 'ops-process', 'Find the pile. This time, it’s on your desk.', [
    ['Let support approve anything under $50', 'Most refunds are done in an hour. Abuse stays below 1%.', 2, { rep: 6, progress: 3 }],
    ['Approve them every evening', 'It’s down to a day. Your evenings are gone.', 1, { rep: 3 }],
    ['Ask customers to be patient', 'They’re patient, with another company.', 0, { rep: -7, users: -4 }],
  ], users(250)),
  // Product
  e('loud', 'product', 'A big customer', 'The loudest customer', 'Your biggest customer demands a feature that only they would use. “Or we leave.”', 'case-push', 'Look for the need behind the demand, then decide with numbers.', [
    ['Ask what they want to achieve and offer an export instead', 'They wanted a monthly report. The export does it, and others like it too.', 2, { rep: 3, users: 2 }],
    ['Build it. They’re 20% of the revenue', 'They stay. You now look after a feature for one customer.', 1, { cash: 6000, debt: 10, progress: -12 }],
    ['Say no', 'They leave, and you find out what they wanted from their goodbye email.', 0, { cash: -8000, rep: -2 }],
  ], users(200)),
  e('drop', 'product', 'A chart', 'Sign-ups fell by 40%', 'Since yesterday, there are 40% fewer sign-ups. Someone wants to lower the price at once.', 'product-drop', 'Check the measurement first, then split the number.', [
    ['Check the tracking, then split it by device and country', 'It’s only on phones. The button is hidden behind the cookie notice. It’s fixed in an hour.', 2, { users: 6, quality: 3 }],
    ['Lower the price', 'Phones still can’t sign up. The others pay less now.', 0, { cash: -5000, users: 1 }],
    ['Wait a week. Numbers go up and down', 'After a week, you’ve lost a week.', 0, { users: -5 }],
  ], users(150)),
  e('ideaTest', 'product', 'Your gut', 'You just know it', 'You’re sure that people want a calendar. Building it takes six weeks.', 'product-problem', 'Test the idea in the cheapest way that could prove you wrong.', [
    ['Talk to eight customers and show them a drawing', 'Two want a calendar. Six want reminders, which take one week.', 2, { users: 5, progress: 8 }],
    ['Add a button that says “Calendar, coming soon” and count clicks', '3% click. It’s a cheap and honest signal.', 2, { progress: 5 }],
    ['Build it. Great founders trust their gut', 'It’s beautiful. 4% use it.', 0, { progress: -22, debt: 6 }],
  ], users(60)),
  e('review1', 'product', 'A review', 'One star', '“I lost everything I wrote.” It’s from this morning, with 40 likes.', 'growth-events', 'Answer like a person, fix the cause, and say so.', [
    ['Answer today, ask for details and find the cause', 'It’s a bug that hits when the battery dies. They change it to five stars.', 2, { rep: 6, quality: 5, progress: -3 }],
    ['Ask friends to write good reviews', 'It works until someone notices. It’s also against the rules.', 0, { rep: 2 }, [5, 'The store removed your fake reviews and showed a warning on your page.', { rep: -14 }]],
    ['Ignore it. You can’t please everyone', 'Three more people report the same thing.', 0, { rep: -7, users: -4 }],
  ], users(100)),
  e('testWin', 'product', 'A teammate', 'It’s working!', 'The new page has 9% more sales after two days. “Let’s launch it for everyone!”', 'product-interval', 'Decide how long a test runs before you start it.', [
    ['Finish the two weeks that you planned', 'After two weeks, it’s 1%, which could be chance. Good that you waited.', 2, { quality: 2 }],
    ['Launch it now', 'The 9% never come back. Nobody knows why.', 0, { users: -2, debt: 3 }],
    ['Run it for one more day', 'It’s 5% now. Tomorrow it’ll be something else.', 1, {}],
  ], users(300)),
  e('copy', 'product', 'The competition', 'They copied you', 'A large company launches something that looks a lot like yours, for free.', 'strategy-story', 'Know why your customers chose you, and get better at that.', [
    ['Ask ten customers why they stay, and get better at that', '“You answer within an hour.” You make it a promise on your page.', 2, { rep: 6, users: 3 }],
    ['Copy their best features quickly', 'You’re now a slower version of them.', 0, { progress: -15, debt: 8 }],
    ['Make everything free too', 'They can afford it. You can’t.', 0, { cash: -12000, users: 6 }],
  ], users(300)),
  e('access', 'product', 'A customer', '“I can’t use it”', 'A customer who can’t use a mouse writes that the menu doesn’t open with the keyboard.', 'test-access', 'If it isn’t usable with a keyboard, it isn’t finished.', [
    ['Fix the menu, then test the main steps with the Tab key', 'It takes two days. Four other things get better on the way.', 2, { quality: 8, rep: 4, progress: -3 }],
    ['Put it on the list for later', 'Later is a crowded place.', 0, { rep: -3 }, [8, 'A school can’t buy your product, because it isn’t accessible.', { cash: -6000, rep: -3 }]],
    ['Offer to do things for them by phone', 'It’s kind. They wanted to do it alone.', 1, { rep: 1 }],
  ], users(80)),
  e('aiFeature', 'product', 'An investor', '“Where’s the AI?”', 'An investor asks why your product has no AI. Your customers haven’t asked for it.', 'aid-judge', 'Start with a task that takes customers too long, not with the technology.', [
    ['Find the task that customers hate, and test whether AI does it well', 'They hate sorting receipts. A test with 200 real ones is right 94% of the time, and people can correct the rest.', 2, { users: 6, rep: 4, progress: -6 }],
    ['Add a chat window to every page', 'It answers questions that nobody has, and sometimes invents prices.', 0, { rep: -6, cash: -5000, debt: 6 }],
    ['No. It’s a trend', 'It may be right. You’ll be asked again next month.', 1, { rep: -1 }],
  ], users(120)),
  e('debt', 'product', 'Your engineers', 'Everything takes longer', 'A change that took a day last year now takes a week. “We need to clean up,” the engineers say.', 'strategy-outcome', 'Pay back where you work the most, in small steps next to new work.', [
    ['Spend a fifth of each week on the parts that slow you down most', 'After a month, changes take two days again.', 2, { debt: -22, morale: 5, progress: -4 }],
    ['Stop everything and rebuild it all', 'Three months with nothing new, and new mistakes in place of the old ones.', 0, { debt: -15, progress: -40, users: -5 }],
    ['After the next release', 'You said that before the last one, too.', 0, { debt: 8, morale: -6 }],
  ], (g) => g.debt > 30),
  // Money
  e('discount', 'money', 'A customer', 'A big discount', 'A company wants 100 seats, for half the price. “Everyone gives us that.”', 'ops-money', 'Know what a sale costs you, and trade a discount for something.', [
    ['Offer 15% off for a yearly contract, paid in advance', 'They grumble and sign. The cash helps right away.', 2, { cash: 16000, users: 4 }],
    ['Half price is better than nothing', 'With support, you lose money on each seat. And they tell others about the price.', 0, { cash: 4000, users: 4 }, [6, 'Three customers want the same half price.', { cash: -7000 }]],
    ['The price is the price', 'They go. It’s OK, if you know that you can afford it.', 1, {}],
  ], users(150)),
  e('late', 'money', 'Your bank account', 'Paid on paper', 'A customer owes you $12,000 and is 40 days late. Salaries are due in nine days.', 'ops-money', 'Profit isn’t cash. Ask early, politely and with a date.', [
    ['Call them today, agree on a date and offer two payments', 'The invoice was lying in the wrong inbox. Half arrives tomorrow.', 2, { cash: 11000 }],
    ['Send another reminder by email', 'It joins the other three. The money comes a month later.', 1, { cash: -2000 }, [4, 'The late customer finally paid.', { cash: 9000 }]],
    ['Pay the team a week late', 'You save your bank account and lose your team’s trust.', 0, { morale: -16 }],
  ], users(120)),
  e('office', 'money', 'A broker', 'A beautiful office', 'There’s a sunny office with a terrace. The contract runs for five years. Your cash lasts for some months.', 'strategy-brief', 'Keep fixed costs small while you’re still finding out what works.', [
    ['Rent four desks by the month', 'No terrace, no worries.', 2, { cash: -2500, morale: 3 }],
    ['Sign. It’ll impress customers', 'It does. And it costs the same in bad months.', 0, { cash: -18000, morale: 6 }],
    ['Stay in the kitchen', 'It’s free. After the third video call with a dishwasher, people grumble.', 1, { morale: -3 }],
  ], team(3)),
  e('investor', 'money', 'An investor', 'Money, with strings', 'An investor offers $80,000 for a tenth of the company and wants a seat at every decision.', 'lead-align', 'Money is a relationship. Read the terms and ask others who took it.', [
    ['Talk to two founders they funded, then negotiate the terms', 'You get the money and one meeting a month.', 2, { cash: 80000, rep: 3 }],
    ['Take it at once', 'The money is great. The daily calls aren’t.', 1, { cash: 80000, morale: -7, progress: -8 }],
    ['No, thanks. We grow on our own', 'You stay free and need customers who pay.', 1, { morale: 3 }],
  ], (g) => g.week > 14),
  e('ads', 'money', 'Marketing', 'Double the ads?', 'Ads bring customers for $30 each. Each one brings you about $24 in total. “Let’s double it!”', 'mkt-incremental', 'If you lose money on each customer, more customers don’t help.', [
    ['Stop, and find out why people leave after two months', 'They leave because the start is hard. With a better start, each one is worth $41.', 2, { quality: 5, cash: 2000, users: 3 }],
    ['Double it. Growth is everything', 'You now lose money twice as fast.', 0, { cash: -14000, users: 8 }],
    ['Keep it as it is', 'You lose slowly.', 0, { cash: -4000, users: 3 }],
  ], users(200)),
  e('tools', 'money', 'Your credit card', '31 subscriptions', 'You pay for 31 tools. Nobody knows what seven of them do.', 'strategy-vendor', 'Every cost needs an owner and a date to look at it again.', [
    ['Give each one an owner and cancel those that nobody claims', 'It saves $900 a month. One person misses a tool and gets it back.', 2, { cash: 6000 }],
    ['Cancel all of them and see who screams', 'The screaming starts within an hour. The invoices were in there.', 0, { cash: 3000, progress: -10, morale: -4 }],
    ['It’s small money', 'It’s a salary, over two years.', 0, { cash: -4000 }],
  ], team(3)),
  e('price', 'money', 'You', 'Too cheap?', 'Not one customer has ever complained about the price. That might be a sign.', 'product-tradeoff', 'Test a price on new customers, and be fair to old ones.', [
    ['Raise it by 20% for new customers and watch for four weeks', 'Just as many sign up. Existing customers keep their price for a year.', 2, { cash: 7000, rep: 1, price: 2 }],
    ['Raise it for everyone tomorrow', 'You earn more, and your inbox is on fire.', 0, { cash: 9000, rep: -9, users: -7, price: 2 }],
    ['Leave it. Cheap is nice', 'It is. It also pays for fewer people to look after your customers.', 1, {}],
  ], users(200)),
  e('forecast', 'money', 'December', 'The big season', 'In six weeks, demand will probably double. Your team is already busy.', 'ops-forecast', 'Turn demand into hours, then mix quick help with less demand.', [
    ['Calculate the hours, book temporary help and answer common questions on the page', 'It’s busy, not chaotic. You even make it home for dinner.', 2, { cash: 6000, users: 6, rep: 4, energy: -4 }],
    ['We’ll manage. We always do', 'You do. Barely, and not for everyone.', 0, { rep: -8, energy: -20, morale: -6, users: 3 }],
    ['Hire three permanent people right away', 'The season is great. In January, you have three people too many.', 1, { cash: -15000, users: 6, rep: 3 }],
  ], (g) => g.week % 52 > 26 && g.users > 200),
]
export const eventById = Object.fromEntries(events.map((v) => [v.id, v]))
