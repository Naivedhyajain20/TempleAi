import { useFrame, useThree } from "@react-three/fiber";
import { OrbitControls, useGLTF } from "@react-three/drei";
import { useEffect, useMemo, useRef } from "react";
import * as T from "three";
import type { OrbitControls as Orbit } from "three-stdlib";
import { places, type Point, type Place } from "./places";
import { snapshot } from "./crowd";
export const presets: [string, Point, Point][] = [
  ["Complete temple", [69, 40, 91], [0, 14, 0]],
  ["Main front", [94, 18, 5], [0, 14, 0]],
  ["Aerial campus", [139, 154, 158], [0, 0, 10]],
  ["Religious landmarks", [20, 39, 51], [-15, 13, 0]],
  ["Public facilities", [100, 65, 91], [32, 2, 22]],
  ["Arabian Sea", [-68, 35, 39], [-15, 10, -22]],
  ["Accommodation", [7, 49, 21], [0, 6, 80]],
  ["Crowd density", [87, 108, 69], [17, 0, 8]],
  ["Top view", [0, 208, 0.1], [0, 0, 0]],
  ["Visitor view", [60, 1.75, 1], [0, 10, 0]],
  ["Interior study", [-11.8, 6.3, 0.2], [-20, 4.8, 0]],
];
export const lights = [
  ["Day", "#77b6da", "#fff7dc", 1.35, 2.85, "#257d89"],
  ["Sunset", "#d48a70", "#ffcb8d", 1.55, 2.15, "#416478"],
  ["Night", "#12223e", "#ffc280", 0.58, 0.48, "#102f44"],
  ["Sunrise", "#efbd9b", "#ffe0ae", 1.82, 2.1, "#418495"],
] as const;
export type Flight = { index: number; place?: Place; zoom?: number };
export interface SceneProps {
  flight: Flight;
  selected?: Place;
  visible: Place[];
  layers: boolean[];
  quality: number;
  time: number;
  rotate: boolean;
  moving: boolean;
  labels: boolean;
  lang: number;
  heat: boolean;
  people: boolean;
  crowd: ReturnType<typeof snapshot>;
  pick: (p: Place) => void;
  panel: HTMLElement | null;
  ready: () => void;
  lower: () => void;
  stop: () => void;
}
const axis = new T.Vector3(),
  dummy = new T.Object3D();
