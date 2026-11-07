import { onMounted, onBeforeUnmount, nextTick } from 'vue'

// Fades in every `.reveal` element when it scrolls into view.
export function useReveal() {
  let io
  onMounted(async () => {
    await nextTick()
    const els = document.querySelectorAll('.reveal')
    if (!('IntersectionObserver' in window)) {
      els.forEach((el) => el.classList.add('is-visible'))
      return
    }
    io = new IntersectionObserver((entries) => {
      entries.forEach((e) => {
        if (e.isIntersecting) { e.target.classList.add('is-visible'); io.unobserve(e.target) }
      })
    }, { threshold: 0.12 })
    els.forEach((el) => io.observe(el))
  })
  onBeforeUnmount(() => io?.disconnect())
}
