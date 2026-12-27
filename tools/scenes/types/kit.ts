/**
 * Types for the 3D scenes, checked with `npm run types`. The site runs the plain JavaScript; nothing here reaches it.
 *
 * Each semester's types.ts lists what its parts make. A part that asks for something nobody makes, or uses it wrongly,
 * is an error in the editor and in the check. See "Types" in tools/scenes/README.md.
 */
import type { BufferGeometry, Mesh } from "three";

export type Point = [x: number, y: number, z: number];

/** What traverse() meets: ask isMesh first */
export type AnyMesh = Mesh<BufferGeometry, any>;

/** What is found in the figure is whatever the page's template put there */
export interface Figure extends HTMLElement {
  querySelector(selectors: string): any;
  querySelectorAll(selectors: string): NodeListOf<any>;
}

/** Its value reads as text and can be set to a number, as the browser allows */
export type Slider = Omit<HTMLInputElement, "value"> & { value: any };

/** What scene.js hands to a scene: the page's own pieces round it */
export interface Page {
  fig: Figure;
  stage: HTMLElement;
  slider: Slider;
  /** Shows the visitor a line of text while loading */
  say: (text: string) => void;
  /** The picture in words, for screen readers */
  label: string;
  note: HTMLElement;
  buttons: HTMLElement;
  playButton: HTMLButtonElement;
  wholeButton: HTMLButtonElement;
  nightButton: HTMLButtonElement;
  tiltButton: HTMLButtonElement;
}

/** The thing called Name that a part returns */
export type From<Part extends (...made: any) => any, Name extends keyof Awaited<ReturnType<Part>>> = Awaited<
  ReturnType<Part>
>[Name];

export type Layer = "look" | "design" | "context" | "background" | "life" | "finish" | "night" | "views" | "frame";

/** A line of an index.js */
export type Part = [layer: Layer, part: (made: any) => unknown];
