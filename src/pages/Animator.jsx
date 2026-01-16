// import React, { useEffect, useRef, useState } from "react";
// import * as THREE from "three";
// import gsap from "gsap";

// export default function Animator() {
//   const mountRef = useRef(null);
//   const rendererRef = useRef(null);
//   const sceneRef = useRef(null);
//   const cameraRef = useRef(null);
//   const meshRef = useRef(null);
//   const materialRef = useRef(null);
//   const textureCanvasRef = useRef(null);
//   const [ready, setReady] = useState(false);

//   useEffect(() => {
//     const svgString = localStorage.getItem("animSVG");
//     if (!svgString) {
//       alert("No SVG in localStorage. Go to editor first.");
//       return;
//     }

//     // Create canvas to draw SVG
//     const off = document.createElement("canvas");
//     const size = 1024; // power-of-two texture
//     off.width = size;
//     off.height = size;
//     const ctx = off.getContext("2d");
//     ctx.clearRect(0, 0, size, size);

//     // Prepare image from SVG string
//     const img = new Image();
//     img.onload = () => {
//       // Fit svg into canvas while preserving aspect
//       const aspect = img.width / img.height || 1;
//       let drawW = size, drawH = size;
//       if (aspect > 1) {
//         drawW = size; drawH = Math.round(size / aspect);
//       } else {
//         drawH = size; drawW = Math.round(size * aspect);
//       }
//       const dx = Math.round((size - drawW) / 2);
//       const dy = Math.round((size - drawH) / 2);

//       // optional fill background
//       ctx.clearRect(0, 0, size, size);
//       ctx.fillStyle = "transparent";
//       ctx.fillRect(0,0,size,size);

//       ctx.drawImage(img, dx, dy, drawW, drawH);

//       textureCanvasRef.current = off;
//       setReady(true);
//     };

//     // ensure proper encoding; also avoid CORS issues by embedding
//     const svg64 = btoa(unescape(encodeURIComponent(svgString)));
//     img.src = `data:image/svg+xml;base64,${svg64}`;
//   }, []);

//   useEffect(() => {
//     if (!ready || !textureCanvasRef.current) return;

//     const mount = mountRef.current;
//     const width = window.innerWidth;
//     const height = window.innerHeight;

//     // THREE setup
//     const scene = new THREE.Scene();
//     sceneRef.current = scene;

//     const camera = new THREE.PerspectiveCamera(45, width / height, 0.1, 100);
//     camera.position.set(0, 0, 2);
//     cameraRef.current = camera;

//     const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
//     renderer.setSize(width, height);
//     renderer.setPixelRatio(window.devicePixelRatio || 1);
//     renderer.localClippingEnabled = true;
//     rendererRef.current = renderer;

//     mount.appendChild(renderer.domElement);

//     // Create texture and mesh
//     const texture = new THREE.CanvasTexture(textureCanvasRef.current);
//     texture.minFilter = THREE.LinearFilter;
//     texture.generateMipmaps = false;

//     const mat = new THREE.MeshBasicMaterial({ map: texture, transparent: true });
//     materialRef.current = mat;

//     const plane = new THREE.PlaneGeometry(1.6, 1.6);
//     const mesh = new THREE.Mesh(plane, mat);
//     meshRef.current = mesh;
//     scene.add(mesh);

//     // Add light (not necessary for MeshBasicMaterial, but for future)
//     const clock = new THREE.Clock();

//     // Animation loop
//     const animate = () => {
//       requestAnimationFrame(animate);
//       // update texture if canvas changed
//       if (texture) texture.needsUpdate = true;
//       renderer.render(scene, camera);
//     };
//     animate();

//     // Handle resize
//     const onResize = () => {
//       const w = window.innerWidth;
//       const h = window.innerHeight;
//       renderer.setSize(w, h);
//       camera.aspect = w / h;
//       camera.updateProjectionMatrix();
//     };
//     window.addEventListener("resize", onResize);

//     // Clean up on unmount
//     return () => {
//       window.removeEventListener("resize", onResize);
//       mount.removeChild(renderer.domElement);
//       renderer.dispose();
//     };
//   }, [ready]);

//   // === Animation controls (use refs so functions can access current objects) ===
//   const fadeOut = () => {
//     const mat = materialRef.current;
//     if (!mat) return;
//     gsap.to(mat, { duration: 5, opacity: 0, ease: "power2.out" });
//   };