function Navigator({
  flight,
  visible,
  rotate,
  moving,
  labels,
  lang,
  selected,
  panel,
  lower,
  stop,
}: SceneProps) {
  const ref = useRef<Orbit>(null),
    { camera, size } = useThree();
  const anim = useRef<{
    from: T.Vector3;
    to: T.Vector3;
    a: T.Vector3;
    b: T.Vector3;
    t: number;
  } | null>(null);
  const stats = useRef({ n: 0, t: 0 });
  useEffect(() => {
    const c = ref.current;
    if (!c) return;
    const p = flight.place,
      i = flight.index;
    const [, eye, aim] = presets[i];
    let b = new T.Vector3(...aim);
    const
      to = new T.Vector3(...eye);
    if (p) {
      b.set(...p.position);
      b.y *= 0.56;
      const dist =
        p.category === 0
          ? 65
          : p.category === 7
            ? 38
            : p.id === "ocean"
              ? 57
              : 21;
      to.copy(b).add(
        new T.Vector3(
          0.55,
          0.61,
          p.position[2] > 32 ? -0.84 : 0.9,
        ).multiplyScalar(dist),
      );
      if (["jyoti", "aarti", "nandi"].includes(p.id)) {
        b.set(...p.position);
        to.copy(b).add(new T.Vector3(6, 2, 1));
      }
    }
    if (flight.zoom) {
      b = c.target.clone();
      to.copy(camera.position).sub(b).multiplyScalar(flight.zoom).add(b);
    } else if (i !== 9 && i !== 10 && !p)
      to.sub(b)
        .multiplyScalar(
          Math.max(0.93, Math.min(1.85, (1.16 * size.height) / size.width)),
        )
        .add(b);
    anim.current = {
      from: camera.position.clone(),
      to,
      a: c.target.clone(),
      b,
      t: moving ? 0.001 : 1,
    };
    c.autoRotate = false;
  }, [flight, camera, size.width, size.height, moving]);
  useFrame((_, dt) => {
    const c = ref.current;
    if (!c) return;
    const f = anim.current;
    if (f) {
      if (!moving) f.t = 1;
      f.t = Math.min(1, f.t + dt / 0.9);
      const k = f.t * f.t * (3 - 2 * f.t);
      c.target.lerpVectors(f.a, f.b, k);
      camera.position.lerpVectors(f.from, f.to, k);
      camera.position.y +=
        Math.sin(Math.PI * k) * Math.min(30, f.from.distanceTo(f.to) * 0.4);
      if (f.t === 1) anim.current = null;
    }
    c.autoRotate = rotate && !anim.current;
    camera.position.y = Math.max(0.9, camera.position.y);
    c.target.y = Math.max(0, c.target.y);
    c.update();
    const stat = stats.current;
    stat.n++;
    stat.t += dt;
    if (stat.t > 4) {
      if (stat.n / stat.t < 23) lower();
      stat.n = stat.t = 0;
    }
    if (!panel || !labels) return;
    camera.updateMatrixWorld();
    const boxes: number[][] = [];
    for (const el of Array.from(
      panel.querySelectorAll<HTMLButtonElement>("[data-place]"),
    )) {
      const place = visible.find((p) => p.id === el.dataset.place);
      if (!place) {
        el.hidden = true;
        continue;
      }
      axis.set(...place.position);
      const far = camera.position.distanceTo(axis) > 155;
      axis.project(camera);
      const x = ((axis.x + 1) * size.width) / 2,
        y = ((1 - axis.y) * size.height) / 2;
      const compact =
        place !== selected && (far || size.width < 560 || boxes.length >= 3);
      if (el.dataset.compact !== String(compact))
        el.dataset.compact = String(compact);
      const w = compact
        ? 34
        : Math.max(
            44,
            el.offsetWidth || Math.min(220, 48 + place.labels[lang].length * 8),
          );
      const hide =
        ((flight.index === 10 ||
          selected?.id === "jyoti" ||
          selected?.id === "aarti" ||
          selected?.id === "nandi") &&
          place.category !== 1) ||
        (x > size.width - 320 &&
          selected !== place &&
          size.width > 720 &&
          selected !== undefined) ||
        (x - w / 2 < (size.width > 750 ? 132 : 76) && y < 250) ||
        axis.z > 1 ||
        axis.z < 0 ||
        x < w / 2 ||
        x > size.width - w / 2 ||
        y < 45 ||
        y > size.height - 72 ||
        boxes.length >= (size.width < 520 ? 4 : 9) ||
        boxes.some(
          ([X, Y, W]) =>
            Math.abs(X - x) < (w + W) / 2 + 9 && Math.abs(Y - y) < 43,
        );
      if (el.hidden !== !!hide) el.hidden = !!hide;
      if (!hide) {
        boxes.push([x, y, w]);
        el.style.transform =
          "translate3d(" +
          Math.round(x) +
          "px," +
          Math.round(y) +
          "px,0) translate(-50%,-50%)";
      }
    }
  });
  return (
    <OrbitControls
      ref={ref}
      makeDefault
      enableDamping={moving}
      dampingFactor={0.12}
      minDistance={2}
      maxDistance={410}
      maxPolarAngle={Math.PI * 0.496}
      autoRotateSpeed={0.65}
      onStart={() => {
        anim.current = null;
        stop();
      }}
    />
  );
}
function Fabric({ moving }: { moving: boolean }) {
  const m = useRef<T.Mesh<T.PlaneGeometry>>(null);
  useFrame(({ clock }) => {
    const a = m.current!.geometry.attributes.position;
    const t = moving ? clock.elapsedTime : 0;
    for (let i = 0; i < a.count; i++) {
      const u = (i % 25) / 24,
        v = Math.floor(i / 25) / 10;
      a.setXYZ(
        i,
        -u * 9,
        1.75 -
          3.6 * v * (1 - u) -
          u * 0.87 +
          Math.sin(8 * u - t * 3) * u * 0.42,
        u * Math.sin(10 * u - t * 4) * 1.36,
      );
    }
    a.needsUpdate = true;
  });
  return (
    <mesh ref={m} position={[-20, 50, 0]} frustumCulled={false}>
      <planeGeometry args={[9, 4, 24, 10]} />
      <meshBasicMaterial color="#e74c11" side={T.DoubleSide} />
    </mesh>
  );
}
function Sea({ time, moving }: { time: number; moving: boolean }) {
  const shader = useRef<T.ShaderMaterial>(null);
  useFrame(({ clock }) => {
    shader.current!.uniforms.t.value = moving ? clock.elapsedTime : 0;
  });
  return (
    <mesh position={[0, -1.4, -550]} rotation={[-Math.PI / 2, 0, 0]}>
      <planeGeometry args={[2000, 1000]} />
      <shaderMaterial
        ref={shader}
        uniforms={{
          t: { value: 0 },
          water: { value: new T.Color(lights[time][5]) },
          sky: { value: new T.Color(lights[time][1]) },
        }}
        vertexShader={`varying vec3 v;void main(){v=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(v,1.);}`}
        fragmentShader={`uniform float t;uniform vec3 water,sky;varying vec3 v;
 void main(){vec2 p=v.xz; float d=distance(cameraPosition,v);
 float s=sin(p.y*1.3+t*1.4+sin(p.x*.32)+sin(p.y*.47+t))+sin(p.y*3.7+t*1.8+sin(p.x*.73+t))*.5;
 float foam=smoothstep(-65.,-55.,p.y+s*1.3)*smoothstep(.52,1.3,s);
 vec3 c=mix(water,sky,clamp(d/510.+s*.055,0.,1.))+vec3(foam*.54+smoothstep(1.27,1.49,s)*.11);
 gl_FragColor=vec4(c,1.);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
 }`}
      />
    </mesh>
  );
}
function Walkers({ count, moving }: { count: number; moving: boolean }) {
  const bodies = useRef<T.InstancedMesh>(null),
    heads = useRef<T.InstancedMesh>(null);
  useEffect(() => {
    for (let i = 0; i < count; i++)
      bodies.current!.setColorAt(
        i,
        new T.Color(
          ["#f7e3bd", "#bf5938", "#548396", "#8d4749", "#fff4de"][i % 5],
        ),
      );
    bodies.current!.instanceColor!.needsUpdate = true;
  }, [count]);
  useFrame(({ clock }) => {
    const t = moving ? clock.elapsedTime : 0;
    for (let i = 0; i < count; i++) {
      let x = 46 + ((i * 13.417 + t * 0.76) % 26),
        z = ((i * 1.37) % 6) - 3;
      if (i % 3 === 1) {
        x = ((i * 17.7 + t * 0.7) % 94) - 46;
        z = 28 + (i % 4) * 0.47;
      }
      if (i % 3 === 2) {
        x = 47 + ((i * 1.3) % 14);
        z = 11 + 2 * (i % 4);
      }
      dummy.position.set(x, 0.76 + 0.04 * Math.sin(i + t * 6), z);
      dummy.updateMatrix();
      bodies.current!.setMatrixAt(i, dummy.matrix);
      dummy.position.y += 0.78;
      dummy.updateMatrix();
      heads.current!.setMatrixAt(i, dummy.matrix);
    }
    bodies.current!.instanceMatrix.needsUpdate =
      heads.current!.instanceMatrix.needsUpdate = true;
  });
  return (
    <group name="SimulatedDevotees">
      <instancedMesh
        ref={bodies}
        frustumCulled={false}
        args={[undefined, undefined, count]}
      >
        <capsuleGeometry args={[0.245, 0.86, 3, 6]} />
        <meshStandardMaterial />
      </instancedMesh>
      <instancedMesh
        ref={heads}
        frustumCulled={false}
        args={[undefined, undefined, count]}
      >
        <sphereGeometry args={[0.175, 7, 5]} />
        <meshStandardMaterial color="#784935" />
      </instancedMesh>
    </group>
  );
}

