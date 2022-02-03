import './style.css'
import * as dat from 'lil-gui'
import * as THREE from 'three'
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js'
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'
import { DRACOLoader } from 'three/examples/jsm/loaders/DRACOLoader.js'

import fireFliesFragmentShader from './shaders/fireflies/fragment.glsl'
import firefliexVertexShader from './shaders/fireflies/vertex.glsl'

import portalFragmentShader from './shaders/portal/fragment.glsl'
import portalVertexShader from './shaders/portal/vertex.glsl'
/**
 * SpectorJS
 */
// const SPECTOR = require('spectorjs')
// const spector = new SPECTOR.Spector()
// spector.displayUI()

/**
 * Base
 */

// Debug
const debugObject = {}

const gui = new dat.GUI({
 width: 250,
})

// Canvas
const canvas = document.querySelector('canvas.webgl')

// Scene
const scene = new THREE.Scene()

/**
 * Loaders
 */
// Texture loader
const textureLoader = new THREE.TextureLoader()

// Draco loader
const dracoLoader = new DRACOLoader()
dracoLoader.setDecoderPath('draco/')

// GLTF loader
const gltfLoader = new GLTFLoader()
gltfLoader.setDRACOLoader(dracoLoader)

const bakedTeture = textureLoader.load('baked.jpg')
bakedTeture.flipY = false // very important
bakedTeture.encoding = THREE.sRGBEncoding // very important

const bakedMaterial = new THREE.MeshBasicMaterial({
 map: bakedTeture,
})

const poleLightMaterial = new THREE.MeshBasicMaterial({
 color: '#FFA35B',
})

/**
 * Models
 */
gltfLoader.load('portal_scene.glb', (gltf) => {
 console.log('loaded : ', gltf.scene)

 const model = gltf.scene

 model.traverse((child) => {
  if (child.isMesh) child.material = bakedMaterial
 })

 // const bakedMesh = model.find((child) => child.name === 'baked')
 // bakedMesh.material = bakedMaterial

 scene.add(model)

 // -- Emissive materials
 model.children.find((child) => child.name === 'PoleLightA').material =
  poleLightMaterial
 model.children.find((child) => child.name === 'PoleLightB').material =
  poleLightMaterial
 model.children.find((child) => child.name === 'Portal').material =
  portalLightMaterial
})

let positionArray
let scaleArray

function loadFireFlies() {
 positionArray = new Float32Array(debugObject.firefliesCount * 3)
 scaleArray = new Float32Array(debugObject.firefliesCount * 1)

 for (let i = 0; i < debugObject.firefliesCount; i++) {
  positionArray[i * 3 + 0] = (Math.random() - 0.5) * 4
  positionArray[i * 3 + 1] = Math.random() * 1.5
  positionArray[i * 3 + 2] = (Math.random() - 0.5) * 4
  scaleArray[i] = Math.random()
 }

 firefliesGeometry.setAttribute(
  'position',
  new THREE.BufferAttribute(positionArray, 3)
 )

 firefliesGeometry.setAttribute(
  'aScale',
  new THREE.BufferAttribute(scaleArray, 1)
 )
}

/**
 * Portal
 */

debugObject.portalColorStart = '#14b9ff'
debugObject.portalColorEnd = '#05203d'

gui.addColor(debugObject, 'portalColorStart').onChange(() => {
 portalLightMaterial.uniforms.uColorStart.value.set(
  debugObject.portalColorStart
 )
}).name("Portal intérieur")

gui.addColor(debugObject, 'portalColorEnd').onChange(() => {
 portalLightMaterial.uniforms.uColorEnd.value.set(
  debugObject.portalColorEnd
 )
}).name("Portal extérieur")

const portalLightMaterial = new THREE.ShaderMaterial({
 vertexShader: portalVertexShader,
 fragmentShader: portalFragmentShader,
 side: THREE.DoubleSide,
 uniforms: {
  uTime: { value: 0 },
  uColorStart: { value: new THREE.Color(debugObject.portalColorStart) },
  uColorEnd: { value: new THREE.Color(debugObject.portalColorEnd) },
 },
})

/**
 * Fireflies
 */
const firefliesGeometry = new THREE.BufferGeometry()
debugObject.firefliesCount = 50

loadFireFlies()

const firefliesMaterial = new THREE.ShaderMaterial({
 transparent: true,
 blending: THREE.AdditiveBlending, // add color on objects are behind, bad for performances
 depthWrite: false, // do not hide particle under another particle
 uniforms: {
  uTime: { value: 0 },
  uPixelRatio: { value: Math.min(window.devicePixelRatio, 2.0) },
  uSize: {
   value: 100,
  },
 },
 vertexShader: firefliexVertexShader,
 fragmentShader: fireFliesFragmentShader,
})

gui
 .add(debugObject, 'firefliesCount')
 .min(10)
 .max(100)
 .step(10)
 .onChange(() => {
  loadFireFlies()
 })
 .name('Nombre lucioles')

gui
 .add(firefliesMaterial.uniforms.uSize, 'value')
 .min(0)
 .max(500)
 .step(1)
 .onChange(() => {})
 .name('Taille lucioles')

const fireflies = new THREE.Points(firefliesGeometry, firefliesMaterial)
scene.add(fireflies)

/**
 * Sizes
 */
const sizes = {
 width: window.innerWidth,
 height: window.innerHeight,
}

window.addEventListener('resize', () => {
 // Update sizes
 sizes.width = window.innerWidth
 sizes.height = window.innerHeight

 // Update camera
 camera.aspect = sizes.width / sizes.height
 camera.updateProjectionMatrix()

 // Update renderer
 renderer.setSize(sizes.width, sizes.height)
 renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))

 // update fireflies
 firefliesMaterial.uniforms.uPixelRatio.value = Math.min(
  window.devicePixelRatio,
  2
 )
})

/**
 * Camera
 */
// Base camera
const camera = new THREE.PerspectiveCamera(
 45,
 sizes.width / sizes.height,
 0.1,
 100
)
camera.position.x = 4
camera.position.y = 2
camera.position.z = 4
scene.add(camera)

// Controls
const controls = new OrbitControls(camera, canvas)
controls.enableDamping = true

/**
 * Renderer
 */
const renderer = new THREE.WebGLRenderer({
 canvas: canvas,
 antialias: true,
})
renderer.setSize(sizes.width, sizes.height)
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
renderer.outputEncoding = THREE.sRGBEncoding // very important

debugObject.clearColor = '#2d2d2a'
renderer.setClearColor(debugObject.clearColor)

gui
 .addColor(debugObject, 'clearColor')
 .onChange(() => {
  renderer.setClearColor(debugObject.clearColor)
 })
 .name('Couleur de fond')

/**
 * Animate
 */
const clock = new THREE.Clock()

const tick = () => {
 const elapsedTime = clock.getElapsedTime()

 // Update fireflies
 firefliesMaterial.uniforms.uTime.value = elapsedTime

 // Update portal
 portalLightMaterial.uniforms.uTime.value = elapsedTime

 // Update controls
 controls.update()

 // Render
 renderer.render(scene, camera)

 // Call tick again on the next frame
 window.requestAnimationFrame(tick)
}

tick()
