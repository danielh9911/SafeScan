// Allergen List (some are umbrella categories)
const COMMON = ['milk', 'egg', 'peanut', 'soy', 'wheat', 'tree nuts', 'shellfish', 'fish',
  'sesame', 'gluten', 'mustard', 'celery', 'lupin', 'sulphites']

// Suggestions for the manual add box
const SUGGESTIONS = ['palm oil', 'corn', 'coconut', 'gelatin', 'aspartame', 'sucralose', 'msg',
  'caffeine', 'alcohol', 'lactose', 'casein', 'whey', 'oats', 'barley', 'rye', 'yeast',
  'soy lecithin', 'high fructose corn syrup', 'carrageenan', 'red 40', 'yellow 5', 'nitrites',
  'pork', 'beef', 'chocolate', 'cocoa', 'honey', 'peas', 'lentils', 'chickpeas', 'kiwi',
  'banana', 'strawberry', 'tomato', 'garlic', 'onion', 'cinnamon', 'vinegar']

const allergenButtons = document.getElementById('allergenButtons')
const customInput = document.getElementById('custom')
const addBtn = document.getElementById('addBtn')
const addForm = document.getElementById('addForm')
const suggestionList = document.getElementById('suggestionList')

// Shows suggestions
function showMatches() {
  suggestionList.innerHTML = ''
  const typed = customInput.value.trim().toLowerCase()
  if (!typed) return
  const matches = SUGGESTIONS.filter((s) => s.includes(typed) && s !== typed).slice(0, 6)
  for (const match of matches) {
    const item = document.createElement('li')
    item.textContent = match
    item.addEventListener('click', () => {
      customInput.value = match
      suggestionList.innerHTML = ''
      addBtn.disabled = false
      customInput.focus()
    })
    suggestionList.appendChild(item)
  }
}

let avoid = []

// Creates allergen buttons
function render() {
  allergenButtons.innerHTML = ''
  for (const term of new Set(COMMON.concat(avoid))) {
    const allergenButton = document.createElement('button')
    allergenButton.className = avoid.includes(term) ? 'allergenButton on' : 'allergenButton off'
    allergenButton.textContent = term
    allergenButton.addEventListener('click', () => toggle(term))
    allergenButtons.appendChild(allergenButton)
  }
}

// Saves allergen list/buttons to database
function save(next) {
  avoid = next
  render()
  api('/api/preferences', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ avoid: next }),
  })
}

function toggle(term) {
  save(avoid.includes(term) ? avoid.filter((t) => t !== term) : avoid.concat(term))
}

// Figures out how close spelling is to a word
function distance(a, b) {
  let previous = Array.from({ length: b.length + 1 }, (_, i) => i)
  for (let i = 1; i <= a.length; i++) {
    const current = [i]
    for (let j = 1; j <= b.length; j++) {
      const change = a[i - 1] === b[j - 1] ? 0 : 1
      current[j] = Math.min(previous[j] + 1, current[j - 1] + 1, previous[j - 1] + change)
    }
    previous = current
  }
  return previous[b.length]
}

// Finds closest match in case of mispelling
function closestMatch(term) {
  let best = null
  let bestDistance = Infinity
  for (const word of COMMON.concat(SUGGESTIONS)) {
    const d = distance(term, word)
    if (d < bestDistance) {
      best = word
      bestDistance = d
    }
  }
  const allowed = term.length <= 4 ? 1 : 2
  return bestDistance > 0 && bestDistance <= allowed ? best : null
}

function hideSuggestion() {
  const box = document.getElementById('didYouMean')
  if (box) box.remove()
}

// Shows did you mean suggestions
function showSuggestion(term, match) {
  const box = document.createElement('p')
  box.id = 'didYouMean'
  box.textContent = `Did you mean "${match}"?`
  const useMatch = document.createElement('button')
  useMatch.textContent = `Use ${match}`
  useMatch.addEventListener('click', () => addTerm(match))
  const useTyped = document.createElement('button')
  useTyped.textContent = `Add "${term}" anyway`
  useTyped.addEventListener('click', () => addTerm(term))
  box.appendChild(useMatch)
  box.appendChild(useTyped)
  addForm.after(box)
}

function addTerm(term) {
  hideSuggestion()
  toggle(term)
  customInput.value = ''
  addBtn.disabled = true
}

// Typing an allergen makes it a button
customInput.addEventListener('input', () => {
  addBtn.disabled = !customInput.value.trim()
  hideSuggestion()
  showMatches()
})

addForm.addEventListener('submit', (e) => {
  e.preventDefault()
  const term = customInput.value.trim().toLowerCase()
  if (!term) return
  hideSuggestion()
  suggestionList.innerHTML = ''
  const match = closestMatch(term)
  if (match) showSuggestion(term, match)
  else addTerm(term)
})

render()

// Load saved list
api('/api/preferences')
  .then((res) => res.json())
  .then((data) => {
    if (!Array.isArray(data.avoid)) throw new Error(data.error)
    avoid = data.avoid
    render()
  })
  .catch(() => {
    const msg = document.createElement('p')
    msg.className = 'error'
    msg.textContent = 'Could not load your saved list.'
    allergenButtons.before(msg)
  })