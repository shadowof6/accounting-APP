import { useRef, useEffect, useState, useCallback } from 'react'
import { Card, Button, Space, Statistic } from 'antd'
import { PlayCircleOutlined, PauseCircleOutlined, ReloadOutlined } from '@ant-design/icons'

// ── Game constants ──
const GRID_SIZE = 20        // 20×20 grid cells
const CELL_SIZE = 25        // each cell 25px
const CANVAS_SIZE = GRID_SIZE * CELL_SIZE  // 500px
const TICK_MS = 150         // snake moves every 150ms
const FOOD_COUNT = 5        // number of food items on screen
const SNAKE_WIDTH = 22      // snake body width (slightly less than cell, no gaps between adjacent cells)

type Point = { x: number; y: number }
type Direction = 'UP' | 'DOWN' | 'LEFT' | 'RIGHT'
type GameState = 'READY' | 'PLAYING' | 'PAUSED' | 'OVER'

const DIRECTION_VECTORS: Record<Direction, Point> = {
  UP:    { x: 0, y: -1 },
  DOWN:  { x: 0, y: 1 },
  LEFT:  { x: -1, y: 0 },
  RIGHT: { x: 1, y: 0 }
}

/** Generate multiple random food positions that don't overlap the snake */
function randomFoods(snake: Point[], count: number): Point[] {
  const occupied = new Set(snake.map(p => `${p.x},${p.y}`))
  const foods: Point[] = []
  for (let i = 0; i < count; i++) {
    let point: Point
    let tries = 0
    do {
      point = {
        x: Math.floor(Math.random() * GRID_SIZE),
        y: Math.floor(Math.random() * GRID_SIZE)
      }
      tries++
    } while (occupied.has(`${point.x},${point.y}`) && tries < 1000)
    occupied.add(`${point.x},${point.y}`)
    foods.push(point)
  }
  return foods
}

/** Initialize snake — 3 horizontal segments at center */
function initSnake(): Point[] {
  const startX = Math.floor(GRID_SIZE / 2)
  const startY = Math.floor(GRID_SIZE / 2)
  return [
    { x: startX, y: startY },
    { x: startX - 1, y: startY },
    { x: startX - 2, y: startY }
  ]
}

