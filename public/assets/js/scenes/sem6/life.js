/** What lives in it: neighbours on the walkway and in the street. */
import { crowd, locals, walkway } from "./life/people.js";
import { walk as follow } from "./views/walk.js";

/** Everyone on the walk, in the street, and the one who is followed */
export function people({ head, way, scene }) {
  const corridor = walkway(way),
    folk = crowd(corridor),
    climber = follow(corridor),
    town = locals(head);
  scene.add(town.mesh, folk.mesh, climber.group);
  return { folk, climber, town };
}
