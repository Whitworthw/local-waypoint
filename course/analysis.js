import { decision, round } from './workshop.js'

// Queries run in a small practice database inside the browser. Dates are text.
const customers = [
  { id: 1, name: 'Ada', plan: 'pro', country: 'CA', joined: '2026-11-03' },
  { id: 2, name: 'Bram', plan: 'free', country: 'US', joined: '2026-11-19' },
  { id: 3, name: 'Chidi', plan: 'pro', country: 'US', joined: '2026-12-05' },
  { id: 4, name: 'Dana', plan: 'free', country: 'CA', joined: '2026-12-12' },
  { id: 5, name: 'Emi', plan: 'team', country: 'US', joined: '2027-01-08' },
  { id: 6, name: 'Femi', plan: 'pro', country: null, joined: '2027-01-15' },
]
const orders = [
  { id: 101, customer_id: 1, day: '2026-12-02', total: 40, status: 'paid' },
  { id: 102, customer_id: 1, day: '2027-01-04', total: 60, status: 'paid' },
  { id: 103, customer_id: 2, day: '2026-12-20', total: 15, status: 'refunded' },
  { id: 104, customer_id: 3, day: '2027-01-09', total: 120, status: 'paid' },
  { id: 105, customer_id: 3, day: '2027-01-21', total: 30, status: 'paid' },
  { id: 106, customer_id: 5, day: '2027-01-22', total: 200, status: 'paid' },
  { id: 107, customer_id: 1, day: '2027-02-01', total: 25, status: 'paid' },
  { id: 108, customer_id: 5, day: '2027-02-03', total: 80, status: 'pending' },
]
const visits = [
  { visitor: 'a', step: 'view', day: '2027-01-04' },
  { visitor: 'a', step: 'view', day: '2027-01-05' },
  { visitor: 'a', step: 'cart', day: '2027-01-05' },
  { visitor: 'a', step: 'paid', day: '2027-01-05' },
  { visitor: 'b', step: 'view', day: '2027-01-04' },
  { visitor: 'b', step: 'cart', day: '2027-01-06' },
  { visitor: 'c', step: 'view', day: '2027-01-05' },
  { visitor: 'd', step: 'view', day: '2027-01-06' },
  { visitor: 'd', step: 'cart', day: '2027-01-06' },
  { visitor: 'd', step: 'paid', day: '2027-01-07' },
  { visitor: 'e', step: 'view', day: '2027-01-07' },
]
const sql = (l) => ({ mode: 'js', ...l })
const rows = (key) => `result.map(r=>r.${key}).join()`
const pg = 'https://www.postgresql.org/docs/current/'

