// Creates ID for user so list and history is saved, no login required
let visitorId = localStorage.getItem('safescanVisitorId')
if (!visitorId) {
  visitorId = Array.from(crypto.getRandomValues(new Uint8Array(16)), (b) => b.toString(16).padStart(2, '0')).join('')
  localStorage.setItem('safescanVisitorId', visitorId)
}

// Sends the visitor ID to the back end
function api(url, options = {}) {
  options.headers = Object.assign({ 'sendVisitorId': visitorId }, options.headers)
  return fetch(url, options)
}