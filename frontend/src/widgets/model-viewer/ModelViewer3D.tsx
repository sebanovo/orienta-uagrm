import { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { GLTFLoader, type GLTF } from "three/examples/jsm/loaders/GLTFLoader.js";
import {
  Expand,
  LoaderCircle,
  Maximize2,
  RotateCcw,
  RotateCw,
  TriangleAlert,
} from "lucide-react";

import { Button } from "@/shared/ui/Button";

export function ModelViewer3D({ url }: { url: string }) {
  const containerRef = useRef<HTMLDivElement>(null);
  const sceneHostRef = useRef<HTMLDivElement>(null);
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
  const controlsRef = useRef<OrbitControls | null>(null);
  const resetRef = useRef<() => void>(() => undefined);

  const [loading, setLoading] = useState(true);
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [autoRotate, setAutoRotate] = useState(true);

  useEffect(() => {
    const host = sceneHostRef.current;
    if (!host) {
      return;
    }

    let disposed = false;
    const scene = new THREE.Scene();
    scene.background = new THREE.Color("#eef2ff");
    scene.fog = new THREE.Fog("#eef2ff", 40, 140);

    const camera = new THREE.PerspectiveCamera(42, 1, 0.1, 500);
    camera.position.set(16, 12, 18);
    cameraRef.current = camera;

    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.05;
    host.appendChild(renderer.domElement);
    renderer.domElement.style.width = "100%";
    renderer.domElement.style.height = "100%";
    renderer.domElement.style.display = "block";

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.06;
    controls.autoRotate = true;
    controls.autoRotateSpeed = 1.1;
    controls.maxPolarAngle = Math.PI / 2.05;
    controls.minDistance = 5;
    controls.maxDistance = 80;
    controls.target.set(0, 2, 0);
    controlsRef.current = controls;

    scene.add(new THREE.HemisphereLight(0xffffff, 0x94a3b8, 1.7));
    const ambient = new THREE.AmbientLight(0xffffff, 0.5);
    scene.add(ambient);

    const sun = new THREE.DirectionalLight(0xffffff, 2.1);
    sun.position.set(18, 28, 14);
    sun.castShadow = true;
    sun.shadow.mapSize.set(2048, 2048);
    sun.shadow.camera.near = 1;
    sun.shadow.camera.far = 100;
    sun.shadow.camera.left = -35;
    sun.shadow.camera.right = 35;
    sun.shadow.camera.top = 35;
    sun.shadow.camera.bottom = -35;
    scene.add(sun);

    const fill = new THREE.DirectionalLight(0xbfdbfe, 0.5);
    fill.position.set(-20, 10, -15);
    scene.add(fill);

    const grid = new THREE.GridHelper(120, 60, 0xcbd5e1, 0xe2e8f0);
    grid.position.y = -0.01;
    scene.add(grid);

    let frame = 0;
    const clock = new THREE.Clock();

    const resize = () => {
      const width = host.clientWidth || 1;
      const height = host.clientHeight || 1;
      renderer.setSize(width, height, false);
      camera.aspect = width / height;
      camera.updateProjectionMatrix();
    };
    resize();
    const observer = new ResizeObserver(resize);
    observer.observe(host);

    const animate = () => {
      frame = requestAnimationFrame(animate);
      const delta = clock.getDelta();
      controls.update(delta);
      renderer.render(scene, camera);
    };
    animate();

    const loader = new GLTFLoader();
    loader.load(
      url,
      (gltf: GLTF) => {
        if (disposed) {
          return;
        }
        const model = gltf.scene;
        model.traverse((child) => {
          if (child instanceof THREE.Mesh) {
            child.castShadow = true;
            child.receiveShadow = true;
          }
        });

        const box = new THREE.Box3().setFromObject(model);
        const size = box.getSize(new THREE.Vector3());
        const center = box.getCenter(new THREE.Vector3());
        const maxSize = Math.max(size.x, size.y, size.z) || 1;
        const scale = 16 / maxSize;
        model.scale.setScalar(scale);
        box.setFromObject(model);
        box.getCenter(center);
        model.position.sub(center.multiplyScalar(scale));
        model.position.y += (size.y * scale) / 2;
        scene.add(model);

        const radius = Math.max(size.x, size.z) * scale;
        const distance = Math.max(radius * 1.25, 10);
        const resetCamera = () => {
          camera.position.set(distance * 0.7, distance * 0.5, distance * 0.85);
          controls.target.set(0, (size.y * scale) / 2, 0);
          controls.update();
        };
        resetRef.current = resetCamera;
        resetCamera();
        setLoading(false);
      },
      (event) => {
        if (event.total) {
          setProgress(Math.min(99, Math.round((event.loaded / event.total) * 100)));
        }
      },
      () => {
        if (!disposed) {
          setLoading(false);
          setError("No se pudo cargar el modelo 3D del edificio.");
        }
      },
    );

    return () => {
      disposed = true;
      cancelAnimationFrame(frame);
      observer.disconnect();
      controls.dispose();
      scene.traverse((object) => {
        if (object instanceof THREE.Mesh) {
          object.geometry?.dispose();
          const materials = Array.isArray(object.material)
            ? object.material
            : [object.material];
          materials.forEach((material) => {
            if (material instanceof THREE.MeshStandardMaterial) {
              material.map?.dispose();
              material.normalMap?.dispose();
              material.roughnessMap?.dispose();
            }
            material.dispose();
          });
        }
      });
      renderer.dispose();
      renderer.domElement.remove();
    };
  }, [url]);

  useEffect(() => {
    if (controlsRef.current) {
      controlsRef.current.autoRotate = autoRotate;
    }
  }, [autoRotate]);

  const toggleFullscreen = () => {
    const node = containerRef.current;
    if (!node) {
      return;
    }
    if (document.fullscreenElement) {
      void document.exitFullscreen();
    } else {
      void node.requestFullscreen();
    }
  };

  return (
    <div
      ref={containerRef}
      className="relative h-full min-h-[420px] w-full overflow-hidden rounded-3xl bg-[#eef2ff]"
    >
      <div ref={sceneHostRef} className="absolute inset-0" />

      <div className="pointer-events-none absolute inset-x-0 top-0 flex items-start justify-between gap-2 p-4">
        <div className="pointer-events-auto flex flex-wrap gap-2">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-slate-950/55 px-3 py-1.5 text-[10px] font-semibold text-white backdrop-blur">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
            Modelo 3D · Edificio FUP
          </span>
          <span className="rounded-full bg-white/85 px-3 py-1.5 text-[10px] font-semibold text-slate-600 backdrop-blur">
            GLB · WGS84
          </span>
        </div>
        <div className="pointer-events-auto flex gap-2">
          <button
            type="button"
            onClick={() => resetRef.current()}
            className="grid h-9 w-9 place-items-center rounded-xl bg-white/90 text-slate-600 shadow-sm backdrop-blur hover:text-blue-700"
            title="Reiniciar vista"
            aria-label="Reiniciar vista"
          >
            <RotateCcw className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => setAutoRotate((value) => !value)}
            className="grid h-9 w-9 place-items-center rounded-xl bg-white/90 text-slate-600 shadow-sm backdrop-blur hover:text-blue-700"
            title={autoRotate ? "Detener rotación" : "Auto-rotar"}
            aria-label={autoRotate ? "Detener rotación" : "Auto-rotar"}
          >
            {autoRotate ? (
              <RotateCw className="h-4 w-4 animate-spin [animation-duration:4s]" />
            ) : (
              <RotateCcw className="h-4 w-4" />
            )}
          </button>
          <button
            type="button"
            onClick={toggleFullscreen}
            className="grid h-9 w-9 place-items-center rounded-xl bg-white/90 text-slate-600 shadow-sm backdrop-blur hover:text-blue-700"
            title="Pantalla completa"
            aria-label="Pantalla completa"
          >
            <Maximize2 className="h-4 w-4" />
          </button>
        </div>
      </div>

      {loading ? (
        <div className="absolute inset-0 grid place-items-center bg-[#eef2ff]/80 backdrop-blur-sm">
          <div className="w-56 text-center">
            <LoaderCircle className="mx-auto h-8 w-8 animate-spin text-blue-700" />
            <p className="mt-3 text-xs font-semibold text-slate-600">
              Cargando modelo 3D… {progress ? `${progress}%` : ""}
            </p>
            <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-slate-200">
              <div
                className="h-full rounded-full bg-blue-700 transition-all"
                style={{ width: `${progress || 8}%` }}
              />
            </div>
          </div>
        </div>
      ) : null}

      {error ? (
        <div className="absolute inset-0 grid place-items-center bg-white/85 p-6 text-center backdrop-blur">
          <div className="max-w-sm">
            <TriangleAlert className="mx-auto h-9 w-9 text-amber-500" />
            <p className="mt-3 text-sm font-semibold text-slate-800">{error}</p>
            <p className="mt-1 text-xs text-slate-500">
              Verifica que el archivo GLB esté disponible en{" "}
              <code className="break-all">{url}</code>.
            </p>
          </div>
        </div>
      ) : null}

      <div className="pointer-events-none absolute inset-x-0 bottom-0 flex items-center justify-between gap-2 p-4">
        <span className="pointer-events-auto rounded-full bg-white/80 px-3 py-1.5 text-[10px] font-medium text-slate-500 backdrop-blur">
          Arrastra para rotar · Rueda para zoom
        </span>
        <span className="pointer-events-auto flex items-center gap-1.5 rounded-full bg-white/80 px-3 py-1.5 text-[10px] font-medium text-slate-500 backdrop-blur">
          <Expand className="h-3 w-3" />
          4K
        </span>
      </div>
    </div>
  );
}

export function ModelViewerFallback({ onRetry }: { onRetry: () => void }) {
  return (
    <div className="grid h-full min-h-[320px] place-items-center rounded-3xl border border-dashed border-slate-200 bg-white p-8 text-center">
      <div>
        <TriangleAlert className="mx-auto h-8 w-8 text-slate-400" />
        <p className="mt-3 text-sm text-slate-500">Modelo no disponible.</p>
        <Button className="mt-4" variant="secondary" onClick={onRetry}>
          Reintentar
        </Button>
      </div>
    </div>
  );
}