function SnakeGame(): JSX.Element {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const [gameState, setGameState] = useState<GameState>('READY')
  const [score, setScore] = useState(0)

  // Use refs for mutable game state to avoid stale closure issues
  const snakeRef = useRef<Point[]>(initSnake())
  const foodsRef = useRef<Point[]>(randomFoods(snakeRef.current, FOOD_COUNT))
  const directionRef = useRef<Direction>('RIGHT')
  const nextDirectionRef = useRef<Direction>('RIGHT')
  const tickTimerRef = useRef<ReturnType<typeof setInterval> | null>(null)

  // ── Drawing ──
  const draw = useCallback(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    const snake = snakeRef.current
    const foods = foodsRef.current

    // Background
    ctx.fillStyle = '#1a1a2e'
    ctx.fillRect(0, 0, CANVAS_SIZE, CANVAS_SIZE)

    // Grid lines
    ctx.strokeStyle = '#16213e'
    ctx.lineWidth = 0.5
    for (let i = 0; i <= GRID_SIZE; i++) {
      ctx.beginPath()
      ctx.moveTo(i * CELL_SIZE, 0)
      ctx.lineTo(i * CELL_SIZE, CANVAS_SIZE)
      ctx.stroke()
      ctx.beginPath()
      ctx.moveTo(0, i * CELL_SIZE)
      ctx.lineTo(CANVAS_SIZE, i * CELL_SIZE)
      ctx.stroke()
    }

    // Food items
    foods.forEach(food => {
      const fx = food.x * CELL_SIZE, fy = food.y * CELL_SIZE
      ctx.fillStyle = '#ff4757'
      ctx.beginPath()
      ctx.roundRect(fx + 3, fy + 3, CELL_SIZE - 6, CELL_SIZE - 6, 5)
      ctx.fill()
      ctx.fillStyle = 'rgba(255,255,255,0.35)'
      ctx.beginPath()
      ctx.arc(fx + 10, fy + 10, 3, 0, Math.PI * 2)
      ctx.fill()
    })

    // Snake body: drawn as a continuous stroke through cell centers
    if (snake.length > 0) {
      // Body path — connect centers from tail to head
      ctx.beginPath()
      // Start from tail
      const last = snake[snake.length - 1]
      ctx.moveTo(last.x * CELL_SIZE + CELL_SIZE / 2, last.y * CELL_SIZE + CELL_SIZE / 2)
      for (let i = snake.length - 2; i >= 0; i--) {
        const seg = snake[i]
        ctx.lineTo(seg.x * CELL_SIZE + CELL_SIZE / 2, seg.y * CELL_SIZE + CELL_SIZE / 2)
      }
      ctx.strokeStyle = '#2ed573'
      ctx.lineWidth = SNAKE_WIDTH
      ctx.lineCap = 'round'
      ctx.lineJoin = 'round'
      ctx.stroke()

      // Inner highlight (slightly thinner and brighter)
      ctx.beginPath()
      ctx.moveTo(last.x * CELL_SIZE + CELL_SIZE / 2, last.y * CELL_SIZE + CELL_SIZE / 2)
      for (let i = snake.length - 2; i >= 0; i--) {
        const seg = snake[i]
        ctx.lineTo(seg.x * CELL_SIZE + CELL_SIZE / 2, seg.y * CELL_SIZE + CELL_SIZE / 2)
      }
      ctx.strokeStyle = '#7bed9f'
      ctx.lineWidth = SNAKE_WIDTH - 6
      ctx.stroke()

      // Tail fade-out
      const tailGrad = ctx.createRadialGradient(
        last.x * CELL_SIZE + CELL_SIZE / 2, last.y * CELL_SIZE + CELL_SIZE / 2, 0,
        last.x * CELL_SIZE + CELL_SIZE / 2, last.y * CELL_SIZE + CELL_SIZE / 2, SNAKE_WIDTH / 2
      )
      tailGrad.addColorStop(0, 'rgba(26,26,46,1)')
      tailGrad.addColorStop(0.5, 'rgba(46,213,115,0.3)')
      tailGrad.addColorStop(1, 'rgba(46,213,115,0)')
      ctx.fillStyle = tailGrad
      ctx.beginPath()
      ctx.arc(last.x * CELL_SIZE + CELL_SIZE / 2, last.y * CELL_SIZE + CELL_SIZE / 2, SNAKE_WIDTH / 2, 0, Math.PI * 2)
      ctx.fill()

      // Head: rounded rect + eyes
      const hx = snake[0].x * CELL_SIZE, hy = snake[0].y * CELL_SIZE
      ctx.fillStyle = '#1abc9c'
      ctx.beginPath()
      ctx.roundRect(hx + 2, hy + 2, CELL_SIZE - 4, CELL_SIZE - 4, 6)
      ctx.fill()

      // Head highlight
      ctx.fillStyle = 'rgba(255,255,255,0.2)'
      ctx.beginPath()
      ctx.roundRect(hx + 4, hy + 4, CELL_SIZE - 10, CELL_SIZE - 12, 4)
      ctx.fill()

      // Eyes
      ctx.fillStyle = '#fff'
      const dir = directionRef.current
      const cx = hx + CELL_SIZE / 2, cy = hy + CELL_SIZE / 2
      const eyeR = 3
      let e1 = { x: cx - 5, y: cy - 4 }, e2 = { x: cx + 5, y: cy - 4 }
      if (dir === 'UP')    { e1 = { x: cx - 4, y: cy - 5 }; e2 = { x: cx + 4, y: cy - 5 } }
      if (dir === 'DOWN')  { e1 = { x: cx - 4, y: cy + 5 }; e2 = { x: cx + 4, y: cy + 5 } }
      if (dir === 'LEFT')  { e1 = { x: cx - 5, y: cy - 4 }; e2 = { x: cx - 5, y: cy + 4 } }
      if (dir === 'RIGHT') { e1 = { x: cx + 5, y: cy - 4 }; e2 = { x: cx + 5, y: cy + 4 } }
      ctx.beginPath(); ctx.arc(e1.x, e1.y, eyeR, 0, Math.PI * 2); ctx.fill()
      ctx.beginPath(); ctx.arc(e2.x, e2.y, eyeR, 0, Math.PI * 2); ctx.fill()
      // Pupils
      ctx.fillStyle = '#111'
      ctx.beginPath(); ctx.arc(e1.x, e1.y, 1.5, 0, Math.PI * 2); ctx.fill()
      ctx.beginPath(); ctx.arc(e2.x, e2.y, 1.5, 0, Math.PI * 2); ctx.fill()
    }

    // Pause / Game Over / Ready overlays
    if (gameState === 'PAUSED') {
      ctx.fillStyle = 'rgba(0,0,0,0.55)'
      ctx.fillRect(0, 0, CANVAS_SIZE, CANVAS_SIZE)
      ctx.fillStyle = '#fff'
      ctx.font = 'bold 28px sans-serif'
      ctx.textAlign = 'center'
      ctx.fillText('⏸ 已暂停', CANVAS_SIZE / 2, CANVAS_SIZE / 2)
    }
    if (gameState === 'OVER') {
      ctx.fillStyle = 'rgba(0,0,0,0.6)'
      ctx.fillRect(0, 0, CANVAS_SIZE, CANVAS_SIZE)
      ctx.fillStyle = '#ff4757'
      ctx.font = 'bold 32px sans-serif'
      ctx.textAlign = 'center'
      ctx.fillText('游戏结束', CANVAS_SIZE / 2, CANVAS_SIZE / 2 - 16)
      ctx.fillStyle = '#fff'
      ctx.font = '18px sans-serif'
      ctx.fillText(`得分: ${score}`, CANVAS_SIZE / 2, CANVAS_SIZE / 2 + 24)
    }
    if (gameState === 'READY') {
      ctx.fillStyle = 'rgba(0,0,0,0.45)'
      ctx.fillRect(0, 0, CANVAS_SIZE, CANVAS_SIZE)
      ctx.fillStyle = '#2ed573'
      ctx.font = 'bold 24px sans-serif'
      ctx.textAlign = 'center'
      ctx.fillText('🐍 准备开始', CANVAS_SIZE / 2, CANVAS_SIZE / 2 - 12)
      ctx.fillStyle = '#aaa'
      ctx.font = '15px sans-serif'
      ctx.fillText('按方向键或点击开始', CANVAS_SIZE / 2, CANVAS_SIZE / 2 + 24)
    }
  }, [gameState, score])

  // Game logic — executed once per tick
  const tick = useCallback(() => {
    const dir = nextDirectionRef.current
    directionRef.current = dir
    const vec = DIRECTION_VECTORS[dir]
    const head = snakeRef.current[0]
    const newHead: Point = { x: head.x + vec.x, y: head.y + vec.y }

    // Wall collision
    if (newHead.x < 0 || newHead.x >= GRID_SIZE || newHead.y < 0 || newHead.y >= GRID_SIZE) {
      setGameState('OVER')
      return
    }

    // Check food before building new snake, so we know whether to pop the tail
    const foods = foodsRef.current
    const ateIndex = foods.findIndex(f => f.x === newHead.x && f.y === newHead.y)
    const newSnake = [newHead, ...snakeRef.current]
    if (ateIndex === -1) {
      newSnake.pop() // no food eaten: remove tail before collision check
    }

    // Self-collision: check against the new snake (tail already removed if no food)
    if (newSnake.some((s, i) => i > 0 && s.x === newHead.x && s.y === newHead.y)) {
      setGameState('OVER')
      return
    }

    // Handle food
    if (ateIndex !== -1) {
      foods.splice(ateIndex, 1)
      const occupied = new Set(newSnake.map(p => `${p.x},${p.y}`))
      foods.forEach(f => occupied.add(`${f.x},${f.y}`))
      let newFood: Point
      let tries = 0
      do {
        newFood = {
          x: Math.floor(Math.random() * GRID_SIZE),
          y: Math.floor(Math.random() * GRID_SIZE)
        }
        tries++
      } while (occupied.has(`${newFood.x},${newFood.y}`) && tries < 1000)
      foods.push(newFood)
      foodsRef.current = foods
      setScore(s => s + 10)
    }
    snakeRef.current = newSnake
    draw()
  }, [draw])

  // Tick timer management
  const startTicking = useCallback(() => {
    if (tickTimerRef.current) clearInterval(tickTimerRef.current)
    tickTimerRef.current = setInterval(tick, TICK_MS)
  }, [tick])

  const stopTicking = useCallback(() => {
    if (tickTimerRef.current) {
      clearInterval(tickTimerRef.current)
      tickTimerRef.current = null
    }
  }, [])

  // React to game state changes: start/stop the tick timer
  useEffect(() => {
    if (gameState === 'PLAYING') {
      startTicking()
    } else {
      stopTicking()
    }
    return stopTicking
  }, [gameState, startTicking, stopTicking])

  // Action functions
  const startGame = useCallback((initDir: Direction = 'RIGHT') => {
    snakeRef.current = initSnake()
    directionRef.current = initDir
    nextDirectionRef.current = initDir
    foodsRef.current = randomFoods(snakeRef.current, FOOD_COUNT)
    setScore(0)
    setGameState('PLAYING')
    draw()
  }, [draw])

  const togglePause = useCallback(() => {
    setGameState(prev => prev === 'PLAYING' ? 'PAUSED' : 'PLAYING')
  }, [])

  const restart = useCallback(() => {
    stopTicking()
    snakeRef.current = initSnake()
    directionRef.current = 'RIGHT'
    nextDirectionRef.current = 'RIGHT'
    foodsRef.current = randomFoods(snakeRef.current, FOOD_COUNT)
    setScore(0)
    setGameState('READY')
    draw()
  }, [stopTicking, draw])

  // Keyboard input
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const opposite: Record<string, string> = {
        UP: 'DOWN', DOWN: 'UP', LEFT: 'RIGHT', RIGHT: 'LEFT'
      }

      let newDir: Direction | null = null
      if (e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W') newDir = 'UP'
      if (e.key === 'ArrowDown' || e.key === 's' || e.key === 'S') newDir = 'DOWN'
      if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') newDir = 'LEFT'
      if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') newDir = 'RIGHT'

      if (newDir) {
        e.preventDefault()
        // Prevent reverse: check both committed and buffered directions
        if (opposite[newDir] !== directionRef.current && opposite[newDir] !== nextDirectionRef.current) {
          nextDirectionRef.current = newDir
        }
        // Start game with the pressed direction on READY / OVER
        if (gameState === 'READY' || gameState === 'OVER') {
          startGame(newDir)
        }
      }

      // Space toggles pause / starts game
      if (e.key === ' ') {
        e.preventDefault()
        if (gameState === 'PLAYING' || gameState === 'PAUSED') {
          togglePause()
        }
        if (gameState === 'READY' || gameState === 'OVER') {
          startGame()
        }
      }
    }

    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [gameState, startGame, togglePause])

  // Initial draw
  useEffect(() => { draw() }, [draw])

  return (
    <Card
      title="🐍 贪吃蛇"
      extra={
        <Space>
          <Statistic value={score} prefix="得分:" valueStyle={{ fontSize: 18, color: '#2ed573' }} />
        </Space>
      }
      style={{ maxWidth: CANVAS_SIZE + 80, margin: '0 auto' }}
    >
      <canvas
        ref={canvasRef}
        width={CANVAS_SIZE}
        height={CANVAS_SIZE}
        style={{
          display: 'block',
          margin: '0 auto',
          borderRadius: 8,
          boxShadow: '0 4px 20px rgba(0,0,0,0.3)',
          cursor: 'pointer'
        }}
        onClick={() => {
          if (gameState === 'PLAYING') togglePause()
          else startGame()
        }}
      />

      <div style={{ textAlign: 'center', marginTop: 16 }}>
        <Space size={12}>
          {gameState === 'READY' || gameState === 'OVER' ? (
            <Button type="primary" icon={<PlayCircleOutlined />} onClick={startGame}>
              开始游戏
            </Button>
          ) : (
            <Button icon={gameState === 'PLAYING' ? <PauseCircleOutlined /> : <PlayCircleOutlined />}
              onClick={togglePause}>
              {gameState === 'PLAYING' ? '暂停' : '继续'}
            </Button>
          )}
          <Button icon={<ReloadOutlined />} onClick={restart}>重新开始</Button>
        </Space>
      </div>

      <div style={{
        textAlign: 'center',
        marginTop: 12,
        color: '#999',
        fontSize: 13
      }}>
        方向键 / WASD 控制方向 · 空格键暂停 · 点击画面开始/暂停
      </div>
    </Card>
  )
}

export default SnakeGame