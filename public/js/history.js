async function loadHistory() {
  const res = await api('/api/history')
  const scans = await res.json()

  // Count of safe items out of scanned items
  const safe = scans.filter((s) => s.is_safe).length
  document.getElementById('summary').textContent =
    `${safe} of your last ${scans.length} scans were safe for you.`

  // Count of how many different products each ingredient on your list showed up in
  const counts = {}
  for (const s of scans) for (const f of s.flagged) counts[f] = (counts[f] ?? 0) + 1

  new Chart(document.getElementById('chart'), {
    type: 'bar',
    data: {
      labels: Object.keys(counts),
      datasets: [{ data: Object.values(counts), backgroundColor: 'red' }],
    },
    options: { plugins: { legend: { display: false } } },
  })

  // Creates allergen history list
  const list = document.getElementById('history')
  for (const s of scans) {
    const li = document.createElement('li')
    const status = document.createElement('strong')
    status.className = s.is_safe ? 'statusSafe' : 'statusUnsafe'
    status.textContent = s.is_safe ? 'Safe' : 'Unsafe'
    li.appendChild(status)
    li.appendChild(document.createTextNode(` ${s.product_name}`))
    const details = document.createElement('span')
    details.className = 'muted'
    details.textContent = ` ${s.flagged.join(', ')} - ${new Date(s.scanned_at).toLocaleDateString()}`
    li.appendChild(details)
    list.appendChild(li)
  }
}

loadHistory()