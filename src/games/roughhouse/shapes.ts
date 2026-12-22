import * as T from 'three'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'

export type Point = [number, number, number]
const tau = Math.PI * 2

/** Bake tint and pose into one static mesh per assembly, including the balls and trim. */
export class Shapes {
  private parts: T.BufferGeometry[] = []

  add(g: T.BufferGeometry, colour: string, at: Point, rotation: Point = [0, 0, 0]) {
    g.rotateX(rotation[0]).rotateY(rotation[1]).rotateZ(rotation[2]).translate(...at)
    const vertexCount = g.getAttribute('position').count
    const rgb = new T.Color(colour)
    const tint = new Float32Array(vertexCount * 3)
    for (let i = 0; i < vertexCount; i++) rgb.toArray(tint, 3 * i)
    g.setAttribute('color', new T.BufferAttribute(tint, 3))
    g.deleteAttribute('uv')
    if (!g.index) g.setIndex(Array.from({length: vertexCount}, (_, i) => i))
    this.parts.push(g)
  }

  box(at: Point, size: Point, colour: string, radius = .1, rotation?: Point) {
    this.add(new RoundedBoxGeometry(...size, 2, radius), colour, at, rotation)
  }

  puff(at: Point, scale: Point, colour: string, segments = 16) {
    this.add(new T.SphereGeometry(1, segments, Math.max(8, segments / 2)).scale(...scale), colour, at)
  }

  cylinder(at: Point, radius: number, height: number, colour: string, top = radius) {
    this.add(new T.CylinderGeometry(top, radius, height, 32), colour, at)
  }

  tube(points: Point[], width: number, colour: string, steps = 24) {
    const curve = new T.CatmullRomCurve3(points.map(p => new T.Vector3(...p)))
    this.add(new T.TubeGeometry(curve, steps, width, 10), colour, [0, 0, 0])
  }

  ring(at: Point, radius: number, width: number, colour: string, depth = 1) {
    // Small trim rings repeat across the entire skyline and slalom.
    const g = new T.TorusGeometry(radius, width, width < .1 ? 6 : 10, radius < .9 ? 28 : 40)
      .rotateX(Math.PI / 2).scale(1, 1, depth)
    this.add(g, colour, at)
  }

  star(at: Point, size: number, colour: string) {
    const shape = new T.Shape()
    for (let i = 0; i < 10; i++) {
      const a = i * tau / 10
      const r = i % 2 ? size * .53 : size
      if (!i) shape.moveTo(0, size)
      else shape.lineTo(r * Math.sin(a), r * Math.cos(a))
    }
    shape.closePath()
    this.add(new T.ExtrudeGeometry(shape, {
      depth: size * .18, bevelSize: size * .09, bevelThickness: size * .1, bevelSegments: 2
    }), colour, at)
  }

  mesh(shininess = 55) {
    const geometry = mergeGeometries(this.parts)!
    this.parts = []
    return new T.Mesh(geometry, new T.MeshPhongMaterial({vertexColors: true, shininess, specular: 0x998ca8}))
  }
}
