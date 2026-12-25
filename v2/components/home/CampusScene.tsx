"use client";

import { useEffect, useRef } from "react";
import { Match } from "./match";
import styles from "./campus.module.css";

const LAYER = "/assets/images/campus";
// The part of the drawing the canvas covers, in the drawing's own units (1690 x 1190, starting at -190, -170).
const LEFT = -190, TOP = 760, WIDTH = 1690, HEIGHT = 260;

/** The campus from day to night, with students playing football. Everything stops while it is off the screen. */
export default function CampusScene({ className }: { className?: string }) {
  const scene = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const box = scene.current, pitch = canvas.current, c = pitch?.getContext("2d");
    if (!box || !pitch || !c) return;
    const match = new Match();
    const still = window.matchMedia("(prefers-reduced-motion: reduce)");
    let frame = 0, last = 0, visible = false;

    const paint = () => {
      const scale = pitch.width / WIDTH;
      c.setTransform(1, 0, 0, 1, 0, 0);
      c.clearRect(0, 0, pitch.width, pitch.height);
      c.setTransform(scale, 0, 0, scale, -LEFT * scale, -TOP * scale);
      match.draw(c);
    };
    const tick = (now: number) => {
      match.step((now - last) / 1000);
      last = now;
      paint();
      frame = requestAnimationFrame(tick);
    };
    const update = () => {
      cancelAnimationFrame(frame);
      const live = visible && !still.matches;
      box.dataset.live = String(live);
      if (live) { last = performance.now(); frame = requestAnimationFrame(tick); } else paint();
    };

    const size = new ResizeObserver(() => {
      const sharp = Math.min(window.devicePixelRatio || 1, 2);
      pitch.width = Math.round(pitch.clientWidth * sharp);
      pitch.height = Math.round((pitch.width * HEIGHT) / WIDTH);
      paint();
    });
    const view = new IntersectionObserver((entries) => { visible = entries[entries.length - 1].isIntersecting; update(); });
    size.observe(pitch);
    view.observe(box);
    still.addEventListener("change", update);
    return () => { cancelAnimationFrame(frame); size.disconnect(); view.disconnect(); still.removeEventListener("change", update); };
  }, []);

  const layer = (name: string, extra = "") => <img src={`${LAYER}/${name}.svg`} alt="" loading="lazy" className={`${styles.layer} ${extra}`} />;

  return (
    <div ref={scene} role="img" aria-label="Moving drawing of the UIU campus from day to night, with students playing football" className={`${styles.scene} ${className ?? ""}`}>
      <div className={`${styles.sky} ${styles.day}`} />
      <div className={`${styles.sky} ${styles.dusk}`} />
      <div className={`${styles.sky} ${styles.night}`} />
      <div className={styles.stage}>
        <div className={styles.stars}>{layer("stars")}{layer("stars", styles.twinkle)}</div>
        <div className={`${styles.path} ${styles.sunPath}`}><span className={styles.sun} /></div>
        <div className={`${styles.path} ${styles.moonPath}`}><span className={styles.moon} /></div>
        <div className={styles.clouds}>
          {[1, 2, 3, 4].map((n) => (
            <svg key={n} viewBox="0 0 120 40" className={styles.cloud}><path d="M18 36a13 13 0 0 1 2-26 20 20 0 0 1 37-3 16 16 0 0 1 27 7 11 11 0 0 1 18 22z" fill="#fff" /></svg>
          ))}
        </div>
        {layer("day")}
        {layer("night", styles.nightCampus)}
        {layer("lights-1", styles.lightsEarly)}
        {layer("lights-2", styles.lightsLate)}
        <canvas ref={canvas} className={styles.pitch} />
      </div>
    </div>
  );
}
