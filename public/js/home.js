const codeInput = document.getElementById('code')
const checkBtn = document.getElementById('checkBtn')
const errorBox = document.getElementById('error')
const matchesBox = document.getElementById('matches')
const resultBox = document.getElementById('result')

function showError(message) {
  errorBox.textContent = message
  errorBox.hidden = !message
}

function clearOutput() {
  showError('')
  matchesBox.innerHTML = ''
  resultBox.hidden = true
}

// Look up a barcode and show results
async function check(barcode) {
  codeInput.value = barcode
  checkBtn.disabled = false
  clearOutput()
  const res = await api(`/api/product/${encodeURIComponent(barcode)}`)
  const data = await res.json()
  if (res.ok) showResult(data)
  else showError(data.error)
}

// Typing product name searches Open Food Facts by name. Results show a list sorted with the most products with the most information first
// Products with no allergen, trace or ingredient information are shown in a seperate group toward the bottom
async function search(name) {
  clearOutput()
  const res = await api(`/api/search?q=${encodeURIComponent(name)}`)
  const data = await res.json()
  if (!res.ok) return showError(data.error)
  if (data.length === 0) return showError('No products found with that name.')

  const withInfo = data.filter((p) => p.infoCount > 0)
  const noInfo = data.filter((p) => p.infoCount === 0)
  if (withInfo.length > 0) matchesBox.appendChild(resultList(withInfo))
  if (noInfo.length > 0) {
    const heading = document.createElement('h3')
    heading.textContent = 'No information listed'
    matchesBox.appendChild(heading)
    matchesBox.appendChild(resultList(noInfo))
  }
}

// One row per product with picture, name, barcode number, brand, and what information it has.
function resultList(products) {
  const list = document.createElement('ul')
  list.className = 'results'
  for (const p of products) {
    const item = document.createElement('li')
    const button = document.createElement('button')
    button.className = 'resultItem'
    button.addEventListener('click', () => check(p.code))

    const img = document.createElement('img')
    if (p.image) img.src = p.image
    button.appendChild(img)

    const text = document.createElement('div')
    const title = document.createElement('strong')
    title.textContent = p.product_name || 'Unnamed product'
    text.appendChild(title)
    const code = document.createElement('span')
    code.className = 'muted code'
    code.textContent = ` - ${p.code}`
    text.appendChild(code)
    if (p.brands) {
      const brand = document.createElement('div')
      brand.className = 'muted'
      brand.textContent = p.brands
      text.appendChild(brand)
    }

    const tags = document.createElement('div')
    tags.className = 'tags'
    const labels = p.infoCount === 0
      ? [['No information listed', 'tag missing']]
      : [['Allergens', p.has.allergens], ['Traces', p.has.traces], ['Ingredients', p.has.ingredients]]
          .map(([label, present]) => [present ? label : `${label}: none listed`, present ? 'tag ok' : 'tag'])
    for (const [label, className] of labels) {
      const tag = document.createElement('span')
      tag.className = className
      tag.textContent = label
      tags.appendChild(tag)
    }
    text.appendChild(tags)
    button.appendChild(text)
    item.appendChild(button)
    list.appendChild(item)
  }
  return list
}

// Shows results
function showResult(r) {
  resultBox.className = r.safe ? 'result' : 'result warn'
  document.getElementById('verdict').textContent = r.safe ? 'Nothing from your list' : 'Warning: Found items from your list'
  document.getElementById('contains').textContent = `Contains: ${r.contains.join(', ')}`
  document.getElementById('contains').hidden = r.contains.length === 0
  document.getElementById('mayContain').textContent = `May contain traces: ${r.mayContain.join(', ')}`
  document.getElementById('mayContain').hidden = r.mayContain.length === 0
  document.getElementById('productImg').hidden = !r.image
  if (r.image) document.getElementById('productImg').src = r.image
  document.getElementById('productName').textContent = r.name
  document.getElementById('productCode').textContent = ` - ${r.barcode}`
  document.getElementById('allergens').textContent = r.allergens.join(', ') || 'None listed'
  document.getElementById('traces').textContent = r.traces.join(', ') || 'None listed'
  document.getElementById('ingredients').textContent = r.ingredients || 'Not available'
  // Warning if a section is empty since information is missing
  document.getElementById('missingInfo').hidden = r.allergens.length > 0 && r.traces.length > 0 && Boolean(r.ingredients)
  resultBox.hidden = false
  // Draws product barcode
  const formats = { 13: 'EAN13', 12: 'UPC', 8: 'EAN8' }
  document.getElementById('barcode').innerHTML = ''
  JsBarcode('#barcode', r.barcode, { format: formats[r.barcode.length] || 'CODE128', height: 50 })
}

codeInput.addEventListener('input', () => { checkBtn.disabled = !codeInput.value })

document.getElementById('checkForm').addEventListener('submit', (e) => {
  e.preventDefault()
  const code = codeInput.value.trim()
  if (!code) return
  if (/^\d+$/.test(code)) check(code)
  else search(code)
})