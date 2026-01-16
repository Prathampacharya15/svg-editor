import React, { useEffect, useRef, useState } from "react";
import paper from "paper";
import { useNavigate } from "react-router-dom";

export default function PenEditor({
  width = window.innerWidth,
  height = window.innerHeight,
}) {
  const canvasRef = useRef(null);
  const fileInputRef = useRef(null);
  const navigate = useNavigate();
  const [svgLoaded, setSvgLoaded] = useState(false);

  // Keep these mutable outside render
  const stateRef = useRef({
    selectedItem: null,
    resizeHandles: [],
    bezierHandles: [],
  });

  useEffect(() => {
    paper.setup(canvasRef.current);

    let dragged = null;
    let isDraggingItem = false;
    let dragOffset = null;

    function clearHandles() {
      const { resizeHandles, bezierHandles } = stateRef.current;
      [...resizeHandles, ...bezierHandles].forEach((h) => h.remove());
      stateRef.current.resizeHandles = [];
      stateRef.current.bezierHandles = [];
    }

    function selectItem(item) {
      clearHandles();
      if (stateRef.current.selectedItem)
        stateRef.current.selectedItem.fullySelected = false;
      stateRef.current.selectedItem = item;
      item.fullySelected = true;
      createResizeHandles(item);
      createBezierHandles(item);
    }
paper.view.onMouseDown = (e) => {
  dragged =
    stateRef.current.bezierHandles.find((h) => h.contains(e.point)) ||
    stateRef.current.resizeHandles.find((h) => h.contains(e.point)) ||
    null;

  // ✅ CLICK ON EMPTY BACKGROUND → CLEAR SELECTION
  if (!dragged) {
    const hit = paper.project.hitTest(e.point, {
      fill: true,
      stroke: true,
      segments: true,
      tolerance: 5
    });

    if (!hit) {
      clearHandles();
      if (stateRef.current.selectedItem) {
        stateRef.current.selectedItem.fullySelected = false;
        stateRef.current.selectedItem = null;
      }
      return;
    }
  }

  // ✅ NORMAL ITEM DRAG
  if (!dragged && stateRef.current.selectedItem?.contains(e.point)) {
    isDraggingItem = true;
    dragOffset = e.point.subtract(stateRef.current.selectedItem.position);
  }
};

    function createResizeHandles(item) {
      const bounds = item.bounds;
      const corners = [
        bounds.topLeft,
        bounds.topRight,
        bounds.bottomLeft,
        bounds.bottomRight,
      ];

      corners.forEach((pt, i) => {
        const handle = new paper.Path.Circle({
          center: pt,
          radius: 6,
          fillColor: "red",
          strokeColor: "black",
        });

        handle.onMouseDrag = (event) => {
          resizeItem(item, i, event.point);
          updateHandles(item);
        };

        stateRef.current.resizeHandles.push(handle);
      });
    }

    function resizeItem(item, handleIndex, newPoint) {
      const bounds = item.bounds;

      const opposite = [
        bounds.bottomRight,
        bounds.bottomLeft,
        bounds.topRight,
        bounds.topLeft,
      ][handleIndex];

      const newWidth = Math.abs(newPoint.x - opposite.x);
      const newHeight = Math.abs(newPoint.y - opposite.y);

      const scaleX = newWidth / bounds.width || 1;
      const scaleY = newHeight / bounds.height || 1;

      item.scale(scaleX, scaleY, opposite);
    }

    function updateResizeHandles(item) {
      const bounds = item.bounds;
      const corners = [
        bounds.topLeft,
        bounds.topRight,
        bounds.bottomLeft,
        bounds.bottomRight,
      ];
      stateRef.current.resizeHandles.forEach((h, i) => (h.position = corners[i]));
    }

    function createBezierHandles(item) {
      const paths =
        item.className === "Path"
          ? [item]
          : item.getItems({ class: paper.Path });

      paths.forEach((path) => {
        path.segments.forEach((seg) => {
          const point = new paper.Path.Circle({
            center: seg.point,
            radius: 5,
            fillColor: "orange",
          });

          point.data = { segment: seg, type: "point" };
          stateRef.current.bezierHandles.push(point);

          if (seg.handleIn.length > 0) {
            const hIn = new paper.Path.Circle({
              center: seg.point.add(seg.handleIn),
              radius: 4,
              fillColor: "blue",
            });
            hIn.data = { segment: seg, type: "handleIn" };
            stateRef.current.bezierHandles.push(hIn);
          }

          if (seg.handleOut.length > 0) {
            const hOut = new paper.Path.Circle({
              center: seg.point.add(seg.handleOut),
              radius: 4,
              fillColor: "green",
            });
            hOut.data = { segment: seg, type: "handleOut" };
            stateRef.current.bezierHandles.push(hOut);
          }
        });
      });
    }

    function updateBezierHandles(item) {
      const paths =
        item.className === "Path"
          ? [item]
          : item.getItems({ class: paper.Path });

      let i = 0;

      paths.forEach((path) => {
        path.segments.forEach((seg) => {
          if (i < stateRef.current.bezierHandles.length) {
            stateRef.current.bezierHandles[i].position = seg.point;
            i++;

            if (seg.handleIn.length > 0 && i < stateRef.current.bezierHandles.length) {
              stateRef.current.bezierHandles[i].position = seg.point.add(seg.handleIn);
              i++;
            }

            if (seg.handleOut.length > 0 && i < stateRef.current.bezierHandles.length) {
              stateRef.current.bezierHandles[i].position = seg.point.add(seg.handleOut);
              i++;
            }
          }
        });
      });
    }

    paper.view.onMouseDown = (e) => {
      dragged =
        stateRef.current.bezierHandles.find((h) => h.contains(e.point)) ||
        stateRef.current.resizeHandles.find((h) => h.contains(e.point)) ||
        null;

      if (!dragged && stateRef.current.selectedItem && stateRef.current.selectedItem.contains(e.point)) {
        isDraggingItem = true;
        dragOffset = e.point.subtract(stateRef.current.selectedItem.position);
      }
    };

    paper.view.onMouseDrag = (e) => {
      if (!dragged && isDraggingItem && stateRef.current.selectedItem) {
        stateRef.current.selectedItem.position = e.point.subtract(dragOffset);
        updateHandles(stateRef.current.selectedItem);
        return;
      }

      if (dragged && dragged.data && dragged.data.segment) {
        const { segment, type } = dragged.data;
        if (type === "point") {
          segment.point = e.point;
        } else if (type === "handleIn") {
          segment.handleIn = e.point.subtract(segment.point);
        } else if (type === "handleOut") {
          segment.handleOut = e.point.subtract(segment.point);
        }

        updateBezierHandles(stateRef.current.selectedItem);
      }
    };

    paper.view.onMouseUp = () => {
      dragged = null;
      isDraggingItem = false;
      dragOffset = null;
    };

    function updateHandles(item) {
      updateResizeHandles(item);
      updateBezierHandles(item);
    }

    // File input handler
    const fileInput = fileInputRef.current;
    function onFileChange(e) {
      const file = e.target.files[0];
      if (!file) return;

      const reader = new FileReader();
      reader.onload = (evt) => {
        const svgString = evt.target.result;

        paper.project.clear();
        clearHandles();

        paper.project.importSVG(svgString, (svg) => {
          // scale to fit
          const scaleFactor =
            Math.min(
              paper.view.size.width / Math.max(svg.bounds.width, 1),
              paper.view.size.height / Math.max(svg.bounds.height, 1)
            ) * 0.8;

          svg.scale(scaleFactor);
          svg.position = paper.view.center;

          // remove clip masks (optional)
          svg.getItems({ clipMask: true }).forEach((item) => item.remove());

          // gather drawable items and give them names (IDs)
          let idCounter = 0;
          const drawableItems = svg.getItems({
            match: (item) =>
              item instanceof paper.Path ||
              item instanceof paper.Shape ||
              item instanceof paper.CompoundPath,
          });

          drawableItems.forEach((item) => {
            item.name = item.name || `shape_${idCounter++}`;
            item.onClick = () => selectItem(item);
          });

          setSvgLoaded(true);
        });
      };
      reader.readAsText(file);
    }

    fileInput.addEventListener("change", onFileChange);

    return () => {
      fileInput.removeEventListener("change", onFileChange);
      paper.project.clear();
      paper.view.onMouseDown = null;
      paper.view.onMouseDrag = null;
      paper.view.onMouseUp = null;
    };
  }, []);

  function exportSvgString() {
    // remove handles from view
    const { resizeHandles, bezierHandles } = stateRef.current;
    [...resizeHandles, ...bezierHandles].forEach((h) => h.remove());
    stateRef.current.resizeHandles = [];
    stateRef.current.bezierHandles = [];
    if (stateRef.current.selectedItem) stateRef.current.selectedItem.fullySelected = false;

    return paper.project.exportSVG({ asString: true });
  }

  function handleExportDownload() {
    if (!svgLoaded) {
      alert("Please load an SVG first!");
      return;
    }
    const svgString = exportSvgString();
    const blob = new Blob([svgString], { type: "image/svg+xml" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    const fileName = document.getElementById("download_name")?.value?.trim() || "edited_svg";
    a.href = url;
    a.download = fileName.endsWith(".svg") ? fileName : `${fileName}.svg`;
    a.click();
    URL.revokeObjectURL(url);
  }

  function handleAnimate() {
    if (!svgLoaded) return alert("Please upload and edit an SVG first.");
    const svgString = exportSvgString();
    localStorage.setItem("animSVG", svgString);
    // route to animate page
    window.location.href = "/animate";
  }

  return (
    <>
      <canvas
        ref={canvasRef}
        width={width}
        height={height}
        style={{
          position: "absolute",
          top: 0,
          left: 0,
          background: "#f9f9f9",
        }}
      />

      <div style={{
        position: "absolute",
        top: 20,
        left: 20,
        background: "white",
        padding: "10px 15px",
        borderRadius: 8,
        boxShadow: "0 2px 6px rgba(0,0,0,0.2)",
        display: "flex",
        flexDirection: "column",
        gap: 8,
        zIndex: 10
      }}>
        <label style={{ fontWeight: "bold" }}>Upload SVG:</label>
        <input ref={fileInputRef} id="svgUpload" type="file" accept=".svg" />
        <input type="text" id="download_name" placeholder="Enter output name" style={{ padding: 4, borderRadius: 4 }} />
        <div style={{ display: "flex", gap: 8 }}>
          <button onClick={handleExportDownload} disabled={!svgLoaded} style={{
            padding: "6px 10px",
            background: svgLoaded ? "#4CAF50" : "#aaa",
            color: "white",
            border: "none",
            borderRadius: 4,
            cursor: svgLoaded ? "pointer" : "not-allowed"
          }}>
            Export SVG
          </button>
          <button onClick={handleAnimate} disabled={!svgLoaded} style={{
            padding: "6px 10px",
            background: svgLoaded ? "#2196F3" : "#aaa",
            color: "white",
            border: "none",
            borderRadius: 4,
            cursor: svgLoaded ? "pointer" : "not-allowed"
          }}>
            Animate
          </button>
        </div>
      </div>
    </>
  );
}
