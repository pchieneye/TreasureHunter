"use client"

import type React from "react"
import { useEffect, useRef, useState, useCallback } from "react"


// Custom hook for window size
const useWindowSize = () => {
  const [windowSize, setWindowSize] = useState({
    width: typeof window !== 'undefined' ? window.innerWidth : 800,
    height: typeof window !== 'undefined' ? window.innerHeight : 600,
  })

  useEffect(() => {
    const handleResize = () => {
      setWindowSize({
        width: window.innerWidth,
        height: window.innerHeight,
      })
    }

    window.addEventListener('resize', handleResize)
    handleResize()
    return () => window.removeEventListener('resize', handleResize)
  }, [])

  return windowSize
}

// Check if device is mobile
const isMobileDevice = () => {
  if (typeof window === 'undefined') return false
  return window.innerWidth < 768 || 'ontouchstart' in window
}

// Scene types
type SceneType = "forest" | "desert" | "snow" | "night"

interface SceneConfig {
  name: string
  emoji: string
  background: string
  backgroundImage?: string // Optional background image
  platformColors: [string, string, string] // [ground, middle, top]
  groundColor: string
  description: string
}

const SCENES: Record<SceneType, SceneConfig> = {
  forest: {
    name: "Jungle Ruins",
    emoji: "🌴",
    background: "linear-gradient(180deg, #1a472a 0%, #2d5a27 30%, #1e3d1a 70%, #0d1f0a 100%)",
    backgroundImage: "/treasure_hunter_assets/images/jungle_ruins_parallax_background_16bit.png",
    platformColors: [
      "from-slate-500 via-slate-400 to-slate-500",
      "from-cyan-400 via-cyan-300 to-cyan-400",
      "from-white via-blue-100 to-white",
    ],
    groundColor: "from-slate-600 via-slate-500 to-slate-600",
    description: "Ancient jungle temple",
  },
  desert: {
    name: "Sky Ruins",
    emoji: "☁️",
    background: "linear-gradient(180deg, #87ceeb 0%, #b0d4f1 30%, #e0f0ff 70%, #fff 100%)",
    backgroundImage: "/treasure_hunter_assets/images/floating_sky_ruins_parallax_background_16bit.png",
    platformColors: [
      "from-amber-800 via-amber-700 to-amber-800",
      "from-green-700 via-green-600 to-green-700",
      "from-emerald-600 via-emerald-500 to-emerald-600",
    ],
    groundColor: "from-amber-900 via-amber-800 to-amber-900",
    description: "Floating sky platforms",
  },
  snow: {
    name: "Cave Temple",
    emoji: "🏛️",
    background: "linear-gradient(180deg, #1a1a2e 0%, #2d2d5a 30%, #1a1a3e 70%, #0a0a1a 100%)",
    backgroundImage: "/treasure_hunter_assets/images/underground_cave_temple_background_16bit.png",
    platformColors: [
      "from-amber-500 via-amber-400 to-amber-500",
      "from-yellow-500 via-yellow-400 to-yellow-500",
      "from-orange-400 via-yellow-300 to-orange-400",
    ],
    groundColor: "from-amber-700 via-amber-600 to-amber-700",
    description: "Underground temple",
  },
  night: {
    name: "Temple Ruins",
    emoji: "🗿",
    background: "linear-gradient(180deg, #2d5a27 0%, #1e3d1a 30%, #0d1f0a 70%, #050a03 100%)",
    backgroundImage: "/treasure_hunter_assets/images/ancient_temple_ruins_inside_cave_16bit.png",
    platformColors: [
      "from-stone-700 via-stone-600 to-stone-700",
      "from-emerald-700 via-emerald-600 to-emerald-700",
      "from-teal-600 via-teal-500 to-teal-600",
    ],
    groundColor: "from-stone-900 via-stone-800 to-stone-900",
    description: "Ancient temple inside",
  },
}

// SCENES - only 4 scenes now
const ALL_SCENES = { ...SCENES }

// Base game constants (for scaling)
const BASE_GAME_WIDTH = 800
const BASE_GAME_HEIGHT = 500
const BASE_CHARACTER_WIDTH = 64
const BASE_CHARACTER_HEIGHT = 64
const STARTING_LIVES = 3
const MAX_LIVES = 5

// Lane system constants (base values)
const BASE_GROUND_HEIGHT = 60
const LANE_COUNT = 3
const BASE_LANE_HEIGHT = 80

// Platform constants (base values)
const BASE_PLATFORM_HEIGHT = 20
const BASE_PLATFORM_MIN_WIDTH = 100
const BASE_PLATFORM_MAX_WIDTH = 200
const BASE_PLATFORM_GAP_MIN = 150
const BASE_PLATFORM_GAP_MAX = 250
const BASE_SCROLL_SPEED = 4

// Get scaled values based on game dimensions
const getScaledValues = (gameWidth: number, gameHeight: number) => {
  const scaleX = gameWidth / BASE_GAME_WIDTH
  const scaleY = gameHeight / BASE_GAME_HEIGHT
  const scale = Math.min(scaleX, scaleY)
  
  return {
    characterWidth: Math.round(BASE_CHARACTER_WIDTH * scale),
    characterHeight: Math.round(BASE_CHARACTER_HEIGHT * scale),
    groundHeight: Math.round(BASE_GROUND_HEIGHT * scale),
    laneHeight: Math.round(BASE_LANE_HEIGHT * scale),
    platformHeight: Math.round(BASE_PLATFORM_HEIGHT * scale),
    platformMinWidth: Math.round(BASE_PLATFORM_MIN_WIDTH * scaleX),
    platformMaxWidth: Math.round(BASE_PLATFORM_MAX_WIDTH * scaleX),
    platformGapMin: Math.round(BASE_PLATFORM_GAP_MIN * scaleX),
    platformGapMax: Math.round(BASE_PLATFORM_GAP_MAX * scaleX),
    scrollSpeed: Math.round(BASE_SCROLL_SPEED * scaleX),
    collectibleSize: Math.round(32 * scale),
    scale,
  }
}

// Calculate lane Y positions (from bottom to top) - uses base values for internal logic
const getLaneY = (lane: number): number => {
  const groundY = BASE_GAME_HEIGHT - BASE_GROUND_HEIGHT - BASE_CHARACTER_HEIGHT
  return groundY - lane * BASE_LANE_HEIGHT
}

// Get platform surface Y for a lane - uses base values
const getPlatformSurfaceY = (lane: number): number => {
  return getLaneY(lane) + BASE_CHARACTER_HEIGHT - BASE_PLATFORM_HEIGHT
}

// Physics constants
const GRAVITY = 0.6
const JUMP_FORCE = -14
const DOUBLE_JUMP_FORCE = -12 // Added double jump force
const MAX_FALL_SPEED = 12

// Collectible constants (base values)
const BASE_COLLECTIBLE_SIZE = 32
const COIN_SPAWN_CHANCE = 0.4
const GEM_SPAWN_CHANCE = 0.15
const LIFE_SPAWN_CHANCE = 0.05
const WING_SPAWN_CHANCE = 0.03
const MAGNET_SPAWN_CHANCE = 0.04 // Added magnet spawn chance
const SHIELD_SPAWN_CHANCE = 0.03 // Added shield spawn chance
const FLYING_SPEED = 6
const FLYING_MODE_DURATION = 5000
const POWERUP_DURATION = 8000 // General power-up duration
const FLY_SPEED = 4

// Collectible types
type CollectibleType = "coin" | "gem" | "life" | "wing" | "magnet" | "shield" // Added magnet and shield

// Collectible interface
interface Collectible {
  id: number
  x: number
  y: number // Y position for flying collectibles
  lane: number // -1 for flying collectibles
  type: CollectibleType
  collected: boolean
  isFlying: boolean
}

// Platform interface
interface Platform {
  id: number
  x: number
  width: number
  lane: number
}

// Character state interface
interface CharacterState {
  x: number
  y: number
  velocityY: number
  currentLane: number
  targetLane: number
  isJumping: boolean
  canDoubleJump: boolean // Added double jump tracking
  isGrounded: boolean
  facingLeft: boolean
  sprite: string
}

// Sound system - simple audio player
const sounds = {
  jump: "/treasure_hunter_assets/sounds/jump_up.mp3",
  coin: "/treasure_hunter_assets/sounds/collect_coin.mp3",
  gem: "/treasure_hunter_assets/sounds/collect_gem.mp3",
  life: "/treasure_hunter_assets/sounds/collect_heart.mp3",
  powerup: "/treasure_hunter_assets/sounds/bonus_life.mp3",
  fall: "/treasure_hunter_assets/sounds/fall_void.mp3",
  gameOver: "/treasure_hunter_assets/sounds/game_over.mp3",
}

