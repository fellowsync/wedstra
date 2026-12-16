// Wedstra backend connection (main process only - never exposed to the app window).
// Fill these in after you deploy backend/Code.gs as a Google Apps Script web app.
//   backendUrl   : the Web app URL it gives you (ends with /exec). Leave '' to run fully local.
//   sharedSecret : must match SHARED_SECRET in Code.gs. Ships inside the app (light anti-abuse only).
module.exports = { backendUrl: 'https://script.google.com/macros/s/AKfycbzcsQ7R82DpUfXsJynOQif9jYFBTZnJ1VMY_GDlxWIfIQnS4Z9odetLaYroVKJwN3CiyA/exec', sharedSecret: 'wedstra-clients' };