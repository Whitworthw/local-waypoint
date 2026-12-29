// Chrome, Edge and other browsers can translate a page. They swap each text for a <font> element, and
// React then updates a text that is no longer on the page. Without this file that ends in a blank page.
// Keep track of the swaps, and send each change to the element that took the text's place.
// Nothing is changed in a browser that doesn't translate the page.
const standIns = new WeakMap()
const isStandIn = (n) => n?.nodeName === 'FONT'
const { appendChild, insertBefore, removeChild } = Node.prototype
const nodeValue = Object.getOwnPropertyDescriptor(Node.prototype, 'nodeValue')

const standIn = (text) => {
  const font = text && !text.parentNode && standIns.get(text)
  return font?.parentNode ? font : null
}
// Put the original text back. The browser translates it again if it still has to.
const bringBack = (text) => {
  standIn(text)?.replaceWith(text)
  standIns.delete(text)
}
function install() {
  Node.prototype.removeChild = function (child) {
    bringBack(child)
    // The translation can also be gone, for example after “Show original”.
    if (child instanceof Text && !child.parentNode) return child
    return removeChild.call(this, child)
  }
  Node.prototype.insertBefore = function (child, before) {
    bringBack(child)
    bringBack(before)
    return insertBefore.call(this, child, before?.parentNode === this ? before : null)
  }
  Node.prototype.appendChild = function (child) {
    bringBack(child)
    return appendChild.call(this, child)
  }
  Object.defineProperty(Node.prototype, 'nodeValue', {
    ...nodeValue,
    set(value) {
      bringBack(this)
      nodeValue.set.call(this, value)
    },
  })
}
let installed = false
export function followTranslation(root = document) {
  const watch = new MutationObserver((records) => {
    for (const r of records)
      for (const text of r.removedNodes) {
        if (!(text instanceof Text) || text.parentNode) continue
        const font = [...r.addedNodes, r.previousSibling, r.nextSibling].find(isStandIn)
        if (!font) continue
        standIns.set(text, font)
        if (!installed) install()
        installed = true
      }
  })
  watch.observe(root, { childList: true, subtree: true })
  return watch
}
