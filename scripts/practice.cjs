'use strict'
const fs = require('node:fs')
const path = require('node:path')
const read = (name) => fs.readFileSync(path.join(__dirname, '../lab', name), 'utf8')

function drills() {
  return require('node:vm').runInNewContext(
    [
      'method-notes',
      'reps-core',
      'reps-async',
      'reps-find',
      'reps-order',
      'reps-values',
      'reps-slice',
      'ui-closures',
      'closure-course',
      'drills',
    ]
      .map((f) => read(f + '.js'))
      .join('\n') + '\nObject.keys(drillBank).map(k=>[k,drillName(k),drillBank[k].length]);',
    { CodingExercise: class {}, structuredClone },
  )
}

function page() {
  const html = read('index.html')
  return html
    .replace(
      '<!--style-->',
      () =>
        '<style>' +
        [
          'styles.css',
          'guide.css',
          'report.css',
          'tutor.css',
          'transfer.css',
          'typography.css',
          'concept-visuals.css',
          'morning.css',
          'interview.css',
          'interview-demo.css',
          'drills.css',
          'review-focus.css',
          'focus.css',
          'focus-mode.css',
          'syntax.css',
          'lab.css',
        ]
          .map(read)
          .join('\n') +
        '</style>',
    )
    .replace(
      '<!--code-->',
      () =>
        '<script>' +
        [
          'lessons.js',
          'guided-lessons.js',
          'refresher.js',
          'method-notes.js',
          'method-guide.js',
          'practice-report.js',
          'tutor-concepts.js',
          'tutor-exercises.js',
          'tutor-context.js',
          'tutor.js',
          'transfer.js',
          'concept-visuals.js',
          'morning-bank.js',
          'morning-arrays.js',
          'morning-plan.js',
          'morning.js',
          'interview-bank.js',
          'interview-demo.js',
          'interview.js',
          'reps-core.js',
          'reps-slice.js',
          'reps-async.js',
          'reps-find.js',
          'reps-order.js',
          'reps-values.js',
          'ui-closures.js',
          'closure-course.js',
          'drills.js',
          'live-output.js',
          'course.js',
          'focus-mode.js',
          'syntax.js',
        ]
          .map(read)
          .join('\n') +
        '</script>',
    )
}
module.exports = { page, drills }