// Share the cached geometry, but isolate visibility and lighting per viewport.
function Model({
  layers,
  quality,
  selected,
  pick,
  flight,
  ready,
  time,
  moving,
}: SceneProps) {
  const gl = useThree((s) => s.gl);
  const { scene } = useGLTF("/somnath.glb");
  const model = useMemo(() => {
    const root = scene.clone(true);
    const materials = new Map<T.Material, T.MeshStandardMaterial>();
    root.traverse((o) => {
      if (!(o instanceof T.Mesh)) return;
      const original = o.material;
      if (!materials.has(original)) {
        const m = original.clone();
        if (
          [
            "stone",
            "shade",
            "light",
            "paving",
            "grass",
            "leaf",
            "rock",
          ].includes(m.name)
        ) {
          m.onBeforeCompile = (s) => {
            s.vertexShader =
              "varying vec3 world;\n" +
              s.vertexShader.replace(
                "#include <project_vertex>",
                `
 vec4 wp=vec4(transformed,1.);
 #ifdef USE_INSTANCING
 wp=instanceMatrix*wp;
 #endif
 world=(modelMatrix*wp).xyz;
 #include <project_vertex>`,
              );
            s.fragmentShader =
              "varying vec3 world;\n" +
              s.fragmentShader.replace(
                "#include <color_fragment>",
                `
 #include <color_fragment>
 vec3 q=floor(world*34.);
 float grain=fract(sin(dot(q,vec3(12.9898,78.233,19.14)))*43758.5453);
 vec2 st=world.xz*.55;
 float seams=min(fract(st.x),fract(st.y));
 float stain=sin(world.y*3.8+sin(world.x*.45)+sin(world.z*.82));
 // Fade fine grain in the distance and vary stone courses at human scale.
 float detail=1.-smoothstep(14.,70.,distance(cameraPosition,world));
 float course=floor(world.y*2.4);
 float block=floor((world.x+world.z)*.86+mod(course,2.)*.5);
 float mineral=fract(sin(dot(vec2(block,course),vec2(12.9898,78.233)))*43758.5453);
 if(world.y>.1) diffuseColor.rgb*=vec3(1.0,.98,.95)+.075*(mineral-.5);
 diffuseColor.rgb*=.97+.21*(grain-.5)*detail+.045*sin(world.y*26.+sin(world.x*3.))+.042*stain;
 diffuseColor.rgb*=.83+.17*smoothstep(0.,1.4,world.y);
 if(world.y<.03)diffuseColor.rgb*=.79+.21*smoothstep(.0,.035,seams);
 `,
              );
          };
        }
        materials.set(original, m);
      }
      o.material = materials.get(original)!;
      o.receiveShadow = true;
    });
    return { root, materials };
  }, [scene]);
  useEffect(() => {
    ready();
    return () => {
      model.materials.forEach((m) => m.dispose());
      model.root.traverse((o) => {
        if (o instanceof T.InstancedMesh) o.dispose();
      });
    };
  }, [model, ready]);
  const inside =
    flight.index === 10 ||
    ["jyoti", "nandi", "aarti"].includes(selected?.id ?? "");
  useEffect(() => {
    gl.shadowMap.autoUpdate = false;
    gl.shadowMap.needsUpdate = true;
    for (const group of model.root.children) {
      const id = group.name;
      const category =
        places.find((p) => p.id === id || p.id + "Roof" === id)?.category ??
        (["court", "street"].includes(id) ? -1 : 0);
      group.visible =
        (category < 0 || layers[category]) &&
        !(inside && /Roof|Shikhara|TempleFlag/.test(id));
      group.traverse((o) => {
        if (o instanceof T.Mesh)
          o.castShadow =
            (quality > 0 || category === 0) &&
            !["court", "street", "plinth", "ocean"].includes(id);
      });
    }
  }, [inside, model, layers, quality, time, gl]);
  return (
    <group>
      <primitive
        object={model.root}
        dispose={null}
        onClick={(e: import("@react-three/fiber").ThreeEvent<MouseEvent>) => {
          if (e.delta > 4) return;
          let o = e.object;
          while (o.parent && o.parent !== model.root) o = o.parent;
          const id = o.name.replace(/Roof$/, "");
          const hit =
            places.find((p) => p.id === id) ||
            (/Shikhara|TempleFlag/.test(id) ? places[0] : null);
          if (hit) {
            e.stopPropagation();
            pick(hit);
          }
        }}
      />
      {layers[0] && !inside && <Fabric moving={moving} />}
      {inside && (
        <pointLight position={[-18, 8, 0]} intensity={90} color="#ffd089" />
      )}
      {time === 2 &&
        [-28, 0, 25].map((x) => (
          <pointLight
            key={x}
            position={[x, 10, 18]}
            color="#ffc077"
            intensity={500}
            distance={65}
          />
        ))}
    </group>
  );
}
export default function Scene(props: SceneProps) {
  const { time, layers, quality, moving, selected, heat, crowd, people } =
    props;
  const [, sky, sun, ambient, key] = lights[time];
  const cloud = useRef<T.ShaderMaterial>(null);
  useFrame(({ clock }) => {
    if (cloud.current)
      cloud.current.uniforms.t.value = moving ? clock.elapsedTime : 0;
  });
  return (
    <>
      <color attach="background" args={[sky]} />
      <fog attach="fog" args={[sky, 165, 570]} />
      <hemisphereLight args={[sun, "#a88874", ambient]} />
      <directionalLight
        key={quality}
        position={[
          time === 1 ? -60 : 74,
          time === 0 ? 59 : 32,
          time === 0 ? -22 : 42,
        ]}
        intensity={key}
        color={sun}
        castShadow
        shadow-mapSize-width={quality >= 2 ? 2048 : 1024}
        shadow-mapSize-height={quality >= 2 ? 2048 : 1024}
        shadow-camera-left={-83}
        shadow-camera-right={83}
        shadow-camera-top={83}
        shadow-camera-bottom={-83}
        shadow-camera-far={235}
        shadow-radius={2}
        shadow-normalBias={0.045}
        shadow-bias={-0.00018}
      />
      <Navigator {...props} />
      <Model {...props} />
      {layers[12] && (
        <>
          <mesh>
            <sphereGeometry args={[650, 32, 16]} />
            <shaderMaterial
              key={time}
              side={T.BackSide}
              ref={cloud}
              uniforms={{
                t: { value: 0 },
                sky: { value: new T.Color(sky) },
                sun: { value: new T.Color(sun) },
                night: { value: time === 2 ? 0.08 : 1 },
              }}
              vertexShader="varying vec3 v;void main(){v=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}"
              fragmentShader={`varying vec3 v;uniform vec3 sky,sun;uniform float t,night;
 void main(){vec3 n=normalize(v);vec2 p=n.xz*9./max(.14,n.y+.1);p.x+=t*.05;
 float f=sin(p.x*.5+sin(p.y*.5))+.5*sin(.9*p.y+sin(p.x*.5))+.22*sin(p.x*2.+p.y);
 gl_FragColor=vec4(mix(sky,sun*night,.38*(1.-smoothstep(.0,.55,n.y))+.15*smoothstep(.6,1.6,f)*smoothstep(.08,.42,n.y)),1.);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
 }`}
            />
          </mesh>
          <Sea key={time} time={time} moving={moving} />
        </>
      )}
      {selected && (
        <mesh
          position={[
            selected.position[0],
            selected.id === "ocean" ? -1.2 : selected.position[1] + 0.15,
            selected.position[2],
          ]}
          rotation={[-Math.PI / 2, 0, 0]}
        >
          <ringGeometry args={[2.6, 2.96, 48]} />
          <meshBasicMaterial
            color="#ffad25"
            side={T.DoubleSide}
            transparent
            opacity={0.94}
          />
        </mesh>
      )}
      {heat &&
        crowd.zones.filter(({p})=>layers[p.category]).map(({ p, color }) => (
          <mesh
            key={p.id}
            renderOrder={3}
            position={[p.position[0], 0.4, p.position[2]]}
            rotation={[-Math.PI / 2, 0, 0]}
          >
            <circleGeometry args={[9, 40]} />
            <meshBasicMaterial
              color={color}
              transparent
              opacity={0.44}
              depthWrite={false}
              depthTest={false}
            />
          </mesh>
        ))}
      {people && (
        <Walkers
          count={Math.round(
            Math.min(quality ? 170 : 55, (crowd.zones[0]?.load ?? 0) * 130),
          )}
          moving={moving}
        />
      )}
    </>
  );
}
