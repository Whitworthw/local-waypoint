'use strict';

// Copying sections of a list, then inserting, removing and moving items on a copy.
const sliceReps = {
  slice: [
    [
      'Copy the full tab list with slice. Return a new list in the same order.',
      (tabs) => tabs.slice(),
      [[['Mail', 'Chat']], [[]], [['A', 'A', 'B']]],
      'Calling slice without positions copies the whole list.',
    ],
    [
      'A search box has room for three suggestions. Return up to the first three labels in order.',
      (labels) => labels.slice(0, 3),
      [[['Map', 'Mail', 'Meet', 'More']], [['Go']], [[]]],
      'Start at zero. The stopping position is the first item you leave out.',
    ],
    [
      'The first photo is already on the cover. Return the remaining photos in order.',
      (photos) => photos.slice(1),
      [[['a', 'b', 'c']], [['a']], [[]]],
      'Give only a start position to copy through the end.',
    ],
    [
      'A chat preview needs the last two messages, oldest first. The messages already run from oldest to newest.',
      (messages) => messages.slice(-2),
      [[['Hi', 'Hello', 'Bye']], [['Only']], [[]]],
      'A negative start counts back from the end. The copied items keep their order.',
    ],
    [
      'Hide the current page from a navigation path. It is always the last item. Return the earlier pages or an empty list.',
      (path) => path.slice(0, -1),
      [[['Home', 'Store', 'Shoes']], [['Home']], [[]]],
      'A stop of -1 leaves out the last page.',
    ],
    [
      'Return the cards from position first through position last, including both. Count from zero. Both positions are valid and first never exceeds last.',
      (cards, first, last) => cards.slice(first, last + 1),
      [
        [['A', 'B', 'C', 'D'], 1, 2],
        [[4, 5, 6], 0, 0],
        [[7, 8, 9], 1, 2],
      ],
      'Add one to the last position you want because slice stops before its second input.',
    ],
    [
      'A search page holds up to size results. Pages start at 1. Return the results for page or an empty list beyond the last page. Both numbers are positive.',
      (results, page, size) => {
        const start = (page - 1) * size;
        return results.slice(start, start + size);
      },
      [
        [[1, 2, 3, 4, 5], 2, 2],
        [[1, 2, 3], 2, 2],
        [[1, 2], 3, 1],
      ],
      'Subtract one from the page number to count how many full pages to skip.',
    ],
    [
      'Return the newest count alerts in their original order. The list runs from oldest to newest. Zero means no alerts. Count is never negative.',
      (alerts, count) => (count === 0 ? [] : alerts.slice(-count)),
      [
        [['A', 'B', 'C'], 2],
        [['A', 'B'], 0],
        [['A'], 4],
      ],
      'Check zero first because slice treats negative zero as a start at the beginning.',
    ],
    [
      'Show the selected photo and its nearest neighbor on each side, in order. Skip any missing neighbor. The selected index is valid and starts at zero.',
      (photos, index) => photos.slice(Math.max(0, index - 1), index + 2),
      [
        [['A', 'B', 'C', 'D'], 2],
        [[5, 6, 7], 0],
        [[2, 3, 4], 2],
      ],
      'Keep the start at zero or higher so the first photo never wraps around to the end.',
    ],
    [
      'Rotate a banner list left by steps places. Move the first banners to the end in order. Allow multiple laps or an empty list. Steps is a nonnegative whole number.',
      (banners, steps) => {
        const cut = banners.length ? steps % banners.length : 0;
        return banners.slice(cut).concat(banners.slice(0, cut));
      },
      [
        [['A', 'B', 'C', 'D'], 2],
        [[1, 2, 3], 7],
        [[], 3],
      ],
      'Skip full turns first. The two slices then trade places without changing the original list.',
    ],
  ],
  splice: [
    [
      'Close the first tab with splice. Return the remaining tabs in order. The list may be empty.',
      (tabs) => {
        const copy = [...tabs];
        copy.splice(0, 1);
        return copy;
      },
      [[['Home', 'Store', 'Cart']], [['Home']], [[]]],
      'Use splice on a copy and return that copy to show the tabs still open.',
    ],
    [
      'An Undo button needs a list of the photos you removed. Starting at index, remove up to count photos and return only those photos. Count from zero.',
      (photos, index, count) => {
        const copy = [...photos];
        return copy.splice(index, count);
      },
      [
        [['A', 'B', 'C', 'D'], 1, 2],
        [[4, 8], 1, 5],
        [[7, 9], 0, 0],
      ],
      'The value returned by splice is a list of removed items, even when you remove only one.',
    ],
    [
      'Open a tab at index without closing any other tabs. Return the new list. Count from zero. The index can equal the list length.',
      (tabs, index, tab) => {
        const copy = [...tabs];
        copy.splice(index, 0, tab);
        return copy;
      },
      [
        [['A', 'C'], 1, 'B'],
        [['B', 'C'], 0, 'A'],
        [[], 0, 'New'],
      ],
      'A removal count of zero makes room for the new tab without deleting anything.',
    ],
    [
      'Replace the card at index with replacement. Return the updated list, keeping all other cards in place. The index is valid and starts at zero.',
      (cards, index, replacement) => {
        const copy = [...cards];
        copy.splice(index, 1, replacement);
        return copy;
      },
      [
        [['a', 'b', 'c'], 1, 'x'],
        [[7], 0, 4],
        [[3, 9], 1, 5],
      ],
      'Remove one card and add one at the same position to keep the list length unchanged.',
    ],
    [
      'Close every tab to the right of the active tab. Return the tabs that stay open. The active index is valid and starts at zero.',
      (tabs, active) => {
        const copy = [...tabs];
        copy.splice(active + 1);
        return copy;
      },
      [
        [['A', 'B', 'C', 'D'], 1],
        [[1, 2], 1],
        [['Home', 'Help'], 0],
      ],
      'With no removal count, splice removes everything from the start position onward.',
    ],
    [
      'Insert a group of new photos at index. Keep each photo separate and in order. Return the new list. Count from zero. The index can equal the list length.',
      (photos, index, group) => {
        const copy = [...photos];
        copy.splice(index, 0, ...group);
        return copy;
      },
      [
        [['A', 'D'], 1, ['B', 'C']],
        [[1], 1, [2, 3]],
        [[1, 2], 0, []],
      ],
      'The three dots give splice each photo separately so the group stays flat.',
    ],
    [
      'Pin the first matching tab ID to the front. Return a copy in the same order if the ID is missing. Keep the other tabs in order.',
      (tabs, id) => {
        const copy = [...tabs];
        const i = copy.indexOf(id);
        if (i > 0) {
          copy.splice(i, 1);
          copy.splice(0, 0, id);
        }
        return copy;
      },
      [
        [['A', 'B', 'C', 'D'], 'C'],
        [['A', 'B'], 'X'],
        [[2, 4, 2], 2],
      ],
      'Find the tab before removing it. An index of -1 would otherwise remove the last tab.',
    ],
    [
      'Move the card at start to its final position, destination. Return a new list and let the other cards slide over. Both positions are valid and start at zero.',
      (cards, start, destination) => {
        const copy = [...cards];
        const [card] = copy.splice(start, 1);
        copy.splice(destination, 0, card);
        return copy;
      },
      [
        [['A', 'B', 'C', 'D'], 0, 2],
        [[1, 2, 3, 4], 3, 1],
        [[7, 8], 1, 1],
      ],
      'The destination already names the final position. Use it directly after removing the card.',
    ],
    [
      'Move count rows beginning at start. The first moved row should end up at destination. Keep the group in order. Positions are valid and start at zero. Return a new list.',
      (rows, start, count, destination) => {
        const copy = [...rows];
        const group = copy.splice(start, count);
        copy.splice(destination, 0, ...group);
        return copy;
      },
      [
        [[1, 2, 3, 4, 5], 1, 2, 3],
        [['A', 'B', 'C', 'D'], 2, 2, 0],
        [[6, 7, 8], 0, 1, 0],
      ],
      'Save the removed group, then spread it back into the list at its new starting position.',
    ],
    [
      'Move tab drag just before tab target. IDs are unique. If either ID is missing or both match, keep the order. Return a new list.',
      (tabs, drag, target) => {
        const copy = [...tabs];
        const i = copy.indexOf(drag);
        if (i >= 0 && drag !== target && copy.includes(target)) {
          copy.splice(i, 1);
          copy.splice(copy.indexOf(target), 0, drag);
        }
        return copy;
      },
      [
        [['A', 'B', 'C', 'D'], 'A', 'D'],
        [['A', 'B', 'C'], 'C', 'A'],
        [['A', 'B', 'C'], 'A', 'X'],
      ],
      'Look up the target again after removing the dragged tab because its position may have changed.',
    ],
  ],
};