// Play sound helper
const playSound = (soundKey: keyof typeof sounds, volume: number = 0.5) => {
  try {
    const audio = new Audio(sounds[soundKey])
    audio.volume = volume
    audio.play().catch(() => {}) // Ignore errors (e.g., user hasn't interacted yet)
  } catch (e) {
    // Ignore sound errors
  }
}

// Generate initial platforms (uses base values, will be scaled on render)
const generateInitialPlatforms = (): Platform[] => {
  const platforms: Platform[] = []
  let platformId = 0

  // Generate platforms for each lane
  for (let lane = 0; lane < LANE_COUNT; lane++) {
    let x = lane === 0 ? 0 : 100 // Ground starts at 0, others offset

    while (x < BASE_GAME_WIDTH + 500) {
      const width =
        lane === 0
          ? BASE_GAME_WIDTH + 500 // Ground is continuous at start
          : BASE_PLATFORM_MIN_WIDTH + Math.random() * (BASE_PLATFORM_MAX_WIDTH - BASE_PLATFORM_MIN_WIDTH)

      platforms.push({
        id: platformId++,
        x,
        width,
        lane,
      })

      if (lane === 0) {
        break // Only one ground platform initially
      }

      x += width + BASE_PLATFORM_GAP_MIN + Math.random() * (BASE_PLATFORM_GAP_MAX - BASE_PLATFORM_GAP_MIN)
    }
  }

  return platforms
}

