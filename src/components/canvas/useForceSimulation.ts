"use client";

import { useCallback, useEffect, useRef } from "react";
import {
  forceSimulation,
  forceManyBody,
  forceLink,
  forceCollide,
  forceX,
  forceY,
  type Simulation,
} from "d3-force";
import type { Connection, Orb, SimNode } from "@/lib/types";
import { similarityBetween } from "@/lib/utils";

type Maybe<T> = T | null;

interface Options {
  /** Ref to the current connection list (read each tick — no restart needed). */
  connectionsRef: React.MutableRefObject<Connection[]>;
  /** Called when the sim settles so positions can be persisted (debounced). */
  onSettle?: (positions: { id: string; x: number; y: number }[]) => void;
}

/**
 * Drives a d3-force simulation and writes orb positions directly to the DOM
 * (and connection lines to SVG) each tick — never through React state, which
 * would be far too slow for the breathing, drifting canvas. New orbs get
 * reheated so they drift in from the edge.
 */
export function useForceSimulation({ connectionsRef, onSettle }: Options) {
  const simRef = useRef<Maybe<Simulation<SimNode, undefined>>>(null);
  const nodesRef = useRef<Map<string, SimNode>>(new Map());
  const orbEls = useRef<Map<string, HTMLElement>>(new Map());
  const lineEls = useRef<Map<string, SVGLineElement>>(new Map());
  const settleTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const writeFrame = useCallback(() => {
    const nodes = Array.from(nodesRef.current.values());
    for (const n of nodes) {
      const el = orbEls.current.get(n.id);
      if (el) {
        el.style.transform = `translate3d(${n.x}px, ${n.y}px, 0) translate(-50%, -50%)`;
      }
    }
    // Update connection line endpoints from node positions.
    const conns = connectionsRef.current;
    for (const c of conns) {
      const line = lineEls.current.get(c.id);
      if (!line) continue;
      const a = nodesRef.current.get(c.source);
      const b = nodesRef.current.get(c.target);
      if (!a || !b) continue;
      line.setAttribute("x1", String(a.x));
      line.setAttribute("y1", String(a.y));
      line.setAttribute("x2", String(b.x));
      line.setAttribute("y2", String(b.y));
    }
  }, [connectionsRef]);

  const schedulePersist = useCallback(() => {
    if (!onSettle) return;
    if (settleTimer.current) clearTimeout(settleTimer.current);
    settleTimer.current = setTimeout(() => {
      const positions = Array.from(nodesRef.current.values()).map((n) => ({
        id: n.id,
        x: n.x,
        y: n.y,
      }));
      onSettle(positions);
    }, 600);
  }, [onSettle]);

  // Build the simulation once.
  useEffect(() => {
    const sim = forceSimulation<SimNode>()
      // Repulsion spreads orbs; pattern orbs push harder (they're bigger).
      .force("charge", forceManyBody<SimNode>().strength((n) => (n.orb.type === "pattern" ? -340 : -200)))
      .force(
        "link",
        forceLink<SimNode, { source: string; target: string }>([])
          .id((d) => d.id)
          .distance(135)
          .strength(0.3),
      )
      // Collide radius matches the orbs' real visual size so they don't stack.
      .force("collide", forceCollide<SimNode>().radius((n) => radiusFor(n.orb)).iterations(2))
      // Gentle constant-magnitude attraction between genuinely similar orbs.
      .force("cluster", clusterForce(0.03, 0.45))
      // Very gentle gravity keeps the constellation roughly centered without collapse.
      .force("x", forceX<SimNode>(0).strength(0.006))
      .force("y", forceY<SimNode>(0).strength(0.008))
      .alphaDecay(0.02)
      .velocityDecay(0.35)
      .on("tick", () => {
        writeFrame();
      })
      .on("end", schedulePersist);

    simRef.current = sim;
    sim.alpha(0.9).restart();
    return () => {
      sim.stop();
      simRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  /** Sync the node set when orbs change — preserving existing positions. */
  const syncOrbs = useCallback((orbs: Orb[]) => {
    const next = new Map<string, SimNode>();
    let addedAny = false;
    for (const orb of orbs) {
      const existing = nodesRef.current.get(orb._id);
      if (existing) {
        existing.orb = orb; // keep latest data, keep physics state
        next.set(orb._id, existing);
      } else {
        next.set(orb._id, {
          id: orb._id,
          x: orb.x,
          y: orb.y,
          vx: orb.vx,
          vy: orb.vy,
          orb,
        });
        addedAny = true;
      }
    }
    nodesRef.current = next;

    const sim = simRef.current;
    if (!sim) return;

    const nodes = Array.from(next.values());
    sim.nodes(nodes);
    // Refresh links from explicit connections + pattern orb links.
    const linkData: { source: string; target: string }[] = [];
    for (const c of connectionsRef.current) {
      linkData.push({ source: c.source, target: c.target });
    }
    (sim.force("link") as unknown as { links: (l: unknown[]) => void }).links(linkData);
    if (addedAny) sim.alpha(Math.max(sim.alpha(), 0.6)).restart();
    else sim.alpha(0.3).restart();
    writeFrame();
  }, [connectionsRef, writeFrame]);

  /** Reheat when connections change (new pattern lines should draw in). */
  const syncConnections = useCallback(() => {
    const sim = simRef.current;
    if (!sim) return;
    const linkData = connectionsRef.current.map((c) => ({
      source: c.source,
      target: c.target,
    }));
    (sim.force("link") as unknown as { links: (l: unknown[]) => void }).links(linkData);
    sim.alpha(0.5).restart();
    writeFrame();
  }, [connectionsRef, writeFrame]);

  const reheat = useCallback((alpha = 0.7) => {
    simRef.current?.alpha(alpha).restart();
  }, []);

  /** Register a DOM node for an orb id (callback ref). */
  const registerOrb = useCallback((id: string) => (el: HTMLElement | null) => {
    if (el) orbEls.current.set(id, el);
    else orbEls.current.delete(id);
  }, []);

  /** Register an SVG line for a connection id (callback ref). */
  const registerLine = useCallback((id: string) => (el: SVGLineElement | null) => {
    if (el) lineEls.current.set(id, el);
    else lineEls.current.delete(id);
  }, []);

  /** Current bounding box of all orb nodes in world coords (for auto-fit). */
  const getBounds = useCallback(() => {
    const nodes = Array.from(nodesRef.current.values());
    if (nodes.length === 0) return null;
    let minX = Infinity,
      minY = Infinity,
      maxX = -Infinity,
      maxY = -Infinity;
    for (const n of nodes) {
      const r = radiusFor(n.orb);
      if (n.x - r < minX) minX = n.x - r;
      if (n.y - r < minY) minY = n.y - r;
      if (n.x + r > maxX) maxX = n.x + r;
      if (n.y + r > maxY) maxY = n.y + r;
    }
    return { minX, minY, maxX, maxY };
  }, []);

  return { syncOrbs, syncConnections, reheat, registerOrb, registerLine, getBounds };
}

function radiusFor(orb: Orb): number {
  // Match the orbs' actual rendered size (116px → r58, pattern 132 → r66),
  // plus a little padding so faces never overlap.
  if (orb.type === "pattern") return 70;
  return 60 + Math.min(10, orb.content.length / 14);
}

/**
 * Custom attractive force between semantically similar orbs. Uses a CONSTANT
 * magnitude per tick (not proportional to distance) so charge repulsion can
 * balance it at a comfortable equilibrium — a distance-proportional spring
 * would overwhelm repulsion and collapse everything into a clump.
 */
function clusterForce(strength = 0.03, threshold = 0.45) {
  let nodes: SimNode[] = [];
  function force(alpha: number) {
    for (let i = 0; i < nodes.length; i++) {
      const a = nodes[i];
      for (let j = i + 1; j < nodes.length; j++) {
        const b = nodes[j];
        const sim = similarityBetween(a.orb, b.orb);
        if (sim <= threshold) continue;
        let dx = b.x - a.x;
        let dy = b.y - a.y;
        let d = Math.hypot(dx, dy);
        if (d < 0.01) {
          d = 0.01;
          dx = (Math.random() - 0.5) * 0.5;
          dy = (Math.random() - 0.5) * 0.5;
        }
        const f = sim * strength * alpha;
        const ux = dx / d;
        const uy = dy / d;
        a.vx += ux * f;
        a.vy += uy * f;
        b.vx -= ux * f;
        b.vy -= uy * f;
      }
    }
  }
  (force as any).initialize = (n: SimNode[]) => {
    nodes = n;
  };
  return force as any;
}
