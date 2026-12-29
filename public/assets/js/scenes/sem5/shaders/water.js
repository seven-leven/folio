/** One body of water: whatever is in it loses its colour to it, the further behind the cut the more. */
import { WATERLINE } from "../measures.js";
import { DEEP } from "../palette.js";

/** `cut` is how far behind the cut plane the place is, in metres. */
export const SUNK = /* glsl */ `vec3 sunk(vec3 c,vec3 at,float cut,float dark){
  float under=smoothstep(${WATERLINE.toFixed(2)},${(WATERLINE - 0.3).toFixed(2)},at.y);
  return mix(c,${DEEP}*mix(1.,.4,dark),under*(1.-exp(-max(cut,0.)/8.)));
}`;