export default [
  {
    id: 'analysis',
    since: '3.2.0',
    title: 'SQL & data analysis',
    summary: 'Write real queries against a small store and turn the numbers into a decision.',
    milestone: 'Take a vague data question to a number that you can defend.',
    lessons: [
      sql({
        id: 'sql-filter',
        title: 'Ask a table a question',
        minutes: 5,
        sql: { customers },
        why: 'Analysts, product managers, operations leads and engineers all get asked for “a quick list”. This is how you get it yourself.',
        steps: [
          '`SELECT` names the columns, `FROM` names the table and `WHERE` keeps the rows you want.',
          'Text goes in single quotes. Dates written as year-month-day compare in the right order.',
          '`ORDER BY joined DESC` puts the newest first. Without an order, the database may return rows in any order.',
        ],
        example: `SELECT name, country
FROM customers
WHERE plan = 'free'
ORDER BY name`,
        task: 'List the name and joined columns of customers on the pro plan who joined on or after 2026-12-01. Newest first.',
        starter: `SELECT name
FROM customers
WHERE plan = 'pro'`,
        solution: `SELECT name, joined
FROM customers
WHERE plan = 'pro' AND joined >= '2026-12-01'
ORDER BY joined DESC`,
        tests: [
          ['Returns Femi, then Chidi', rows('name') + '==="Femi,Chidi"'],
          ['Has the two columns you were asked for', 'Object.keys(result[0]).join()==="name,joined"'],
          [
            'Filters with WHERE and sorts',
            '/where[\\s\\S]*joined/i.test(query) && /order\\s+by/i.test(query)',
          ],
        ],
        hint: 'Join two conditions with `AND`. Put `ORDER BY` last.',
        takeaway: 'Pick columns, filter rows, then say the order you need.',
        docs: pg + 'tutorial-select.html',
      }),
      sql({
        id: 'sql-group',
        title: 'Count and add up by group',
        minutes: 6,
        sql: { orders },
        why: 'Most business questions have “per” in them: revenue per month, tickets per team, sign-ups per country.',
        steps: [
          '`GROUP BY` puts rows with the same value together. Each group becomes one row.',
          '`COUNT(*)` counts rows and `SUM(total)` adds them up. Name results with `AS`.',
          'Every other column in the SELECT must be in the GROUP BY.',
        ],
        example: `SELECT customer_id, COUNT(*) AS orders
FROM orders
GROUP BY customer_id
ORDER BY orders DESC`,
        task: 'Show paid revenue per month. Return month, such as 2027-01, and revenue, oldest month first. `SUBSTR(day, 1, 7)` gives you the month.',
        starter: `SELECT SUBSTR(day, 1, 7) AS month, SUM(total) AS revenue
FROM orders
GROUP BY month`,
        solution: `SELECT SUBSTR(day, 1, 7) AS month, SUM(total) AS revenue
FROM orders
WHERE status = 'paid'
GROUP BY month
ORDER BY month`,
        tests: [
          ['Months run from oldest to newest', rows('month') + '==="2026-12,2027-01,2027-02"'],
          ['Counts paid orders only', rows('revenue') + '==="40,410,25"'],
          ['Two columns: month and revenue', 'Object.keys(result[0]).sort().join()==="month,revenue"'],
        ],
        hint: 'Remove refunds and pending orders in `WHERE`, before the grouping happens.',
        takeaway: 'Filter first, then group, then calculate.',
        docs: pg + 'tutorial-agg.html',
      }),
      sql({
        id: 'sql-join',
        title: 'Join without losing people',
        minutes: 7,
        sql: { customers, orders },
        why: 'A report on “spend per customer” left out everyone who hadn’t bought. Those were the people the team wanted to reach.',
        steps: [
          '`JOIN … ON` matches rows from two tables. It keeps only the pairs that match.',
          '`LEFT JOIN` keeps every row on the left. Missing values on the right are `NULL`.',
          'A condition on the right table belongs in `ON`. In `WHERE`, it removes the empty rows again.',
          '`COALESCE(SUM(total), 0)` turns a missing sum into 0.',
        ],
        example: `SELECT c.name, COUNT(o.id) AS orders
FROM customers c
LEFT JOIN orders o ON o.customer_id = c.id
GROUP BY c.id, c.name`,
        task: 'Show every customer’s name and spent, their total from paid orders. People with no paid orders show 0. Sort by spent from high to low, then by name.',
        starter: `SELECT c.name, SUM(o.total) AS spent
FROM customers c
JOIN orders o ON o.customer_id = c.id
GROUP BY c.id, c.name
ORDER BY spent DESC, c.name`,
        solution: `SELECT c.name, COALESCE(SUM(o.total), 0) AS spent
FROM customers c
LEFT JOIN orders o ON o.customer_id = c.id AND o.status = 'paid'
GROUP BY c.id, c.name
ORDER BY spent DESC, c.name`,
        tests: [
          ['Keeps all six customers', 'result.length===6'],
          [
            'Shows 0 for people without paid orders',
            '["Bram","Dana","Femi"].every(n=>result.find(r=>r.name===n)?.spent===0)',
          ],
          [
            'Adds paid orders only',
            'result.find(r=>r.name==="Emi")?.spent===200 && result.find(r=>r.name==="Ada")?.spent===125',
          ],
          ['Sorted by spend, then name', rows('name') + '==="Emi,Chidi,Ada,Bram,Dana,Femi"'],
        ],
        hint: 'Three changes: `LEFT JOIN`, the paid condition inside `ON`, and `COALESCE` around the sum.',
        takeaway: 'Use a left join when “none” is an answer, and filter the right table in ON.',
        docs: pg + 'tutorial-join.html',
      }),
      sql({
        id: 'sql-null',
        title: 'Find what’s missing',
        minutes: 5,
        sql: { customers, orders },
        why: 'Comparing with NULL returns neither true nor false, so rows disappear without an error. It causes many wrong reports.',
        steps: [
          '`NULL` means unknown. `country = NULL` never matches. Write `country IS NULL`.',
          "`country <> 'US'` also skips people with no country. Say whether you want them.",
          'To find people without orders, use `NOT EXISTS` or a left join that keeps rows where the order is NULL.',
        ],
        example: `SELECT name
FROM customers c
WHERE NOT EXISTS (
  SELECT 1 FROM orders o WHERE o.customer_id = c.id
)`,
        task: 'List the names of customers who are not known to be in the US, including those with no country. Sort by name.',
        starter: `SELECT name
FROM customers
WHERE country <> 'US'
ORDER BY name`,
        solution: `SELECT name
FROM customers
WHERE country <> 'US' OR country IS NULL
ORDER BY name`,
        tests: [
          ['Includes Femi, whose country is missing', 'result.some(r=>r.name==="Femi")'],
          ['Returns Ada, Dana and Femi', rows('name') + '==="Ada,Dana,Femi"'],
          ['Leaves out everyone in the US', '!result.some(r=>["Bram","Chidi","Emi"].includes(r.name))'],
        ],
        hint: 'Add a second condition with `OR`.',
        takeaway:
          'NULL never equals anything. Decide what to do with unknown values and say it in the query.',
        docs: pg + 'functions-comparison.html',
      }),
      sql({
        id: 'sql-funnel',
        title: 'Build a funnel',
        minutes: 7,
        sql: { visits },
        why: 'Where do people drop out? A funnel answers that, as long as you count people and not page views.',
        steps: [
          '`COUNT(DISTINCT visitor)` counts each person once.',
          "`CASE WHEN step = 'cart' THEN visitor END` gives the visitor for that step and NULL for the others. COUNT skips NULL.",
          'Put the steps side by side in one row, so that they’re easy to compare.',
        ],
        example: `SELECT
  COUNT(DISTINCT CASE WHEN step = 'view' THEN visitor END) AS viewed
FROM visits`,
        task: 'Return one row with viewed, carted and paid, the number of different visitors at each step.',
        starter: `SELECT step, COUNT(*) AS visitors
FROM visits
GROUP BY step`,
        solution: `SELECT
  COUNT(DISTINCT CASE WHEN step = 'view' THEN visitor END) AS viewed,
  COUNT(DISTINCT CASE WHEN step = 'cart' THEN visitor END) AS carted,
  COUNT(DISTINCT CASE WHEN step = 'paid' THEN visitor END) AS paid
FROM visits`,
        tests: [
          ['Returns one row', 'result.length===1'],
          ['Counts people, not views', 'result[0].viewed===5'],
          ['Counts the later steps', 'result[0].carted===3 && result[0].paid===2'],
        ],
        hint: 'Write the first column, check it, then copy it and change the step and the name.',
        takeaway: 'Count distinct people per step, and put the steps next to each other.',
        docs: pg + 'functions-conditional.html',
      }),
      sql({
        id: 'sql-window',
        title: 'Rank inside each group',
        minutes: 8,
        sql: { orders },
        why: '“The latest order for each customer” is a favorite interview question. GROUP BY alone can’t return the whole row.',
        steps: [
          '`ROW_NUMBER() OVER (PARTITION BY customer_id ORDER BY day DESC)` numbers each customer’s orders from the newest.',
          'A window function keeps every row. It adds a column and doesn’t collapse anything.',
          'You can’t filter on it in the same WHERE. Name the query with `WITH`, then filter outside.',
        ],
        example: `WITH ranked AS (
  SELECT id, total,
    ROW_NUMBER() OVER (ORDER BY total DESC) AS place
  FROM orders
)
SELECT * FROM ranked WHERE place <= 3`,
        task: 'Return customer_id, id and total of each customer’s most recent order. Sort by customer_id.',
        starter: `SELECT customer_id, MAX(id) AS id, MAX(total) AS total
FROM orders
GROUP BY customer_id
ORDER BY customer_id`,
        solution: `WITH ranked AS (
  SELECT customer_id, id, total,
    ROW_NUMBER() OVER (PARTITION BY customer_id ORDER BY day DESC) AS place
  FROM orders
)
SELECT customer_id, id, total
FROM ranked
WHERE place = 1
ORDER BY customer_id`,
        tests: [
          ['One row per customer', rows('customer_id') + '==="1,2,3,5"'],
          ['Picks the latest order', rows('id') + '==="107,103,105,108"'],
          ['Shows that order’s own total', rows('total') + '==="25,15,30,80"'],
        ],
        hint: 'The starter mixes the newest id with the largest total. Rank the rows, then keep place 1.',
        takeaway: 'Number the rows inside each group, then keep the ones you want.',
        docs: pg + 'tutorial-window.html',
      }),
      sql({
        id: 'sql-repeat',
        title: 'Measure who comes back',
        minutes: 8,
        sql: { customers, orders },
        why: 'A growing order count can hide that nobody returns. A repeat rate shows whether the product keeps people.',
        steps: [
          'Start with one row per customer: how many paid orders does each one have?',
          'Then summarize that small table. This two-step shape answers most “share of customers” questions.',
          'Multiply by `100.0` before you divide. In many databases, whole numbers divided by whole numbers lose the decimals.',
        ],
        example: `WITH per_customer AS (
  SELECT customer_id, COUNT(*) AS n
  FROM orders
  GROUP BY customer_id
)
SELECT AVG(n) AS average_orders FROM per_customer`,
        task: 'Return one row: buyers, the customers with at least one paid order, repeaters, those with two or more, and repeat_rate, the percentage rounded to one decimal.',
        starter: `SELECT COUNT(*) AS buyers
FROM orders
WHERE status = 'paid'`,
        solution: `WITH per_customer AS (
  SELECT customer_id, COUNT(*) AS n
  FROM orders
  WHERE status = 'paid'
  GROUP BY customer_id
)
SELECT
  COUNT(*) AS buyers,
  SUM(CASE WHEN n >= 2 THEN 1 ELSE 0 END) AS repeaters,
  ROUND(100.0 * SUM(CASE WHEN n >= 2 THEN 1 ELSE 0 END) / COUNT(*), 1) AS repeat_rate
FROM per_customer`,
        tests: [
          ['Three buyers', 'result.length===1 && result[0].buyers===3'],
          ['Two of them came back', 'result[0].repeaters===2'],
          ['The rate has one decimal', 'result[0].repeat_rate===66.7'],
        ],
        hint: 'Copy the example’s first part and add the paid filter. Then count the rows where `n >= 2`.',
        takeaway: 'Make one row per person first, then summarize the people.',
        docs: pg + 'queries-with.html',
      }),
      decision({
        id: 'sql-sanity',
        title: 'Check a number before you share it',
        minutes: 5,
        why: 'Your join doubled the revenue and the slide went to a director. One minute of checking would have caught it.',
        steps: [
          'Compare a total with a source you trust, such as last month’s finance report.',
          'Count the rows before and after each join. If the count grows, one row matched several.',
          'Look at five real rows. Then test the edges: no country, a refund, the first and the last day.',
        ],
        example: `orders            1,000 rows   $52,000
orders + items    2,600 rows  $131,000   ← each order repeats per item

Fix: add up items per order first, then join`,
        task: 'Revenue looks fine until you join orders to their line items to add the product name. Then it’s 2.5 times as high. What do you do?',
        options: [
          [
            'Total each side at one level before you join, then compare with the original.',
            'The order total repeated for every item. With one row per order on both sides, nothing is counted twice, and the check proves it.',
          ],
          [
            'Add DISTINCT to the select, since the join must have created duplicate rows.',
            'DISTINCT removes rows that look the same. Two real orders for the same amount could vanish, and the cause stays.',
          ],
          [
            'Divide the result by 2.5, the average number of items per order, to correct for the repeats.',
            'Orders with many items are often larger, so an average correction gives a number that is close and wrong.',
          ],
        ],
        correct: 0,
        hint: 'What does one row mean before the join, and what does it mean after?',
        takeaway: 'Say what one row stands for. If a join changes that, add things up first.',
        challenge: 'A leader asks why your number differs from the finance team’s. What do you say?',
        model:
          'Thanks for spotting it. I’ll compare the definitions first, because that’s the usual reason. Mine counts orders on the day they were placed and leaves out refunds. Finance may count when payment settles. I’ll send you one sentence on the difference and which number to use for this decision by 3 o’clock today.',
      }),
      round({
        id: 'sql-round',
        title: 'Mock round: a data question',
        why: 'Data rounds test how you think before and after the query. A correct query for the wrong question still fails.',
        steps: [
          'Say your answer out loud, with the timer if it helps.',
          'Clarify first: which people, which dates, which definition.',
          'Mark only the points you said. Cover at least half of each to pass.',
        ],
        example: 'Question → definition → one row means… → query → check → so what?',
        hint: 'Finish each answer with what someone should do next.',
        takeaway: 'Clarify, compute, check, then recommend.',
        task: 'You work for a meal kit service. A manager writes: “Can you check whether our new welcome email works?”',
        prompts: [
          {
            ask: 'What do you ask or decide before you write a query?',
            minutes: 3,
            points: [
              'Asked what “works” should change, such as second orders',
              'Asked who got the email and since when',
              'Asked whether anyone was left out as a comparison',
              'Said what decision depends on the answer',
            ],
            model:
              'I’d ask what the email is meant to change. Opens are easy to count, but I guess we want more people to order a second box. Then I’d ask who received it, from which date, and whether some new customers didn’t get it so that I can compare. I’d also ask what you’ll do with the answer, for example keep it, change it or stop it.',
          },
          {
            ask: 'Describe the query you would build and what one row means.',
            minutes: 4,
            points: [
              'One row per new customer',
              'Marked who got the email and who didn’t',
              'Gave everyone the same number of days to order again',
              'Compared the share with a second order',
            ],
            model:
              'One row per customer who joined in the period, with a yes or no for the email and a yes or no for a second order within 30 days. I’d only include people who joined at least 30 days ago, so everyone had the same chance. Then I’d group by the email flag and compare the shares and the group sizes.',
          },
          {
            ask: 'The email group has 12% second orders and the others 9%. What do you tell the manager?',
            minutes: 4,
            points: [
              'Gave the difference and the size of each group',
              'Said whether the groups were split at random',
              'Named another possible cause',
              'Recommended a next step',
            ],
            model:
              'People who got the email ordered again more often, 12% compared with 9%. I’d be careful, because the email went out in January and the others joined in December, so the season could explain it. I suggest that we keep the email, hold it back from a random tenth of new customers for four weeks, and decide with that result.',
          },
        ],
      }),
    ],
  },
]
