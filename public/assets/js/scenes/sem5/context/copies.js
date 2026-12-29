/** A skin for many copies of one thing (an InstancedMesh): each copy is sliced where it stands. */
export function forCopies(m) {
  const { onBeforeCompile, customProgramCacheKey } = m;
  m.onBeforeCompile = (shader, renderer) => {
    onBeforeCompile.call(m, shader, renderer);
    shader.vertexShader = shader.vertexShader.replace(
      "modelMatrix*vec4(position",
      "modelMatrix*instanceMatrix*vec4(position",
    );
  };
  m.customProgramCacheKey = () => `${customProgramCacheKey.call(m)}-copies`;
  return m;
}
