try {
 const t=localStorage.getItem('exg-theme')
 const light=t?'light'===t:matchMedia('(prefers-color-scheme: light)').matches
 document.documentElement.dataset.theme=light?'light':'dark'
 document.getElementById('meta-theme-color').content=light?'#f8fafc':'#080b12'
} catch {}