//   const scaleUp = () => {
//     const mesh = meshRef.current;
//     if (!mesh) return;
//     gsap.to(mesh.scale, { duration: 5, x: 1.5, y: 1.5, ease: "power2.out" });
//   };

//   const strokeReveal = () => {
//     // We'll simulate a left→right wipe using a clipping plane moving across the plane
//     const renderer = rendererRef.current;
//     const mat = materialRef.current;
//     const mesh = meshRef.current;
//     if (!renderer || !mat || !mesh) return;

//     // Clipping plane: normal faces +X (so it will clip from left to right by moving plane constant)
//     const plane = new THREE.Plane(new THREE.Vector3(-1, 0, 0), -1.0); // start fully clipped
//     mat.clippingPlanes = [plane];
//     renderer.localClippingEnabled = true;

//     // animate constant from -1 (fully clipped) to 1 (fully visible)
//     gsap.fromTo(
//       plane,
//       { constant: -1 },
//       {
//         duration: 5,
//         constant: 1,
//         ease: "linear",
//         onUpdate: () => {
//           // nothing else needed, GPU will apply clipping plane
//         },
//       }
//     );
//   };

//   const reset = () => {
//     // reset material and mesh transforms
//     const mat = materialRef.current;
//     const mesh = meshRef.current;
//     if (mat) {
//       mat.opacity = 1;
//       mat.clippingPlanes = [];
//     }
//     if (mesh) {
//       mesh.scale.set(1,1,1);
//     }
//   };

//   const backToEditor = () => {
//     window.location.href = "/";
//   };

//   return (
//     <div>
//       <div ref={mountRef} style={{ width: "100vw", height: "100vh", overflow: "hidden" }} />

//       <div style={{
//         position: "absolute",
//         top: 20,
//         left: 20,
//         background: "white",
//         padding: 12,
//         borderRadius: 8,
//         boxShadow: "0 2px 8px rgba(0,0,0,0.15)",
//         display: "flex",
//         flexDirection: "column",
//         gap: 8,
//         zIndex: 20
//       }}>
//         <button onClick={fadeOut} style={{ padding: "8px 12px" }}>Fade Out (5s)</button>
//         <button onClick={scaleUp} style={{ padding: "8px 12px" }}>Scale Up (5s)</button>
//         <button onClick={strokeReveal} style={{ padding: "8px 12px" }}>Stroke Reveal (5s)</button>
//         <button onClick={reset} style={{ padding: "8px 12px" }}>Reset</button>
//         <button onClick={backToEditor} style={{ padding: "8px 12px" }}>Back to Editor</button>
//         <label ></label>
//         <input type="slider" />
//       </div>
//     </div>
//   );
// }


