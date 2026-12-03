import * as THREE from 'three'

let heartGeo: THREE.ExtrudeGeometry | null = null
/** A small extruded heart, centered, about 1 unit tall. */
export function getHeartGeometry() {
  if (heartGeo) return heartGeo
  const s = new THREE.Shape()
  s.moveTo(25, 25)
  s.bezierCurveTo(25, 25, 20, 0, 0, 0)
  s.bezierCurveTo(-30, 0, -30, 35, -30, 35)
  s.bezierCurveTo(-30, 55, -10, 77, 25, 95)
  s.bezierCurveTo(60, 77, 80, 55, 80, 35)
  s.bezierCurveTo(80, 35, 80, 0, 50, 0)
  s.bezierCurveTo(35, 0, 25, 25, 25, 25)
  const g = new THREE.ExtrudeGeometry(s, {
    depth: 18,
    bevelEnabled: true,
    bevelSegments: 3,
    bevelSize: 6,
    bevelThickness: 6,
    curveSegments: 16,
  })
  g.center()
  g.rotateZ(Math.PI)
  g.scale(0.011, 0.011, 0.011)
  heartGeo = g
  return g
}
