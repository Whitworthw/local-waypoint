'use strict';

// Follow the same values as the UI examples in method-notes.js.
// A leading * marks a value to follow, ~ a value to leave out.
const conceptSteps = {
  map: [
    ['Pages', 'Page 1', 'Page 2'],
    ['Read each title', 'page.title'],
    ['Menu buttons', 'Shop', 'Help'],
    'Read page => page.title as “for each page, give me its title.” That gives each button a label.',
  ],
  filter: [
    ['Sizes', 'S', 'M', 'L'],
    ['Skip sold out', 'S', '~M', 'L'],
    ['Size picker', 'S', 'L'],
    'The !== sign means “doesn’t equal.” M is sold out, so only S and L pass the test.',
  ],
  reduce: [
    ['First price', '0 + 2 = 2'],
    ['Next price', '2 + 5 = 7'],
    ['Checkout total', '7 + 8 = 15'],
    'The 0 at the end sets the starting total. Add each price in turn and you get $15.',
  ],
  sort: [
    ['Ticket prices', '*30', '9', '18'],
    ['Compare prices', '30 − 9 > 0'],
    ['Cheapest first', '9', '18', '*30'],
    '30 comes after 9 because the difference is positive. The original list changes.',
  ],
  slice: [
    ['Suggestions', 'cat', 'car', 'cafe'],
    ['Stop before 2', '0', '1', '~2'],
    ['Small screen', 'cat', 'car'],
    'The screen shows two suggestions and keeps the full list for later.',
  ],
  splice: [
    ['Open tabs', 'Mail', 'Chat', '*Docs'],
    ['Lift out Docs', 'Mail', 'Chat'],
    ['Insert at 0', '*Docs', 'Mail', 'Chat'],
    'Count from 0. splice(2, 1) takes out the third tab. splice(0, 0, moved) puts it first without deleting anything.',
  ],
  find: [
    ['Accounts', '4 Ana', '7 Sam'],
    ['Match ID 7', '~4', '*7'],
    ['Profile name', 'Sam'],
    'find gets the account with ID 7. Reading its name gives Sam.',
  ],
  findIndex: [
    ['Form fields', 'Lee', '*""', 'CA'],
    ['Positions', '0', '*1', '2'],
    ['Focus here', '1'],
    'Counting starts at 0, so the first blank field is at position 1.',
  ],
  indexOf: [
    ['Checkout', 'Bag', '*Pay', 'Done'],
    ['Find Pay', '0', '*1', '2'],
    ['Step number', '1 + 1 = 2'],
    'Pay is at position 1. Adding 1 shows shoppers step 2.',
  ],
  includes: [
    ['Saved IDs', '13', '*21'],
    ['Look for', '*21'],
    ['Saved?', 'true'],
    'Article 21 is on the saved list, so the bookmark fills in.',
  ],
  some: [
    ['Messages', 'Read', '*Unread'],
    ['Unread?', 'no', '*yes'],
    ['Show dot?', 'true'],
    'One unread message is enough to turn on the inbox dot.',
  ],
  every: [
    ['Required fields', 'Jo', '*""'],
    ['Filled in?', 'yes', '*no'],
    ['Allow payment?', 'false'],
    'One empty field keeps the Pay button off.',
  ],
  forEach: [
    ['Save buttons', 'On', 'On'],
    ['Set disabled', 'true', 'true'],
    ['Second disabled?', 'true'],
    'Both buttons turn off during upload. The last line checks the second button.',
  ],
  flatMap: [
    ['First section', 'Mail', 'Chat'],
    ['Next section', 'Help'],
    ['Search links', 'Mail', 'Chat', 'Help'],
    'The search box gets one list with links from both sections.',
  ],
  push: [
    ['Chat', 'Ready?'],
    ['New reply', '*Yes'],
    ['Chat now', 'Ready?', '*Yes'],
    'push adds Yes at the end. The last line shows both messages.',
  ],
  pop: [
    ['Edit history', 'crop', '*rotate'],
    ['History left', 'crop'],
    ['Undo this edit', '*rotate'],
    'Undo gets rotate back because it was the latest edit.',
  ],
  shift: [
    ['Waiting alerts', '*Saved', 'Sent'],
    ['Still waiting', 'Sent'],
    ['Banner now', '*Saved'],
    'The banner shows Saved now. Sent waits for the next turn.',
  ],
  unshift: [
    ['Recent files', 'Notes', 'Budget'],
    ['Just opened', '*Sketch'],
    ['Menu now', '*Sketch', 'Notes', 'Budget'],
    'Sketch goes first and the other files move down one spot.',
  ],
  at: [
    ['Chat', 'Where?', '*By the gate'],
    ['Count backward', '−2', '*−1'],
    ['Preview', 'By the gate'],
    'Position −1 reads the latest reply and leaves it in the chat.',
  ],
  concat: [
    ['Pinned', '*Team'],
    ['Recent', 'Plans', 'Photos'],
    ['Sidebar', '*Team', 'Plans', 'Photos'],
    'The new list puts Team first and keeps both source lists intact.',
  ],
  toSorted: [
    ['Race times', '15', '*9', '12'],
    ['Fastest first', '9 < 12 < 15'],
    ['Ranked copy', '*9', '12', '15'],
    'The shortest time wins. The original entry list still starts with 15.',
  ],
  toSpliced: [
    ['Live menu', 'Home', 'Help'],
    ['Insert at 1', '*Shop'],
    ['Preview', 'Home', '*Shop', 'Help'],
    'The 0 means remove nothing. The live menu keeps its two links.',
  ],
  toReversed: [
    ['Saved order', 'Mon', 'Tue', '*Wed'],
    ['Read positions', '2', '1', '0'],
    ['Newest first', '*Wed', 'Tue', 'Mon'],
    'The copy starts with Wednesday while the saved list still starts with Monday.',
  ],
  with: [
    ['Saved colors', 'navy', '*gray'],
    ['Replace slot 1', '~gray', '*gold'],
    ['Preview', 'navy', '*gold'],
    'The preview changes just the second color. The saved theme keeps gray.',
  ],
  reverse: [
    ['Trip out', 'Home', 'Park', '*Cafe'],
    ['Swap the ends', 'Home ↔ Cafe'],
    ['Trip back', '*Cafe', 'Park', 'Home'],
    'The route itself changes. Park stays in the middle.',
  ],
  arrow: [
    ['Cart count', '*3'],
    ['Build label', 'Cart (', '*3', ')'],
    ['Badge', 'Cart (3)'],
    'The arrow gives back the label with the current count inside the parentheses.',
  ],
  trim: [
    ['Name field', '"   "'],
    ['Trim spaces', '""'],
    ['Empty?', 'true'],
    'Trimming all three spaces leaves an empty name, so the form can flag it.',
  ],
  toLowerCase: [
    ['App and query', 'Maps', 'maps'],
    ['Lowercase both', 'maps', 'maps'],
    ['Match?', 'true'],
    'Changing M to m lets the search find Maps either way.',
  ],
  destructure: [
    ['Account', 'Max', 'Oakland', '5'],
    ['Pick fields', 'name', 'city', '~id'],
    ['Profile card', 'Max in Oakland'],
    'The card uses the name and city. The ID stays in the account.',
  ],
  optional: [
    ['Visitor', '{}'],
    ['No profile', '~photo'],
    ['Photo value', 'undefined'],
    'The lookup stops at the missing profile, so the page can still load.',
  ],
  nullish: [
    ['Saved volume', '*0'],
    ['Keep or replace?', '*0', '~50'],
    ['Player volume', '*0'],
    'Zero is a saved choice. Only null or undefined would switch to 50.',
  ],
  spread: [
    ['Old tabs', 'Mail', 'News'],
    ['Add to copy', '*Maps'],
    ['Tabs now', 'Mail', 'News', '*Maps'],
    'The old list stays ready for Undo because Maps goes into a new list.',
  ],
  Map: [
    ['Save caption', '42 → Sunset'],
    ['Look up ID', '*42'],
    ['Photo caption', 'Sunset'],
    'The same photo ID lets the grid find its caption.',
  ],
  Set: [
    ['Interests', 'Art', 'Music'],
    ['Pick Art again', '~Art'],
    ['Total selected', '2'],
    'Art already has a spot, so selecting it again leaves the count at 2.',
  ],
  forOf: [
    ['Names', 'Ava', 'Lee'],
    ['First letters', 'A', 'L'],
    ['Profile icon', 'AL'],
    'The loop adds the first letter of each name in order.',
  ],
  closure: [
    ['New Like button', '0'],
    ['First click', '0 + 1 = 1'],
    ['Second click', '1 + 1 = 2'],
    'The button remembers 1 after the first click and adds another on the second.',
  ],
  async: [
    ['Call save', 'save()'],
    ['Wait for promise', 'await'],
    ['Button label', 'Saved'],
    'The button can show Saved once the promise gives back the text.',
  ],
  'Promise.all': [
    ['Start both', 'Title', 'Chart'],
    ['Wait for both', 'Promise.all'],
    ['Report', 'Sales', '[4, 7]'],
    'Sales comes first in the result even if the chart loads faster.',
  ],
  join: [
    ['Page path', 'Home', 'Shoes', 'Boots'],
    ['Fill two gaps', ' / ', ' / '],
    ['Result', 'One string'],
    'The page shows “Home / Shoes / Boots” as one line of text.',
  ],
  remainder: [
    ['Last position', '4'],
    ['Tap Next', '4 + 1 = 5'],
    ['Wrap to start', '5 % 5 = 0'],
    'Five steps make a full lap, so the gallery returns to photo 0.',
  ],
  swap: [
    ['Cards', 'Mail', 'News', 'Maps'],
    ['Read ends first', 'Maps', 'Mail'],
    ['New layout', 'Maps', 'News', 'Mail'],
    'Saving both end cards first lets them trade places while News stays put.',
  ],
  ternary: [
    ['Menu open?', 'true'],
    ['Pick a label', '*Close', '~Open'],
    ['Button', 'Close'],
    'The menu is open, so the button shows the action that closes it.',
  ],
};

function conceptVisual(key, showCode = true) {
  const [first, middle, last, why] = conceptSteps[key];
  const figure = make('figure', undefined, 'conceptVisual');
  if (showCode) {
    const source =
      key === 'ternary'
        ? 'const isOpen = true;\nisOpen ? "Close" : "Open"'
        : topics[key].uiExample.replace(/\s+\/\/.*$/, '');
    const caption = make('figcaption');
    caption.append(make('code', source));
    figure.append(caption);
  }
  const row = make('ol');
  row.setAttribute('role', 'list');
  for (const [label, ...values] of [first, middle, last]) {
    const step = make('li'),
      tokens = make('div', undefined, 'cvTokens');
    for (const value of values) {
      const style = value.startsWith('*') ? 'cvFocus' : value.startsWith('~') ? 'cvDrop' : '';
      const token = make('span', style ? value.slice(1) : value, style);
      if (style === 'cvDrop') token.prepend(make('span', 'Excluded ', 'sr'));
      tokens.append(token);
    }
    step.append(make('span', label, 'cvLabel'), tokens);
    row.append(step);
  }
  figure.append(row, make('div', why, 'cvWhy'));
  return figure;
}
