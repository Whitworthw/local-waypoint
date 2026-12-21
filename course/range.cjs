// Dusk over the pass. Fixed seed keeps the skyline and trail consistent on refresh.
module.exports = function range() {
  let seed = 8901
  const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647
  const many = (n, render) => Array.from({ length: n }, (_, i) => render(i)).join('')
  const stars = many(106, (i) => {
    const x = ~~(rand() * 870 + 290),
      y = ~~(rand() * 146),
      r = rand() * 1.05 + 0.28
    return i % 14 === 0
      ? '<path transform="translate(' + x + ' ' + y + ')" d="M0 -4 1 -1 4 0 1 1 0 4 -1 1 -4 0 -1 -1Z"/>'
      : '<circle cx="' +
          x +
          '" cy="' +
          y +
          '" r="' +
          r.toFixed(1) +
          '" opacity="' +
          (0.2 + rand() * 0.8).toFixed(1) +
          '"/>'
  })
  function wood(points, color, min, max, step) {
    let trees = ''
    for (let n = 1; n < points.length; n++) {
      const [x, y] = points[n - 1],
        [a, b] = points[n]
      for (let i = x; i < a; i += step * (0.55 + rand())) {
        const h = min + (max - min) * rand(),
          base = y + ((b - y) * (i - x)) / (a - x)
        trees +=
          '<use href="#fir" transform="translate(' +
          Math.round(i) +
          ' ' +
          Math.round(base + 1) +
          ') scale(' +
          ((h / 100) * (0.65 + 0.55 * rand())).toFixed(2) +
          ' ' +
          (h / 100).toFixed(2) +
          ')"/>'
      }
    }
    return '<g fill="' + color + '">' + trees + '<path d="M' + points.join(' ') + 'V300H0Z"/></g>'
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1160 286" preserveAspectRatio="none">
 <defs>
 <linearGradient id="night" x2="0" y2="1">
 <stop stop-color="#28264f"/><stop offset=".29" stop-color="#51478a"/><stop offset=".53" stop-color="#b779a0"/><stop offset=".74" stop-color="#ffaf87"/><stop offset="1" stop-color="#776198"/>
 </linearGradient>
 <radialGradient id="light"><stop stop-color="#ffd291"/><stop offset=".41" stop-color="#ff9375" stop-opacity=".67"/><stop offset="1" stop-color="#e77883" stop-opacity="0"/></radialGradient>
 <linearGradient id="sun" x2="0" y2="1"><stop stop-color="#fff6d2"/><stop offset="1" stop-color="#ffc897"/></linearGradient>
 <linearGradient id="mt" x2=".25" y2="1"><stop stop-color="#514b87"/><stop offset="1" stop-color="#211f48"/></linearGradient>
 <linearGradient id="trail" x2="0" y2="1"><stop stop-color="#ffb181"/><stop offset="1" stop-color="#ee93b1"/></linearGradient>
 <linearGradient id="shade"><stop stop-color="#212135"/><stop offset=".28" stop-color="#212135"/><stop offset=".45" stop-color="#212135" stop-opacity=".89"/><stop offset=".64" stop-color="#212135" stop-opacity=".16"/><stop offset=".83" stop-color="#212135" stop-opacity="0"/></linearGradient>
 <path id="fir" d="M0 -100 -4 -81 -2 -83 -8 -69 -4 -71 -12 -55 -7 -57 -10 -49 -16 -43 -9 -45 -14 -35 -19 -29 -9 -33 -14 -21 -23 -11 -3 -16 -3 0 3 0 3 -16 23 -11 16 -21 11 -31 19 -28 11 -43 16 -41 8 -58 12 -55 4 -71 8 -69 2 -85 4 -82Z"/>
 </defs>
 <path fill="url(#night)" d="M0 0H1160V286H0z"/>
 <ellipse fill="url(#light)" cx="821" cy="144" rx="272" ry="161"/>
 <g fill="#ffe9e6">${stars}</g>
 <path d="m682 62 85-41-78 40Z" fill="#f6cdde" opacity=".54"/>
 <circle cx="682" cy="62" r="1.6" fill="#fff3ca"/>
 <circle cx="818" cy="126" r="55" fill="#ffcc90" opacity=".12"/>
 <circle cx="818" cy="126" r="46" fill="url(#sun)"/>
 <g fill="#ffc3b5" opacity=".44">
 <path d="M581 101h144l-48-4-14-5-25 4-2-1-28 5ZM1050 63h108l-8-2-34-1-14-4-24 4ZM746 127h63l-15-2-42-1ZM909 107h-68l18-4 29 1 9-3 21 4 23 1Z"/>
 <path d="M737 116h-60l23-3h22ZM646 140h129l-78-6ZM946 72h-92l31-2 13-5 17 3 10 2Z"/></g>
 <path fill="#976397" d="M350 162 592 123 615 140 650 127 671 134 693 110 712 134 725 129 748 151 771 137 790 149 804 145 821 159 877 108 909 138 951 119 1107 80 1160 90V289H350Z"/>
 <path fill="#745c99" d="m360 180 255-68 24 18 13-5 38 25 9-5 44 28 41-20 14 8 21-14 17 7 107-36 218-44v218H360Z"/>
 <path fill="url(#mt)" d="M346 201 538 153 587 116 610 120 646 91 656 94 666 88 687 114 699 120 732 154 755 164 798 188 848 153 863 153 886 131 898 134 931 96 947 90 974 55 988 70 995 68 1027 101 1046 94 1068 109 1090 85 1102 89 1120 72 1160 83V286H346Z"/>
 <path fill="#8e7bc0" d="m974 55-13 38-15 5-11 23-40 38 17-23-21 7 40-47 16-6ZM995 68l8 32-10-12-17-26 12 8ZM1046 94l-1 17-17 16 5-16-12-5 6-5ZM1120 72l-20 34-27 18 17-39 12 4Z"/>
 <path fill="#ffc1ac" d="m974 55-18 28-6 2-7 14-12 3-33 32 33-38 16-6ZM974 55l14 15 7-2 32 33-17-10-14-14-6 1-6-9-4 1ZM1046 94l-15 14-4-7Z"/>
 <path fill="#685895" d="m666 88 19 43 14 3 21 31-32-21-17-24-7 4-8-24-18 25-48 27 56-61 10 3Z"/>
 <path fill="#e997b1" d="m666 88 21 26 12 6 33 34-29-22-8-8-9-3-13-18-10-6-7 3-12-4 2-5 10 3Z"/>
 <path fill="#292952" d="M380 193 628 136 694 180 728 177 788 200 895 160 924 153 982 115 1026 159 1073 124 1160 97V288H380Z"/>
 ${wood(
   [
     [361, 151],
     [551, 150],
     [671, 184],
     [706, 184],
     [811, 210],
     [924, 174],
     [983, 145],
     [1028, 131],
     [1077, 146],
     [1160, 91],
   ],
   '#383365',
   4,
   19,
   4,
 )}
 <path fill="#6960a4" d="M674 202 855 203 894 194 1058 200 1058 291H671Z"/>
 <path fill="#fdad9a" d="M745 203h142l-35 3-32 1 30 2-5 3-46 1 17 2-21 3-37-4 40-3-6-2 18-1Z"/>
 ${wood(
   [
     [390, 163],
     [558, 157],
     [642, 184],
     [729, 199],
     [786, 226],
     [857, 225],
     [915, 201],
     [982, 173],
     [1040, 174],
     [1082, 171],
     [1160, 138],
   ],
   '#25254e',
   6,
   32,
   5,
 )}
 <path fill="#1e1e3c" d="M466 206 667 225 739 242 793 239 868 225 972 213 1012 238 1160 182V290H466Z"/>
 <path fill="url(#trail)" d="M947 212Q894 224 840 232T838 244C906 254 882 263 791 290H740C857 264 893 256 820 247S891 223 947 212"/>
 ${wood(
   [
     [375, 180],
     [504, 145],
     [575, 189],
     [618, 192],
     [702, 235],
     [759, 259],
     [806, 291],
     [838, 302],
     [952, 249],
     [1033, 232],
     [1106, 185],
     [1160, 171],
   ],
   '#171930',
   11,
   57,
   9,
 )}
 <g fill="#13162d"><use href="#fir" transform="translate(1135 238) scale(1.45 1.78)"/><use href="#fir" transform="translate(1092 251) scale(.98 1.36)"/><use href="#fir" transform="translate(1057 260) scale(.67 .88)"/><use href="#fir" transform="translate(588 245) scale(.74 1.11)"/><use href="#fir" transform="translate(636 260) scale(.84 1.13)"/></g>
 <path fill="#14162c" d="m781 289 145-34 54-17 45-3 56-15 79-22v91z"/>
 <g transform="translate(974 55)">
 <path stroke="#f2d6ba" stroke-width="1.8" d="M0 2V-33"/><path fill="#ffbb85" d="M1-32c10-4 15 7 29 3-9 12-21 3-29 10Z"/></g>
 <path d="M0 0H1160V286H0Z" fill="url(#shade)"/>
 </svg>`
}
