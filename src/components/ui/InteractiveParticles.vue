<template>
  <canvas ref="canvasRef" class="absolute inset-0 w-full h-full pointer-events-auto"></canvas>
</template>

<script setup>
import { ref, onMounted, onUnmounted } from 'vue'

const canvasRef = ref(null)
let ctx = null
let animationFrameId = null
let particles = []
let mouse = { x: -1000, y: -1000 }

// Configuration
const SPACING = 30
const RADIUS = 1.5
const MOUSE_RADIUS = 120
const RETURN_SPEED = 0.05
const SCATTER_FORCE = 0.5

class Particle {
  constructor(x, y) {
    this.x = x
    this.y = y
    this.originX = x
    this.originY = y
    this.vx = 0
    this.vy = 0
  }

  update() {
    // Calculate distance from mouse
    const dx = mouse.x - this.x
    const dy = mouse.y - this.y
    const distance = Math.sqrt(dx * dx + dy * dy)

    if (distance < MOUSE_RADIUS) {
      // Scatter effect
      const angle = Math.atan2(dy, dx)
      const force = (MOUSE_RADIUS - distance) / MOUSE_RADIUS
      const pushX = Math.cos(angle) * force * SCATTER_FORCE * 20 // Stronger push
      const pushY = Math.sin(angle) * force * SCATTER_FORCE * 20
      
      this.vx -= pushX
      this.vy -= pushY
    }

    // Return to origin (elastic effect)
    const returnDx = this.originX - this.x
    const returnDy = this.originY - this.y
    
    this.vx += returnDx * RETURN_SPEED
    this.vy += returnDy * RETURN_SPEED
    
    // Damping
    this.vx *= 0.85
    this.vy *= 0.85

    this.x += this.vx
    this.y += this.vy
  }

  draw() {
    ctx.beginPath()
    ctx.arc(this.x, this.y, RADIUS, 0, Math.PI * 2)
    
    // Color based on displacement
    const dist = Math.sqrt((this.x - this.originX)**2 + (this.y - this.originY)**2)
    const opacity = Math.min(0.8, 0.2 + dist / 50)
    
    // Check for dark mode (simple check, can be improved with props)
    const isDark = document.documentElement.classList.contains('dark')
    ctx.fillStyle = isDark 
      ? `rgba(255, 255, 255, ${opacity})` 
      : `rgba(0, 0, 0, ${opacity})`
      
    ctx.fill()
  }
}

const init = () => {
  const canvas = canvasRef.value
  if (!canvas) return
  
  ctx = canvas.getContext('2d')
  canvas.width = window.innerWidth
  canvas.height = window.innerHeight

  particles = []
  // Create grid of particles
  for (let x = 0; x < canvas.width; x += SPACING) {
    for (let y = 0; y < canvas.height; y += SPACING) {
      particles.push(new Particle(x, y))
    }
  }
}

const animate = () => {
  if (!ctx) return
  ctx.clearRect(0, 0, canvasRef.value.width, canvasRef.value.height)
  
  particles.forEach(p => {
    p.update()
    p.draw()
  })
  
  animationFrameId = requestAnimationFrame(animate)
}

const handleMouseMove = (e) => {
  const rect = canvasRef.value.getBoundingClientRect()
  mouse.x = e.clientX - rect.left
  mouse.y = e.clientY - rect.top
}

const handleResize = () => {
  init()
}

onMounted(() => {
  init()
  animate()
  window.addEventListener('mousemove', handleMouseMove)
  window.addEventListener('resize', handleResize)
})

onUnmounted(() => {
  cancelAnimationFrame(animationFrameId)
  window.removeEventListener('mousemove', handleMouseMove)
  window.removeEventListener('resize', handleResize)
})
</script>
