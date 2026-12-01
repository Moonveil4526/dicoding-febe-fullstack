if ("serviceWorker" in navigator) {
  navigator.serviceWorker.register("/DicodingCapstone/sw.js")
    .then(() => console.log("Service worker aktif"))
    .catch(err => console.error("SW gagal:", err));
}