import React, { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import gsap from "gsap";
// If your bundler complains, try without ".js"
import { SVGLoader } from "three/examples/jsm/loaders/SVGLoader.js";

export default function Animator() {
  const mountRef = useRef(null);

  const rendererRef = useRef(null);
  const sceneRef = useRef(null);
  const cameraRef = useRef(null);
  const svgGroupRef = useRef(null);

  const timelineRef = useRef(null);

  const [parts, setParts] = useState([]);          // SVG parts (path ids / names)
  const [selectedPart, setSelectedPart] = useState("");
  const [timelineProgress, setTimelineProgress] = useState(0);
  const [timelineDuration, setTimelineDuration] = useState(0);

  // ---------- INIT THREE + SVG LOAD ----------
  useEffect(() => {
    const svgString = localStorage.getItem("animSVG");
    if (!svgString) {
      alert("No SVG in localStorage. Go to editor first.");
      return;
    }

    const mount = mountRef.current;
    const width = window.innerWidth;
    const height = window.innerHeight;

    // Scene
    const scene = new THREE.Scene();
    sceneRef.current = scene;

    // 2D Ortho camera
    const camera = new THREE.OrthographicCamera(
      width / -2,
      width / 2,
      height / 2,
      height / -2,
      -1000,
      1000
    );
    camera.position.set(0, 0, 10);
    camera.lookAt(0, 0, 0);
    cameraRef.current = camera;

    // Renderer
    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setSize(width, height);
    renderer.setPixelRatio(window.devicePixelRatio || 1);
    mount.appendChild(renderer.domElement);
    rendererRef.current = renderer;

    // Load SVG (from string) with SVGLoader.parse
    const loader = new SVGLoader();
    const data = loader.parse(svgString);

    const group = new THREE.Group();
    const meshes = [];

    data.paths.forEach((path) => {
      const material = new THREE.MeshBasicMaterial({
        color: path.color ? new THREE.Color(path.color) : new THREE.Color("#000000"),
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 1,
        depthWrite: false,
      });

      const shapes = path.toShapes(true);
      shapes.forEach((shape) => {
        const geometry = new THREE.ShapeGeometry(shape);
        const mesh = new THREE.Mesh(geometry, material.clone());

        // name from original SVG <path id="...">
        const node = path.userData?.node;
        const id =
          (node && (node.id || node.getAttribute?.("id"))) || `Path_${meshes.length}`;
        mesh.name = id;

        // store initial transform for reset
        mesh.userData.initial = {
          position: mesh.position.clone(),
          scale: mesh.scale.clone(),
          rotation: mesh.rotation.clone(),
          opacity: mesh.material.opacity,
        };

        group.add(mesh);
        meshes.push(mesh);
      });
    });

    // SVG y-axis is down; flip Y for Three.js
    group.scale.y *= -1;

    // Center group in view
    const box = new THREE.Box3().setFromObject(group);
    const center = box.getCenter(new THREE.Vector3());
    group.position.x = -center.x;
    group.position.y = -center.y;

    scene.add(group);
    svgGroupRef.current = group;

    // Populate dropdown with part names
    const partNames = meshes.map((m) => m.name);
    setParts(partNames);
    if (partNames.length > 0) setSelectedPart(partNames[0]);

    // Animation loop
    const animate = () => {
      requestAnimationFrame(animate);
      renderer.render(scene, camera);
    };
    animate();

    // Resize handler
    const onResize = () => {
      const w = window.innerWidth;
      const h = window.innerHeight;

      renderer.setSize(w, h);

      camera.left = w / -2;
      camera.right = w / 2;
      camera.top = h / 2;
      camera.bottom = h / -2;
      camera.updateProjectionMatrix();
    };

    window.addEventListener("resize", onResize);

    // Cleanup
    return () => {
      window.removeEventListener("resize", onResize);
      if (mount && renderer.domElement.parentNode === mount) {
        mount.removeChild(renderer.domElement);
      }
      renderer.dispose();
    };
  }, []);

  // ---------- INIT GSAP TIMELINE ----------
  useEffect(() => {
    const tl = gsap.timeline({
      paused: true,
      onUpdate: () => {
        setTimelineProgress(tl.progress());
        setTimelineDuration(tl.duration());
      },
    });
    timelineRef.current = tl;
  }, []);

  // ---------- HELPERS ----------
  const getSelectedMesh = () => {
    const group = svgGroupRef.current;
    if (!group || !selectedPart) return null;
    return group.children.find((c) => c.name === selectedPart) || null;
  };

  const backToEditor = () => {
    window.location.href = "/";
  };

  // ---------- ANIMATION BUILDERS (ADD TO TIMELINE) ----------

  // Enlarge selected part for 5s (like making pen cap bigger)
 const addScaleUp5s = () => {
  const mesh = getSelectedMesh();
  const tl = timelineRef.current;
  if (!mesh || !tl) return;

  // ✅ 1. Compute mesh local center
  const box = new THREE.Box3().setFromObject(mesh);
  const center = box.getCenter(new THREE.Vector3());

  // ✅ 2. Move geometry so pivot becomes its own center
  mesh.geometry.translate(-center.x, -center.y, -center.z);

  // ✅ 3. Move mesh to keep it visually in same place
  mesh.position.add(center);

  // ✅ 4. Animate scale safely
  tl.to(
    mesh.scale,
    {
      x: mesh.scale.x * 1.8,
      y: mesh.scale.y * 1.8,
      duration: 5,
      ease: "power2.out",
    },
    ">"
  );
};


  // Fade out selected part over 5s
  const addFadeOut5s = () => {
    const mesh = getSelectedMesh();
    const tl = timelineRef.current;
    if (!mesh || !tl) return;

    tl.to(
      mesh.material,
      {
        opacity: 0,
        duration: 5,
        ease: "power2.out",
      },
      ">"
    );
  };

  // Move selected part slightly up over 5s
  const addMoveUp5s = () => {
    const mesh = getSelectedMesh();
    const tl = timelineRef.current;
    if (!mesh || !tl) return;

    tl.to(
      mesh.position,
      {
        y: mesh.position.y + 50, // 50 screen units upward
        duration: 5,
        ease: "power2.inOut",
      },
      ">"
    );
  };

  // Slight rotation of selected part
  const addRotate5s = () => {
    const mesh = getSelectedMesh();
    const tl = timelineRef.current;
    if (!mesh || !tl) return;

    tl.to(
      mesh.rotation,
      {
        z: mesh.rotation.z + Math.PI / 4, // rotate 45°
        duration: 5,
        ease: "power2.inOut",
      },
      ">"
    );
  };

  // ---------- TIMELINE CONTROLS ----------
  const playTimeline = () => {
    const tl = timelineRef.current;
    if (!tl || tl.duration() === 0) return;
    tl.play();
  };

  const pauseTimeline = () => {
    const tl = timelineRef.current;
    if (!tl) return;
    tl.pause();
  };

  const resetTimelineAndScene = () => {
    const tl = timelineRef.current;
    const group = svgGroupRef.current;

    if (tl) {
      tl.pause(0);
      tl.clear();
      setTimelineProgress(0);
      setTimelineDuration(0);
    }

    if (group) {
      group.children.forEach((mesh) => {
        const init = mesh.userData.initial;
        if (init) {
          mesh.position.copy(init.position);
          mesh.scale.copy(init.scale);
          mesh.rotation.copy(init.rotation);
          mesh.material.opacity = init.opacity;
        }
      });
    }
  };

  const handleSliderChange = (e) => {
    const val = parseFloat(e.target.value);
    setTimelineProgress(val);

    const tl = timelineRef.current;
    if (tl && tl.duration() > 0) {
      tl.progress(val).pause(); // scrub timeline
    }
  };

  return (
    <div>
      <div
        ref={mountRef}
        style={{ width: "100vw", height: "100vh", overflow: "hidden" }}
      />

      {/* Control Panel */}
      <div
        style={{
          position: "absolute",
          top: 20,
          left: 20,
          background: "white",
          padding: 12,
          borderRadius: 8,
          boxShadow: "0 2px 8px rgba(0,0,0,0.15)",
          display: "flex",
          flexDirection: "column",
          gap: 10,
          zIndex: 20,
          minWidth: 260,
        }}
      >
        <h3 style={{ margin: 0 }}>SVG Animator</h3>

        {/* Part Selector */}
        <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
          <label style={{ fontSize: 14, fontWeight: 600 }}>Select Part:</label>
          <select
            value={selectedPart}
            onChange={(e) => setSelectedPart(e.target.value)}
            style={{ padding: 6, borderRadius: 4 }}
          >
            {parts.map((p) => (
              <option key={p} value={p}>
                {p}
              </option>
            ))}
          </select>
        </div>

        {/* Animation Builder */}
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            gap: 6,
            marginTop: 8,
          }}
        >
          <span style={{ fontSize: 13, fontWeight: 600 }}>
            Add to Timeline (in order):
          </span>
          <button onClick={addScaleUp5s} style={{ padding: "6px 10px" }}>
            + Scale Up (5s)
          </button>
          <button onClick={addFadeOut5s} style={{ padding: "6px 10px" }}>
            + Fade Out (5s)
          </button>
          <button onClick={addMoveUp5s} style={{ padding: "6px 10px" }}>
            + Move Up (5s)
          </button>
          <button onClick={addRotate5s} style={{ padding: "6px 10px" }}>
            + Rotate (5s)
          </button>
        </div>

        {/* Timeline Controls */}
        <div
          style={{
            marginTop: 10,
            display: "flex",
            flexDirection: "column",
            gap: 6,
          }}
        >
          <span style={{ fontSize: 13, fontWeight: 600 }}>Timeline:</span>
          <div style={{ display: "flex", gap: 6 }}>
            <button onClick={playTimeline} style={{ padding: "6px 10px" }}>
              Play
            </button>
            <button onClick={pauseTimeline} style={{ padding: "6px 10px" }}>
              Pause
            </button>
            <button
              onClick={resetTimelineAndScene}
              style={{ padding: "6px 10px" }}
            >
              Reset
            </button>
          </div>

          <div>
            <input
              type="range"
              min="0"
              max="1"
              step="0.001"
              value={timelineProgress}
              onChange={handleSliderChange}
              disabled={timelineDuration === 0}
              style={{ width: "100%" }}
            />
            <div style={{ fontSize: 12, marginTop: 2 }}>
              Duration: {timelineDuration.toFixed(2)}s &nbsp;|&nbsp; Progress:{" "}
              {(timelineProgress * 100).toFixed(1)}%
            </div>
          </div>
        </div>

        <button onClick={backToEditor} style={{ marginTop: 8, padding: "6px 10px" }}>
          Back to Editor
        </button>
      </div>
    </div>
  );
}