const TreasureHunterGame: React.FC = () => {
  // Window size for responsive design
  const { width: windowWidth, height: windowHeight } = useWindowSize()
  const [isMobile, setIsMobile] = useState(false)
  
  // Calculate responsive game dimensions - fits within phone frame container
  const getGameDimensions = useCallback(() => {
    // For phone frame: max-w-sm = 384px, aspect 9:16
    // Game area is inside with padding, so roughly 350px wide max
    const maxWidth = Math.min(windowWidth - 32, 350) // Fit phone frame
    const maxHeight = Math.min(windowHeight - 150, 280) // Leave room for controls in phone
    const aspectRatio = BASE_GAME_WIDTH / BASE_GAME_HEIGHT
    
    let gameWidth = maxWidth
    let gameHeight = maxWidth / aspectRatio
    
    if (gameHeight > maxHeight) {
      gameHeight = maxHeight
      gameWidth = maxHeight * aspectRatio
    }
    
    return {
      width: Math.round(gameWidth),
      height: Math.round(gameHeight),
    }
  }, [windowWidth, windowHeight])
  
  const gameDimensions = getGameDimensions()
  const scaledValues = getScaledValues(gameDimensions.width, gameDimensions.height)
  
  // Touch control state
  const touchStartRef = useRef<{ x: number; y: number } | null>(null)
  const gameContainerRef = useRef<HTMLDivElement>(null)
  
  // Detect mobile on mount
  useEffect(() => {
    setIsMobile(isMobileDevice())
  }, [])
  
  // Character state - fixed X position for endless runner (scaled)
  const CHARACTER_X = Math.round(150 * scaledValues.scale)

  const [character, setCharacter] = useState<CharacterState>(() => ({
    x: 150 * (Math.min(windowWidth - 32, 800) / BASE_GAME_WIDTH),
    y: getLaneY(0),
    velocityY: 0,
    currentLane: 0,
    targetLane: 0,
    isJumping: false,
    canDoubleJump: true, // Initialized double jump
    isGrounded: true,
    facingLeft: false,
    sprite: "/treasure_hunter_assets/images/treasure_hunter_idle.png",
  }))

  // Platforms state
  const [platforms, setPlatforms] = useState<Platform[]>(generateInitialPlatforms)
  const platformIdCounter = useRef(100)

  // Game state
  const [scrollOffset, setScrollOffset] = useState(0)
  const [isGameRunning, setIsGameRunning] = useState(false)
  const [isGameOver, setIsGameOver] = useState(false)
  const [showDeathScreen, setShowDeathScreen] = useState(false) // Death screen with Continue/Restart options
  const [gameOverReason, setGameOverReason] = useState<string>("")
  const [gameStarted, setGameStarted] = useState(false)
  const [selectedScene, setSelectedScene] = useState<SceneType>("forest")

  // Collectibles state
  const [collectibles, setCollectibles] = useState<Collectible[]>([])
  const collectibleIdCounter = useRef(0)
  const [score, setScore] = useState(0)
  const [coinsCollected, setCoinsCollected] = useState(0)
  const [gemsCollected, setGemsCollected] = useState(0)
  const [lives, setLives] = useState(STARTING_LIVES)
  const lastFlyingSpawn = useRef(0)

  // Power-up states
  const [isFlying, setIsFlying] = useState(false)
  const [isMagnetActive, setIsMagnetActive] = useState(false) // Added magnet state
  const [isShieldActive, setIsShieldActive] = useState(false) // Added shield state
  const [flyingTimeLeft, setFlyingTimeLeft] = useState(0)
  const flyingEndTime = useRef<number>(0)
  const magnetEndTime = useRef<number>(0) // Added magnet timer ref
  const shieldEndTime = useRef<number>(0) // Added shield timer ref

  // Track pressed keys
  const keysPressed = useRef<Set<string>>(new Set())
  const lastJumpPress = useRef<number>(0)
  const isProcessingDeath = useRef<boolean>(false) // Prevent double-death

  // Game loop reference
  const gameLoopRef = useRef<number | null>(null)

  // Check if character is on a platform at given position
  // Uses character center point for accurate collision detection
  const isOnPlatform = useCallback((charX: number, lane: number, currentPlatforms: Platform[]): boolean => {
    // Use character center for collision (more intuitive - character falls when center is over gap)
    const charCenter = charX + BASE_CHARACTER_WIDTH / 2

    for (const platform of currentPlatforms) {
      if (platform.lane !== lane) continue

      const platLeft = platform.x
      const platRight = platform.x + platform.width

      // Check if character CENTER is over the platform
      // Small margin (5px) to prevent edge cases
      if (charCenter > platLeft + 5 && charCenter < platRight - 5) {
        return true
      }
    }
    return false
  }, [])

  // Reference to platforms for use in game loop
  const platformsRef = useRef<Platform[]>([])
  platformsRef.current = platforms

  // Reference to collectibles for use in game loop
  const collectiblesRef = useRef<Collectible[]>([])
  collectiblesRef.current = collectibles

  // Reference to scroll offset and character for game loop
  const scrollOffsetRef = useRef(0)
  scrollOffsetRef.current = scrollOffset
  const characterRef = useRef(character)
  characterRef.current = character

  // Start game with selected scene
  const startGame = useCallback(
    (scene: SceneType | string) => {
      setSelectedScene(scene as SceneType)
      setCharacter({
        x: CHARACTER_X,
        y: getLaneY(0),
        velocityY: 0,
        currentLane: 0,
        targetLane: 0,
        isJumping: false,
        canDoubleJump: true, // Reset double jump
        isGrounded: true,
        facingLeft: false,
        sprite: "/treasure_hunter_assets/images/treasure_hunter_idle.png",
      })
      setPlatforms(generateInitialPlatforms())
      setCollectibles([])
      setScrollOffset(0)
      setScore(0)
      setCoinsCollected(0)
      setGemsCollected(0)
      setLives(STARTING_LIVES)
      setIsFlying(false)
      setIsMagnetActive(false) // Reset power-ups
      setIsShieldActive(false)
      setFlyingTimeLeft(0)
      flyingEndTime.current = 0
      magnetEndTime.current = 0
      shieldEndTime.current = 0
      setIsGameOver(false)
      setShowDeathScreen(false)
      setGameOverReason("")
      setGameStarted(true)
      setIsGameRunning(true)
      platformIdCounter.current = 100
      collectibleIdCounter.current = 0
      lastFlyingSpawn.current = 0
      isProcessingDeath.current = false // Reset death cooldown
    },
    [CHARACTER_X],
  )

  // Reference to flying state for game loop
  const isFlyingRef = useRef(false)
  isFlyingRef.current = isFlying

  // Restart game function (full restart)
  const restartGame = useCallback(() => {
    setShowDeathScreen(false)
    startGame(selectedScene)
  }, [startGame, selectedScene])

  // Continue after death - keeps score/collectibles, respawns character
  const continueGame = useCallback(() => {
    // Create a safe platform at the spawn point to land on
    const safePlatformId = platformIdCounter.current++
    const safeSpawnX = 100 // Slightly before character spawn position
    
    // Add a safe landing platform at ground level
    setPlatforms((prev) => {
      // Remove any platforms that would overlap with our safe zone
      const filtered = prev.filter(p => 
        !(p.lane === 0 && p.x < safeSpawnX + 300 && p.x + p.width > safeSpawnX - 50)
      )
      return [
        ...filtered,
        {
          id: safePlatformId,
          x: safeSpawnX,
          width: 400, // Wide platform for safe landing
          lane: 0,
        },
      ]
    })

    setCharacter({
      x: CHARACTER_X,
      y: getLaneY(0),
      velocityY: 0,
      currentLane: 0,
      targetLane: 0,
      isJumping: false,
      canDoubleJump: true,
      isGrounded: true,
      facingLeft: false,
      sprite: "/treasure_hunter_assets/images/treasure_hunter_idle.png",
    })
    // Reset power-ups on continue
    setIsFlying(false)
    setIsMagnetActive(false)
    setIsShieldActive(false)
    setFlyingTimeLeft(0)
    flyingEndTime.current = 0
    magnetEndTime.current = 0
    shieldEndTime.current = 0
    // Reset death cooldown
    isProcessingDeath.current = false
    // Hide death screen and resume game
    setShowDeathScreen(false)
    setIsGameRunning(true)
  }, [CHARACTER_X])

  // Go back to menu
  const goToMenu = useCallback(() => {
    setGameStarted(false)
    setIsGameRunning(false)
    setIsGameOver(false)
    setShowDeathScreen(false)
  }, [])

  // Handle key down
  const handleKeyDown = useCallback(
    (e: KeyboardEvent) => {
      if (["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", " "].includes(e.key)) {
        e.preventDefault()
      }

      // Space to restart when game over
      if (e.key === " " && isGameOver) {
        restartGame()
        return
      }

      const now = Date.now()

      // Flying mode - free movement with arrow keys
      if (isFlying) {
        // In flying mode, just track keys - movement handled in game loop
        keysPressed.current.add(e.key)
        return
      }

      // Handle jump UP (to higher lane, or same-lane jump if already at top)
      if (e.key === "ArrowUp" && !keysPressed.current.has("ArrowUp")) {
        if (now - lastJumpPress.current > 200) {
          lastJumpPress.current = now
          setCharacter((prev) => {
            if (prev.isGrounded) {
              if (prev.currentLane < LANE_COUNT - 1) {
                return {
                  ...prev,
                  targetLane: prev.currentLane + 1,
                  velocityY: JUMP_FORCE,
                  isJumping: true,
                  isGrounded: false,
                  canDoubleJump: true,
                }
              } else {
                return {
                  ...prev,
                  targetLane: prev.currentLane,
                  velocityY: JUMP_FORCE,
                  isJumping: true,
                  isGrounded: false,
                  canDoubleJump: true,
                }
              }
            } else if (prev.canDoubleJump) {
              // Perform double jump
              return {
                ...prev,
                velocityY: DOUBLE_JUMP_FORCE,
                canDoubleJump: false,
              }
            }
            return prev
          })
        }
      }

      // Handle drop DOWN (to lower lane)
      if (e.key === "ArrowDown" && !keysPressed.current.has("ArrowDown")) {
        if (now - lastJumpPress.current > 200) {
          lastJumpPress.current = now
          setCharacter((prev) => {
            if (prev.isGrounded && prev.currentLane > 0) {
              return {
                ...prev,
                targetLane: prev.currentLane - 1,
                isGrounded: false,
              }
            }
            return prev
          })
        }
      }

      keysPressed.current.add(e.key)
    },
    [isGameOver, restartGame, isFlying],
  )

  // Handle key up
  const handleKeyUp = useCallback((e: KeyboardEvent) => {
    keysPressed.current.delete(e.key)
  }, [])

  // Touch control handlers
  const handleTouchStart = useCallback((e: React.TouchEvent) => {
    const touch = e.touches[0]
    touchStartRef.current = { x: touch.clientX, y: touch.clientY }
  }, [])

  const handleTouchEnd = useCallback((e: React.TouchEvent) => {
    if (!touchStartRef.current || !isGameRunning) return

    const touch = e.changedTouches[0]
    const deltaX = touch.clientX - touchStartRef.current.x
    const deltaY = touch.clientY - touchStartRef.current.y
    const minSwipeDistance = 30

    // Detect swipe direction (vertical swipes for lane changes)
    if (Math.abs(deltaY) > minSwipeDistance && Math.abs(deltaY) > Math.abs(deltaX)) {
      if (deltaY < 0) {
        // Swipe up - jump to higher lane
        handleJumpUp()
      } else {
        // Swipe down - drop to lower lane
        handleDropDown()
      }
    }

    touchStartRef.current = null
  }, [isGameRunning])

  // Mobile control button handlers
  const handleJumpUp = useCallback(() => {
    if (!isGameRunning) return
    
    if (isFlying) {
      keysPressed.current.add('ArrowUp')
      setTimeout(() => keysPressed.current.delete('ArrowUp'), 100)
      return
    }

    setCharacter((prev) => {
      if (prev.isGrounded) {
        playSound('jump', 0.3)
        if (prev.currentLane < LANE_COUNT - 1) {
          return {
            ...prev,
            targetLane: prev.currentLane + 1,
            velocityY: JUMP_FORCE,
            isJumping: true,
            isGrounded: false,
            canDoubleJump: true,
          }
        } else {
          return {
            ...prev,
            targetLane: prev.currentLane,
            velocityY: JUMP_FORCE,
            isJumping: true,
            isGrounded: false,
            canDoubleJump: true,
          }
        }
      } else if (prev.canDoubleJump) {
        playSound('jump', 0.3)
        return {
          ...prev,
          velocityY: DOUBLE_JUMP_FORCE,
          canDoubleJump: false,
        }
      }
      return prev
    })
  }, [isGameRunning, isFlying])

  const handleDropDown = useCallback(() => {
    if (!isGameRunning) return
    
    if (isFlying) {
      keysPressed.current.add('ArrowDown')
      setTimeout(() => keysPressed.current.delete('ArrowDown'), 100)
      return
    }

    setCharacter((prev) => {
      if (prev.isGrounded && prev.currentLane > 0) {
        return {
          ...prev,
          targetLane: prev.currentLane - 1,
          isGrounded: false,
        }
      }
      return prev
    })
  }, [isGameRunning, isFlying])

  // Game loop - updates character position with physics and scrolling
  const gameLoop = useCallback(() => {
    if (!isGameRunning) return

    // Update scroll offset (uses base scroll speed for consistent physics)
    setScrollOffset((prev) => prev + BASE_SCROLL_SPEED)

    // Update platforms - scroll left and generate new ones
    setPlatforms((prevPlatforms) => {
      let newPlatforms = prevPlatforms.map((p) => ({
        ...p,
        x: p.x - BASE_SCROLL_SPEED,
      }))

      // Remove platforms that have scrolled off screen
      newPlatforms = newPlatforms.filter((p) => p.x + p.width > -100)

      // Generate new platforms on the right
      for (let lane = 0; lane < LANE_COUNT; lane++) {
        const lanePlatforms = newPlatforms.filter((p) => p.lane === lane)
        const rightmostPlatform = lanePlatforms.reduce((max, p) => (p.x + p.width > max ? p.x + p.width : max), 0)

        if (rightmostPlatform < BASE_GAME_WIDTH + 200) {
          const gap = BASE_PLATFORM_GAP_MIN + Math.random() * (BASE_PLATFORM_GAP_MAX - BASE_PLATFORM_GAP_MIN)
          const width =
            lane === 0
              ? BASE_GAME_WIDTH // Ground platforms are wide
              : BASE_PLATFORM_MIN_WIDTH + Math.random() * (BASE_PLATFORM_MAX_WIDTH - BASE_PLATFORM_MIN_WIDTH)

          const newPlatformId = platformIdCounter.current++
          // Ensure platform spawns at least at the right edge of screen
          const newPlatformX = Math.max(BASE_GAME_WIDTH, rightmostPlatform + gap)

          newPlatforms.push({
            id: newPlatformId,
            x: newPlatformX,
            width,
            lane,
          })

          // Spawn collectibles on new platform (they spawn on the right, move left)
          if (lane > 0 || Math.random() > 0.3) {
            // More likely on upper lanes
            // Try to spawn a gem (rare)
            if (Math.random() < GEM_SPAWN_CHANCE) {
              setCollectibles((prev) => [
                ...prev,
                {
                  id: collectibleIdCounter.current++,
                  x: newPlatformX + width / 2 - BASE_COLLECTIBLE_SIZE / 2,
                  y: getLaneY(lane) + BASE_CHARACTER_HEIGHT / 2 - BASE_COLLECTIBLE_SIZE / 2,
                  lane,
                  type: "gem",
                  collected: false,
                  isFlying: false,
                },
              ])
            }
            // Try to spawn coins
            else if (Math.random() < COIN_SPAWN_CHANCE) {
              const coinCount = Math.floor(Math.random() * 3) + 1 // 1-3 coins
              for (let c = 0; c < coinCount; c++) {
                setCollectibles((prev) => [
                  ...prev,
                  {
                    id: collectibleIdCounter.current++,
                    x: newPlatformX + 20 + c * 40,
                    y: getLaneY(lane) + BASE_CHARACTER_HEIGHT / 2 - BASE_COLLECTIBLE_SIZE / 2,
                    lane,
                    type: "coin",
                    collected: false,
                    isFlying: false,
                  },
                ])
              }
            }
          }
        }
      }

      return newPlatforms
    })

    // Spawn flying life hearts and power-ups occasionally
    const currentScroll = scrollOffsetRef.current
    if (currentScroll - lastFlyingSpawn.current > 800) {
      const roll = Math.random()
      lastFlyingSpawn.current = currentScroll
      const flyingY = 80 + Math.random() * (BASE_GAME_HEIGHT - 200)

      if (roll < LIFE_SPAWN_CHANCE) {
        setCollectibles((prev) => [
          ...prev,
          {
            id: collectibleIdCounter.current++,
            x: BASE_GAME_WIDTH + 50,
            y: flyingY,
            lane: -1,
            type: "life",
            collected: false,
            isFlying: true,
          },
        ])
      } else if (roll < LIFE_SPAWN_CHANCE + WING_SPAWN_CHANCE) {
        setCollectibles((prev) => [
          ...prev,
          {
            id: collectibleIdCounter.current++,
            x: BASE_GAME_WIDTH + 50,
            y: flyingY,
            lane: -1,
            type: "wing",
            collected: false,
            isFlying: true,
          },
        ])
      } else if (roll < LIFE_SPAWN_CHANCE + WING_SPAWN_CHANCE + MAGNET_SPAWN_CHANCE) {
        setCollectibles((prev) => [
          ...prev,
          {
            id: collectibleIdCounter.current++,
            x: BASE_GAME_WIDTH + 50,
            y: flyingY,
            lane: -1,
            type: "magnet",
            collected: false,
            isFlying: true,
          },
        ])
      } else if (roll < LIFE_SPAWN_CHANCE + WING_SPAWN_CHANCE + MAGNET_SPAWN_CHANCE + SHIELD_SPAWN_CHANCE) {
        setCollectibles((prev) => [
          ...prev,
          {
            id: collectibleIdCounter.current++,
            x: BASE_GAME_WIDTH + 50,
            y: flyingY,
            lane: -1,
            type: "shield",
            collected: false,
            isFlying: true,
          },
        ])
      }
    }

    // Update power-up timers
    const now = Date.now()
    if (isMagnetActive && now > magnetEndTime.current) setIsMagnetActive(false)
    if (isShieldActive && now > shieldEndTime.current) setIsShieldActive(false)

    // Update flying mode timer
    if (isFlyingRef.current) {
      const timeLeft = flyingEndTime.current - now
      if (timeLeft <= 0) {
        setIsFlying(false)
        setFlyingTimeLeft(0)
        // When flying ends, find nearest lane to land on
        setCharacter((prev) => {
          const nearestLane = Math.round((BASE_GAME_HEIGHT - prev.y - 80) / (BASE_GAME_HEIGHT / LANE_COUNT))
          const clampedLane = Math.max(0, Math.min(LANE_COUNT - 1, nearestLane))
          return {
            ...prev,
            targetLane: clampedLane,
            currentLane: clampedLane,
            isGrounded: false,
            velocityY: 0,
          }
        })
      } else {
        setFlyingTimeLeft(timeLeft)
        // Handle flying movement based on keys pressed
        if (keysPressed.current.has("ArrowUp")) {
          setCharacter((prev) => ({
            ...prev,
            y: Math.max(50, prev.y - FLY_SPEED),
          }))
        }
        if (keysPressed.current.has("ArrowDown")) {
          setCharacter((prev) => ({
            ...prev,
            y: Math.min(BASE_GAME_HEIGHT - 100, prev.y + FLY_SPEED),
          }))
        }
      }
    }

    // Update collectibles - move them left (towards player)
    setCollectibles((prevCollectibles) => {
      let newCollectibles = prevCollectibles.map((c) => {
        let newX = c.x - (c.isFlying ? FLYING_SPEED : BASE_SCROLL_SPEED)
        let newY = c.isFlying ? c.y + Math.sin(c.x / 30) * 0.5 : c.y

        if (isMagnetActive && (c.type === "coin" || c.type === "gem")) {
          const dx = CHARACTER_X - c.x
          const dy = characterRef.current.y - c.y
          const dist = Math.sqrt(dx * dx + dy * dy)
          if (dist < 250) {
            newX += (dx / dist) * 8
            newY += (dy / dist) * 8
          }
        }

        return { ...c, x: newX, y: newY }
      })

      // Remove collectibles that have scrolled off screen (left side) or collected
      newCollectibles = newCollectibles.filter((c) => c.x > -50 && !c.collected)

      return newCollectibles
    })

    // Check collectible collision with character (uses base character position for consistent physics)
    const baseCharX = 150 // Base character X position
    const charLeft = baseCharX
    const charRight = baseCharX + BASE_CHARACTER_WIDTH
    const charTop = characterRef.current.y
    const charBottom = characterRef.current.y + BASE_CHARACTER_HEIGHT

    collectiblesRef.current.forEach((collectible) => {
      if (collectible.collected) return

      // Use the stored y position for collision
      const collLeft = collectible.x
      const collRight = collectible.x + BASE_COLLECTIBLE_SIZE
      const collTop = collectible.y
      const collBottom = collectible.y + BASE_COLLECTIBLE_SIZE

      // Check collision
      if (charRight > collLeft && charLeft < collRight && charBottom > collTop && charTop < collBottom) {
        // Collect it!
        setCollectibles((prev) => prev.map((c) => (c.id === collectible.id ? { ...c, collected: true } : c)))

        if (collectible.type === "coin") {
          playSound('coin', 0.4)
          setScore((prev) => prev + 10)
          setCoinsCollected((prev) => prev + 1)
        } else if (collectible.type === "gem") {
          playSound('gem', 0.5)
          setScore((prev) => prev + 50)
          setGemsCollected((prev) => prev + 1)
        } else if (collectible.type === "life") {
          // Add a life (max 5)
          playSound('life', 0.5)
          setLives((prev) => Math.min(prev + 1, MAX_LIVES))
          setScore((prev) => prev + 25)
        } else if (collectible.type === "wing") {
          // Activate flying mode!
          playSound('powerup', 0.5)
          setIsFlying(true)
          flyingEndTime.current = Date.now() + FLYING_MODE_DURATION
          setFlyingTimeLeft(FLYING_MODE_DURATION)
          setScore((prev) => prev + 100)
        } else if (collectible.type === "magnet") {
          playSound('powerup', 0.5)
          setIsMagnetActive(true)
          magnetEndTime.current = Date.now() + POWERUP_DURATION
          setScore((prev) => prev + 50)
        } else if (collectible.type === "shield") {
          playSound('powerup', 0.5)
          setIsShieldActive(true)
          shieldEndTime.current = Date.now() + POWERUP_DURATION
          setScore((prev) => prev + 50)
        }
      }
    })

    // Update character with physics
    setCharacter((prev) => {
      let newY = prev.y
      let newVelocityY = prev.velocityY
      let newIsGrounded = prev.isGrounded
      let newIsJumping = prev.isJumping
      let newCanDoubleJump = prev.canDoubleJump // Added state tracking
      let newCurrentLane = prev.currentLane
      let newTargetLane = prev.targetLane
      let newSprite = "/treasure_hunter_assets/images/treasure_hunter_run.png"

      // FLYING MODE - Free movement, ignore gravity
      if (isFlyingRef.current) {
        // In flying mode, character floats and can move freely
        // Movement is handled by keyboard - just keep within bounds
        const minY = 50 // Top boundary
        const maxY = BASE_GAME_HEIGHT - 100 // Bottom boundary

        // Clamp Y position to screen bounds
        newY = Math.max(minY, Math.min(maxY, prev.y))
        newVelocityY = 0
        newIsGrounded = false
        newIsJumping = false

        // Flying sprite
        newSprite = "/treasure_hunter_assets/images/treasure_hunter_fly.png"

        return {
          ...prev,
          y: newY,
          velocityY: newVelocityY,
          currentLane: newCurrentLane,
          targetLane: newTargetLane,
          isJumping: newIsJumping,
          canDoubleJump: newCanDoubleJump,
          isGrounded: newIsGrounded,
          sprite: newSprite,
        }
      }

      // NORMAL MODE - Regular physics
      // Check if character is still on a platform (when grounded)
      // Use base character X (150) for collision since platforms use base coordinates
      const baseCharX = 150
      if (newIsGrounded) {
        const onPlatform = isOnPlatform(baseCharX, prev.currentLane, platformsRef.current)
        if (!onPlatform) {
          // No platform underneath - start falling!
          newIsGrounded = false
          newVelocityY = 0
          // If not on ground lane, fall to lane below
          if (prev.currentLane > 0) {
            newTargetLane = prev.currentLane - 1
          } else {
            // On ground lane but no platform - fall to death
            newTargetLane = -1 // Signal to fall into lava
          }
        }
      }

      // Apply gravity when not grounded
      if (!newIsGrounded) {
        newVelocityY = Math.min(prev.velocityY + GRAVITY, MAX_FALL_SPEED)
        newY = prev.y + newVelocityY
      }

      // Calculate target lane Y position
      const targetY = newTargetLane >= 0 ? getLaneY(newTargetLane) : BASE_GAME_HEIGHT + 100

      // Check for landing on target lane
      if (!newIsGrounded && newTargetLane >= 0) {
        if (newVelocityY >= 0 && newY >= targetY) {
          // Check if there's a platform to land on (use base X for consistent collision)
          const canLand = isOnPlatform(baseCharX, newTargetLane, platformsRef.current)
          if (canLand) {
            // Land on the target lane
            newY = targetY
            newVelocityY = 0
            newIsGrounded = true
            newIsJumping = false
            newCanDoubleJump = true // Reset double jump on landing
            newCurrentLane = newTargetLane
          } else if (newTargetLane > 0) {
            // No platform at target lane, keep falling to next lane
            newTargetLane = newTargetLane - 1
          } else {
            // At ground level with no platform - fall into lava
            newTargetLane = -1
          }
        } else if (newVelocityY < 0) {
          newIsJumping = true
        }
      }

      // Check for death conditions
      // 1. Fell into lava (below screen)
      if (newY > BASE_GAME_HEIGHT) {
        if (isShieldActive) {
          // Shield saves you!
          setIsShieldActive(false)
          shieldEndTime.current = 0
          newY = getLaneY(0)
          newVelocityY = 0
          newIsGrounded = true
          newCurrentLane = 0
          newTargetLane = 0
        } else {
          // Lose a life and show death screen - but only if not already processing a death
          if (!isProcessingDeath.current) {
            isProcessingDeath.current = true
            playSound('fall', 0.6)
            setLives((prevLives) => {
              const newLives = prevLives - 1
              if (newLives <= 0) {
                // No more lives - game over!
                playSound('gameOver', 0.7)
                setIsGameOver(true)
                setGameOverReason("No lives remaining! 💀")
              } else {
                // Still have lives - show death screen with options
                setShowDeathScreen(true)
                setGameOverReason("Fell into the lava! 🔥")
              }
              return newLives
            })
            // Pause the game
            setIsGameRunning(false)
          }
          // Reset position for respawn
          newY = getLaneY(0)
          newVelocityY = 0
          newIsGrounded = true
          newCurrentLane = 0
          newTargetLane = 0
        }
      }

      // Determine sprite based on state
      if (!newIsGrounded) {
        if (newVelocityY < 0) {
          newSprite = "/treasure_hunter_assets/images/treasure_hunter_jump.png"
        } else {
          newSprite = "/treasure_hunter_assets/images/treasure_hunter_fall.png"
        }
      } else {
        // Always running when grounded (endless runner)
        newSprite = "/treasure_hunter_assets/images/treasure_hunter_run.png"
      }

      return {
        ...prev,
        y: newY,
        velocityY: newVelocityY,
        currentLane: newCurrentLane,
        targetLane: newTargetLane,
        isJumping: newIsJumping,
        canDoubleJump: newCanDoubleJump,
        isGrounded: newIsGrounded,
        sprite: newSprite,
      }
    })

    gameLoopRef.current = requestAnimationFrame(gameLoop)
  }, [isGameRunning, isOnPlatform, isMagnetActive, isShieldActive])

  // Setup event listeners and game loop
  useEffect(() => {
    window.addEventListener("keydown", handleKeyDown)
    window.addEventListener("keyup", handleKeyUp)

    // Start game loop
    gameLoopRef.current = requestAnimationFrame(gameLoop)

    return () => {
      window.removeEventListener("keydown", handleKeyDown)
      window.removeEventListener("keyup", handleKeyUp)

      if (gameLoopRef.current) {
        cancelAnimationFrame(gameLoopRef.current)
      }
    }
  }, [handleKeyDown, handleKeyUp, gameLoop])

  // Get platform color based on lane and scene
  const getPlatformColor = (lane: number): string => {
    const scene = ALL_SCENES[selectedScene]
    return scene.platformColors[lane] || "from-gray-700 via-gray-600 to-gray-700"
  }

  // Get current scene config
  const currentScene = ALL_SCENES[selectedScene]

  // Scene selection screen - Simplified for phone frame
  if (!gameStarted) {
    return (
      <div className="flex flex-col items-center justify-center p-2 w-full h-full">
        <h1 className="text-lg font-black mb-3 bg-gradient-to-r from-yellow-400 via-orange-500 to-red-500 bg-clip-text text-transparent">
          🏃‍♂️ TREASURE HUNTER
        </h1>

        <div className="grid grid-cols-2 gap-2 mb-3 w-full">
          {(Object.keys(ALL_SCENES) as string[]).slice(0, 4).map((sceneKey) => {
            const scene = ALL_SCENES[sceneKey]
            return (
              <button
                key={sceneKey}
                onClick={() => startGame(sceneKey)}
                className="relative aspect-[4/3] rounded-lg overflow-hidden border border-white/20 hover:border-yellow-400 active:scale-95 transition-all"
                style={{ 
                  background: scene.background,
                  backgroundImage: scene.backgroundImage ? `url(${scene.backgroundImage})` : undefined,
                  backgroundSize: 'cover',
                  backgroundPosition: 'center',
                }}
              >
                <div className="absolute inset-0 bg-black/30 hover:bg-black/10 transition-all" />
                <div className="absolute inset-0 flex flex-col items-center justify-center text-white">
                  <span className="text-2xl">{scene.emoji}</span>
                  <span className="text-[7px] font-bold uppercase mt-0.5 opacity-80">{scene.name.split(' ')[0]}</span>
                </div>
              </button>
            )
          })}
        </div>

        <p className="text-[9px] text-neutral-500 text-center">
          Tap a world • Swipe ↑↓ to move • Don't fall! 🔥
        </p>
      </div>
    )
  }

  return (
    <div className="flex flex-col items-center justify-center p-1 w-full h-full max-w-full overflow-hidden">
      {/* CSS Animations */}
      <style>{`
        @keyframes spin {
          from { transform: rotateY(0deg); }
          to { transform: rotateY(360deg); }
        }
        @keyframes float {
          0%, 100% { transform: translateY(0px); }
          50% { transform: translateY(-6px); }
        }
        @keyframes heartbeat {
          0%, 100% { transform: scale(1); }
          50% { transform: scale(1.15); }
        }
        /* Tailwind CSS animations */
        .animate-in { animation-fill-mode: both; }
        .fade-in { animation-name: fadeIn; }
        .slide-in-from-left { animation-name: slideInLeft; }
        @keyframes fadeIn {
          from { opacity: 0; }
          to { opacity: 1; }
        }
        @keyframes slideInLeft {
          from { transform: translateX(-100%); opacity: 0; }
          to { transform: translateX(0); opacity: 1; }
        }
      `}</style>

      <h1 className="text-xs font-bold mb-1 text-white text-center">
        🏃‍♂️💎 {currentScene.emoji} {currentScene.name}
      </h1>

      {/* Game Container - Responsive with touch controls */}
      <div
        ref={gameContainerRef}
        className="relative border border-yellow-500 rounded-lg overflow-hidden touch-none"
        style={{
          width: gameDimensions.width,
          height: gameDimensions.height,
          background: currentScene.background,
          backgroundImage: currentScene.backgroundImage ? `url(${currentScene.backgroundImage})` : undefined,
          backgroundSize: 'cover',
          backgroundPosition: 'center',
        }}
        tabIndex={0}
        onTouchStart={handleTouchStart}
        onTouchEnd={handleTouchEnd}
      >
        {/* Scaled game content wrapper */}
        <div 
          className="absolute inset-0 origin-top-left"
          style={{
            transform: `scale(${gameDimensions.width / BASE_GAME_WIDTH})`,
            width: BASE_GAME_WIDTH,
            height: BASE_GAME_HEIGHT,
          }}
        >
        {/* Scrolling background elements - only show if no background image */}
        {!currentScene.backgroundImage && (
        <div
          className="absolute inset-0 opacity-10"
          style={{
            backgroundImage:
              selectedScene === "snow"
                ? "radial-gradient(circle, #ffffff 2px, transparent 2px)"
                : selectedScene === "night"
                  ? "radial-gradient(circle, #ffffff 1px, transparent 1px)"
                  : "radial-gradient(circle, #000000 1px, transparent 1px)",
            backgroundSize: selectedScene === "snow" ? "30px 30px" : "50px 50px",
            backgroundPosition: `${-scrollOffset % 50}px ${selectedScene === "snow" ? scrollOffset % 30 : 0}px`,
          }}
        />
        )}

        {/* Platforms */}
        {platforms.map((platform) => (
          <div
            key={platform.id}
            className={`absolute bg-gradient-to-r ${getPlatformColor(platform.lane)} rounded-sm`}
            style={{
              left: platform.x,
              top: getPlatformSurfaceY(platform.lane),
              width: platform.width,
              height: BASE_PLATFORM_HEIGHT,
              boxShadow: "0 4px 8px rgba(0,0,0,0.3), inset 0 2px 0 rgba(255,255,255,0.2)",
            }}
          >
            {/* Platform top highlight */}
            <div className="absolute top-0 left-0 right-0 h-1 bg-white/20 rounded-t-sm" />
          </div>
        ))}

        {/* Collectibles */}
        {collectibles
          .filter((c) => !c.collected)
          .map((collectible) => (
            <div
              key={collectible.id}
              className={`absolute ${collectible.isFlying ? "z-15" : ""}`}
              style={{
                left: collectible.x,
                top: collectible.y,
                width: BASE_COLLECTIBLE_SIZE,
                height: BASE_COLLECTIBLE_SIZE,
              }}
            >
              {collectible.type === "coin" ? (
                // Improved Coin Design - Shiny gold coin with rotating effect
                <div
                  className="w-full h-full relative"
                  style={{
                    animation: "spin 2s linear infinite",
                    transformStyle: "preserve-3d",
                  }}
                >
                  <div
                    className="absolute inset-0 rounded-full"
                    style={{
                      background:
                        "linear-gradient(135deg, #ffd700 0%, #ffec8b 25%, #ffd700 50%, #daa520 75%, #ffd700 100%)",
                      boxShadow:
                        "0 0 15px rgba(255, 215, 0, 0.8), inset 0 2px 4px rgba(255,255,255,0.8), inset 0 -2px 4px rgba(0,0,0,0.3)",
                      border: "3px solid #b8860b",
                    }}
                  />
                  <div className="absolute inset-0 flex items-center justify-center">
                    <span
                      className="font-bold text-lg"
                      style={{
                        color: "#8b6914",
                        textShadow: "0 1px 0 rgba(255,255,255,0.5)",
                      }}
                    >
                      ★
                    </span>
                  </div>
                </div>
              ) : collectible.type === "gem" ? (
                // Improved Gem Design - Beautiful crystal diamond
                <div
                  className="w-full h-full flex items-center justify-center"
                  style={{ animation: "float 1.5s ease-in-out infinite" }}
                >
                  <svg
                    viewBox="0 0 32 32"
                    className="w-8 h-8 drop-shadow-lg"
                    style={{ filter: "drop-shadow(0 0 8px rgba(147, 51, 234, 0.8))" }}
                  >
                    {/* Diamond shape */}
                    <polygon points="16,2 28,12 16,30 4,12" fill="url(#gemGradient)" stroke="#7c3aed" strokeWidth="1" />
                    {/* Inner facets */}
                    <polygon points="16,2 22,12 16,22 10,12" fill="rgba(255,255,255,0.3)" />
                    <polygon points="16,2 10,12 4,12" fill="rgba(255,255,255,0.2)" />
                    {/* Shine */}
                    <polygon points="8,10 12,8 10,12" fill="rgba(255,255,255,0.6)" />
                    <defs>
                      <linearGradient id="gemGradient" x1="0%" y1="0%" x2="100%" y2="100%">
                        <stop offset="0%" stopColor="#a855f7" />
                        <stop offset="50%" stopColor="#7c3aed" />
                        <stop offset="100%" stopColor="#6d28d9" />
                      </linearGradient>
                    </defs>
                  </svg>
                </div>
              ) : collectible.type === "life" ? (
                // Life heart - Flying with glow effect
                <div
                  className="w-full h-full flex items-center justify-center"
                  style={{ animation: "heartbeat 0.8s ease-in-out infinite" }}
                >
                  <svg
                    viewBox="0 0 32 32"
                    className="w-8 h-8"
                    style={{ filter: "drop-shadow(0 0 10px rgba(255, 0, 80, 0.9))" }}
                  >
                    <path
                      d="M16 28 C16 28 4 20 4 11 C4 6 8 3 12 3 C14 3 16 5 16 5 C16 5 18 3 20 3 C24 3 28 6 28 11 C28 20 16 28 16 28Z"
                      fill="url(#heartGradient)"
                      stroke="#dc2626"
                      strokeWidth="1"
                    />
                    {/* Shine on heart */}
                    <ellipse cx="10" cy="10" rx="3" ry="4" fill="rgba(255,255,255,0.4)" />
                    <defs>
                      <linearGradient id="heartGradient" x1="0%" y1="0%" x2="100%" y2="100%">
                        <stop offset="0%" stopColor="#f87171" />
                        <stop offset="50%" stopColor="#ef4444" />
                        <stop offset="100%" stopColor="#dc2626" />
                      </linearGradient>
                    </defs>
                  </svg>
                </div>
              ) : collectible.type === "wing" ? (
                // Wing power-up - Golden wings with magical glow
                <div
                  className="w-full h-full flex items-center justify-center"
                  style={{ animation: "float 1s ease-in-out infinite" }}
                >
                  <svg
                    viewBox="0 0 40 32"
                    className="w-10 h-8"
                    style={{ filter: "drop-shadow(0 0 12px rgba(255, 215, 0, 0.9))" }}
                  >
                    {/* Left wing */}
                    <path
                      d="M20 16 C15 8 5 4 2 8 C-1 12 4 18 10 20 C14 21 18 18 20 16Z"
                      fill="url(#wingGradient)"
                      stroke="#b8860b"
                      strokeWidth="1"
                    />
                    {/* Right wing */}
                    <path
                      d="M20 16 C25 8 35 4 38 8 C41 12 36 18 30 20 C26 21 22 18 20 16Z"
                      fill="url(#wingGradient)"
                      stroke="#b8860b"
                      strokeWidth="1"
                    />
                    {/* Wing details - left */}
                    <path d="M8 12 L14 14" stroke="rgba(255,255,255,0.5)" strokeWidth="1" />
                    <path d="M6 14 L12 16" stroke="rgba(255,255,255,0.4)" strokeWidth="1" />
                    {/* Wing details - right */}
                    <path d="M32 12 L26 14" stroke="rgba(255,255,255,0.5)" strokeWidth="1" />
                    <path d="M34 14 L28 16" stroke="rgba(255,255,255,0.4)" strokeWidth="1" />
                    {/* Center sparkle */}
                    <circle cx="20" cy="16" r="3" fill="#fff9c4" />
                    <circle cx="20" cy="16" r="2" fill="#ffd700" />
                    <defs>
                      <linearGradient id="wingGradient" x1="0%" y1="0%" x2="100%" y2="100%">
                        <stop offset="0%" stopColor="#fff9c4" />
                        <stop offset="30%" stopColor="#ffd700" />
                        <stop offset="70%" stopColor="#ffb300" />
                        <stop offset="100%" stopColor="#ff8f00" />
                      </linearGradient>
                    </defs>
                  </svg>
                </div>
              ) : collectible.type === "magnet" ? (
                <div className="w-full h-full flex items-center justify-center animate-bounce">
                  <div className="w-8 h-8 rounded-full bg-blue-500 border-2 border-white flex items-center justify-center shadow-[0_0_10px_rgba(59,130,246,0.8)]">
                    <span className="text-white text-xs font-bold">U</span>
                  </div>
                </div>
              ) : (
                <div className="w-full h-full flex items-center justify-center animate-pulse">
                  <div className="w-8 h-8 rounded-full bg-green-500 border-2 border-white flex items-center justify-center shadow-[0_0_10px_rgba(34,197,94,0.8)]">
                    <span className="text-white text-xs font-bold">🛡️</span>
                  </div>
                </div>
              )}
            </div>
          ))}

        {/* Lane indicators (behind character) */}
        {[0, 1, 2].map((lane) => (
          <div
            key={lane}
            className="absolute right-2 text-white/30 text-xs hidden sm:block"
            style={{
              top: getLaneY(lane) + BASE_CHARACTER_HEIGHT / 2,
            }}
          >
            Lane {lane + 1}
          </div>
        ))}

        {/* Character */}
        <div
          className="absolute transition-none z-10"
          style={{
            left: 150, // Base character X position
            top: character.y,
            width: BASE_CHARACTER_WIDTH,
            height: BASE_CHARACTER_HEIGHT,
          }}
        >
          {isShieldActive && (
            <div className="absolute inset--2 rounded-full border-4 border-green-400 animate-pulse bg-green-400/20 z-0" />
          )}
          <img
            src={character.sprite || "/placeholder.svg"}
            alt="Treasure Hunter"
            className="w-full h-full object-contain relative z-10"
            style={{
              imageRendering: "pixelated",
            }}
          />
        </div>

        {/* Character shadow */}
        <div
          className="absolute rounded-full bg-black/30 blur-sm"
          style={{
            left: 150 + BASE_CHARACTER_WIDTH / 4,
            top: getPlatformSurfaceY(character.currentLane) - 5,
            width: BASE_CHARACTER_WIDTH / 2,
            height: 10,
            opacity: character.isGrounded ? 0.5 : 0.2,
          }}
        />

        {/* Ground/Lava danger zone */}
        <div
          className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-red-900 via-orange-800 to-transparent"
          style={{
            height: BASE_GROUND_HEIGHT - 20,
          }}
        />

        {/* Flying Mode Indicator */}
        {isFlying && (
          <div className="absolute top-1/4 left-1/2 transform -translate-x-1/2 -translate-y-1/2 z-30">
            <div
              className="px-3 sm:px-6 py-2 sm:py-3 rounded-xl text-xl sm:text-3xl font-bold text-yellow-300 animate-pulse"
              style={{
                background: "linear-gradient(135deg, rgba(255, 215, 0, 0.3) 0%, rgba(255, 140, 0, 0.3) 100%)",
                border: "3px solid rgba(255, 215, 0, 0.7)",
                textShadow: "0 0 20px rgba(255, 215, 0, 0.9), 0 0 40px rgba(255, 140, 0, 0.6)",
                boxShadow: "0 0 30px rgba(255, 215, 0, 0.5)",
              }}
            >
              ✨ FLYING ✨
              <div className="text-xs sm:text-sm text-center mt-1 text-yellow-200">
                {Math.ceil(flyingTimeLeft / 1000)}s
              </div>
            </div>
          </div>
        )}

        {/* Power-up indicators */}
        <div className="absolute bottom-6 left-6 flex flex-col gap-3 z-20">
          {isMagnetActive && (
            <div className="flex items-center gap-3 bg-blue-600/90 backdrop-blur-sm px-4 py-2 rounded-xl text-white shadow-lg border border-blue-400/50 animate-in slide-in-from-left duration-300">
              <span className="text-xl animate-bounce">🧲</span>
              <div className="flex flex-col">
                <span className="text-[10px] font-black uppercase tracking-widest text-blue-200">Magnet</span>
                <div className="h-1 w-20 bg-blue-900/50 rounded-full overflow-hidden mt-1">
                  <div
                    className="h-full bg-white transition-all duration-100"
                    style={{ width: `${Math.max(0, (magnetEndTime.current - Date.now()) / POWERUP_DURATION) * 100}%` }}
                  />
                </div>
              </div>
            </div>
          )}
          {isShieldActive && (
            <div className="flex items-center gap-3 bg-green-600/90 backdrop-blur-sm px-4 py-2 rounded-xl text-white shadow-lg border border-green-400/50 animate-in slide-in-from-left duration-300">
              <span className="text-xl animate-pulse">🛡️</span>
              <div className="flex flex-col">
                <span className="text-[10px] font-black uppercase tracking-widest text-green-200">Shield</span>
                <div className="h-1 w-20 bg-green-900/50 rounded-full overflow-hidden mt-1">
                  <div
                    className="h-full bg-white transition-all duration-100"
                    style={{ width: `${Math.max(0, (shieldEndTime.current - Date.now()) / POWERUP_DURATION) * 100}%` }}
                  />
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Game Over Overlay */}
        {isGameOver && (
          <div className="absolute inset-0 bg-neutral-950/90 backdrop-blur-md flex flex-col items-center justify-center z-50 animate-in fade-in duration-500">
            <div className="relative group">
              <div className="absolute -inset-8 bg-red-600 opacity-20 blur-3xl rounded-full group-hover:opacity-30 transition-opacity duration-500" />
              <h2 className="text-7xl font-black mb-2 text-white tracking-tighter drop-shadow-2xl">
                GAME <span className="text-red-500">OVER</span>
              </h2>
            </div>

            <p className="text-neutral-400 font-bold uppercase tracking-[0.3em] mb-12 text-sm">{gameOverReason}</p>

            <div className="grid grid-cols-3 gap-8 mb-16 w-full max-w-xl">
              <div className="flex flex-col items-center p-6 bg-white/5 rounded-3xl border border-white/10 hover:bg-white/10 transition-colors group">
                <span className="text-neutral-500 text-[10px] font-black uppercase tracking-widest mb-2">
                  Final Score
                </span>
                <span className="text-4xl font-black text-yellow-400 group-hover:scale-110 transition-transform">
                  {score}
                </span>
              </div>
              <div className="flex flex-col items-center p-6 bg-white/5 rounded-3xl border border-white/10 hover:bg-white/10 transition-colors group">
                <span className="text-neutral-500 text-[10px] font-black uppercase tracking-widest mb-2">
                  Loot Found
                </span>
                <div className="flex flex-col items-center gap-1">
                  <span className="text-xl font-bold text-yellow-300">🪙 {coinsCollected}</span>
                  <span className="text-xl font-bold text-purple-400">💎 {gemsCollected}</span>
                </div>
              </div>
              <div className="flex flex-col items-center p-6 bg-white/5 rounded-3xl border border-white/10 hover:bg-white/10 transition-colors group">
                <span className="text-neutral-500 text-[10px] font-black uppercase tracking-widest mb-2">Distance</span>
                <span className="text-3xl font-black text-white group-hover:scale-110 transition-transform">
                  {Math.round(scrollOffset)}m
                </span>
              </div>
            </div>

            <div className="flex gap-6">
              <button
                onClick={restartGame}
                className="group relative bg-yellow-500 hover:bg-yellow-400 text-neutral-950 font-black py-5 px-12 rounded-2xl text-xl transition-all hover:scale-105 active:scale-95 shadow-[0_0_30px_rgba(234,179,8,0.3)]"
              >
                <div className="absolute inset-0 rounded-2xl border-b-4 border-yellow-700 opacity-50" />
                RETRY RUN
              </button>
              <button
                onClick={goToMenu}
                className="bg-neutral-800 hover:bg-neutral-700 text-white font-black py-5 px-12 rounded-2xl text-xl transition-all hover:scale-105 active:scale-95 border border-white/10"
              >
                MAIN MENU
              </button>
            </div>

            <p className="text-neutral-600 mt-12 text-xs font-bold uppercase tracking-widest animate-pulse">
              Press <span className="text-neutral-400">SPACE</span> to quick restart
            </p>
          </div>
        )}

        {/* Death Screen - Continue/Restart/Menu options */}
        {showDeathScreen && !isGameOver && (
          <div className="absolute inset-0 bg-neutral-950/85 backdrop-blur-sm flex flex-col items-center justify-center z-50 animate-in fade-in duration-300">
            <div className="text-center mb-4">
              <span className="text-4xl mb-2 block">💀</span>
              <h2 className="text-2xl font-black text-white mb-1">YOU DIED!</h2>
              <p className="text-neutral-400 text-sm">{gameOverReason}</p>
            </div>

            {/* Lives remaining */}
            <div className="flex items-center gap-2 mb-6 bg-white/10 px-4 py-2 rounded-full">
              <span className="text-xs font-bold text-neutral-400 uppercase">Lives:</span>
              <div className="flex gap-1">
                {[...Array(STARTING_LIVES)].map((_, i) => (
                  <span
                    key={i}
                    className={`text-lg transition-all ${i < lives ? "opacity-100" : "opacity-30 grayscale"}`}
                  >
                    ❤️
                  </span>
                ))}
              </div>
            </div>

            {/* Current stats */}
            <div className="flex gap-4 mb-6 text-sm">
              <div className="flex items-center gap-1 bg-yellow-500/20 px-3 py-1 rounded-full">
                <span>⭐</span>
                <span className="font-bold text-yellow-400">{score}</span>
              </div>
              <div className="flex items-center gap-1 bg-yellow-600/20 px-3 py-1 rounded-full">
                <span>🪙</span>
                <span className="font-bold text-yellow-300">{coinsCollected}</span>
              </div>
              <div className="flex items-center gap-1 bg-purple-500/20 px-3 py-1 rounded-full">
                <span>💎</span>
                <span className="font-bold text-purple-400">{gemsCollected}</span>
              </div>
            </div>

            {/* Action buttons */}
            <div className="flex flex-col gap-2 w-full max-w-[200px]">
              <button
                onClick={continueGame}
                className="bg-green-500 hover:bg-green-400 text-white font-black py-3 px-6 rounded-xl text-sm transition-all hover:scale-105 active:scale-95 shadow-lg"
              >
                ▶️ CONTINUE
              </button>
              <button
                onClick={restartGame}
                className="bg-yellow-500 hover:bg-yellow-400 text-neutral-900 font-black py-3 px-6 rounded-xl text-sm transition-all hover:scale-105 active:scale-95 shadow-lg"
              >
                🔄 RESTART
              </button>
              <button
                onClick={goToMenu}
                className="bg-neutral-700 hover:bg-neutral-600 text-white font-bold py-3 px-6 rounded-xl text-sm transition-all hover:scale-105 active:scale-95"
              >
                📋 MENU
              </button>
            </div>
          </div>
        )}

        {/* HUD - Top bar centered */}
        <div className="absolute top-2 left-1/2 -translate-x-1/2 z-20 flex items-center gap-3">
          {/* Lives */}
          <div className="flex gap-0.5">
            {Array.from({ length: MAX_LIVES }).map((_, i) => (
              <span
                key={i}
                className={`text-xs transition-all ${i < lives ? "opacity-100" : "opacity-30 grayscale"}`}
              >
                ❤️
              </span>
            ))}
          </div>
          
          {/* Score */}
          <div className="bg-black/60 px-2 py-0.5 rounded-full flex items-center gap-2">
            <span className="text-yellow-400 font-bold text-xs">{score}</span>
            <span className="text-[10px]">🪙{coinsCollected}</span>
            <span className="text-[10px]">💎{gemsCollected}</span>
          </div>
        </div>

        {/* Power-up indicators - bottom center */}
        <div className="absolute bottom-2 left-1/2 -translate-x-1/2 flex gap-1 z-20">
          {isMagnetActive && (
            <div className="bg-blue-600/80 px-1.5 py-0.5 rounded text-[10px] text-white">
              🧲
            </div>
          )}
          {isShieldActive && (
            <div className="bg-green-600/80 px-1.5 py-0.5 rounded text-[10px] text-white">
              🛡️
            </div>
          )}
          {isFlying && (
            <div className="bg-purple-600/80 px-1.5 py-0.5 rounded text-[10px] text-white">
              🪽
            </div>
          )}
        </div>

        {/* Game Over Overlay */}
        {isGameOver && (
          <div className="absolute inset-0 bg-neutral-950/90 backdrop-blur-md flex flex-col items-center justify-center z-50 animate-in fade-in duration-500">
            <div className="relative group">
              <div className="absolute -inset-8 bg-red-600 opacity-20 blur-3xl rounded-full group-hover:opacity-30 transition-opacity duration-500" />
              <h2 className="text-7xl font-black mb-2 text-white tracking-tighter drop-shadow-2xl">
                GAME <span className="text-red-500">OVER</span>
              </h2>
            </div>

            <p className="text-neutral-400 font-bold uppercase tracking-[0.3em] mb-12 text-sm">{gameOverReason}</p>

            <div className="grid grid-cols-3 gap-8 mb-16 w-full max-w-xl">
              <div className="flex flex-col items-center p-6 bg-white/5 rounded-3xl border border-white/10 hover:bg-white/10 transition-colors group">
                <span className="text-neutral-500 text-[10px] font-black uppercase tracking-widest mb-2">
                  Final Score
                </span>
                <span className="text-4xl font-black text-yellow-400 group-hover:scale-110 transition-transform">
                  {score}
                </span>
              </div>
              <div className="flex flex-col items-center p-6 bg-white/5 rounded-3xl border border-white/10 hover:bg-white/10 transition-colors group">
                <span className="text-neutral-500 text-[10px] font-black uppercase tracking-widest mb-2">
                  Loot Found
                </span>
                <div className="flex flex-col items-center gap-1">
                  <span className="text-xl font-bold text-yellow-300">🪙 {coinsCollected}</span>
                  <span className="text-xl font-bold text-purple-400">💎 {gemsCollected}</span>
                </div>
              </div>
              <div className="flex flex-col items-center p-6 bg-white/5 rounded-3xl border border-white/10 hover:bg-white/10 transition-colors group">
                <span className="text-neutral-500 text-[10px] font-black uppercase tracking-widest mb-2">Distance</span>
                <span className="text-3xl font-black text-white group-hover:scale-110 transition-transform">
                  {Math.round(scrollOffset)}m
                </span>
              </div>
            </div>

            <div className="flex gap-6">
              <button
                onClick={restartGame}
                className="group relative bg-yellow-500 hover:bg-yellow-400 text-neutral-950 font-black py-5 px-12 rounded-2xl text-xl transition-all hover:scale-105 active:scale-95 shadow-[0_0_30px_rgba(234,179,8,0.3)]"
              >
                <div className="absolute inset-0 rounded-2xl border-b-4 border-yellow-700 opacity-50" />
                RETRY RUN
              </button>
              <button
                onClick={goToMenu}
                className="bg-neutral-800 hover:bg-neutral-700 text-white font-black py-5 px-12 rounded-2xl text-xl transition-all hover:scale-105 active:scale-95 border border-white/10"
              >
                MAIN MENU
              </button>
            </div>

            <p className="text-neutral-600 mt-12 text-xs font-bold uppercase tracking-widest animate-pulse">
              Press <span className="text-neutral-400">SPACE</span> to quick restart
            </p>
          </div>
        )}

        </div>{/* End of scaled wrapper */}
      </div>{/* End of game container */}

      {/* Mobile Touch Controls - Compact */}
      {isMobile && (
        <div className="flex justify-center gap-3 mt-2">
          <button
            onTouchStart={(e) => { e.preventDefault(); handleJumpUp(); }}
            className="w-14 h-14 rounded-full bg-yellow-500/90 active:bg-yellow-400 flex items-center justify-center shadow-md border-2 border-yellow-600 transition-all active:scale-95"
          >
            <span className="text-xl">⬆️</span>
          </button>
          <button
            onTouchStart={(e) => { e.preventDefault(); handleDropDown(); }}
            className="w-14 h-14 rounded-full bg-orange-500/90 active:bg-orange-400 flex items-center justify-center shadow-md border-2 border-orange-600 transition-all active:scale-95"
          >
            <span className="text-xl">⬇️</span>
          </button>
        </div>
      )}

      {/* Controls hint */}
      <div className="mt-1 text-white text-center">
        <p className="text-[8px] text-gray-400">Swipe or tap buttons • Stay on platforms! 🔥</p>
      </div>
    </div>
  )
}

export default TreasureHunterGame
