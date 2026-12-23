/*
  PINK ROOM: the logo as a solid body, drawn with plain WebGL. Used by intro.js for the flight at its end.
  assets/logo/logo3d.json holds the flat outlines in tenths of a logo pixel (made by quelle/logo3d.py in the project
  folder kuchen-3d); the sides are added here. Resolves to a draw function, or fails where there is no WebGL.
*/
window.PR_logo3d = async canvas => {
  const DEPTH = 40;               // thickness in logo pixels
  const CAMERA = 1100;            // distance of the viewer: at rest, one logo pixel is one pixel of the film
  const PIVOT = [97.5, 100];      // the flight goes through this point, the middle of the inner ring
  const REST = [-27.5, -69];      // where that point sits at rest, measured from the middle of the screen

  const gl = canvas.getContext("webgl", { antialias: true, alpha: true });
  if (!gl) throw new Error("no WebGL");
  const answer = await fetch("assets/logo/logo3d.json");
  const { points, rings, faces } = await answer.json();

  // Every corner: x, y, 0 (front) or 1 (back), normal x, normal y. The front has the normal 0, 0.
  const corners = [];
  const at = i => [points[2 * i] / 10 - PIVOT[0], points[2 * i + 1] / 10 - PIVOT[1]];
  faces.forEach(i => corners.push(...at(i), 0, 0, 0));
  let start = 0;
  rings.forEach(length => {
    for (let i = 0; i < length; i++) {
      const a = at(start + i), b = at(start + (i + 1) % length);
      const long = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
      const normal = [(a[1] - b[1]) / long, (b[0] - a[0]) / long];
      [[a, 0], [b, 0], [b, 1], [a, 0], [b, 1], [a, 1]].forEach(([p, back]) => corners.push(...p, back, ...normal));
    }
    start += length;
  });

  const shader = (kind, source) => {
    const s = gl.createShader(kind);
    gl.shaderSource(s, source);
    gl.compileShader(s);
    gl.attachShader(program, s);
  };
  const program = gl.createProgram();
  shader(gl.VERTEX_SHADER, `
    attribute vec3 place; attribute vec2 normal;
    uniform vec4 turn; uniform vec3 move; uniform vec2 view; uniform float depth;
    varying vec3 tint;
    vec3 rotate(vec3 p) {                                   // turn: sine and cosine around y, then around x
      p = vec3(p.x * turn.y + p.z * turn.x, p.y, p.z * turn.y - p.x * turn.x);
      return vec3(p.x, p.y * turn.w - p.z * turn.z, p.z * turn.w + p.y * turn.z);
    }
    void main() {
      vec3 p = rotate(vec3(place.xy, -place.z * depth)) + move;
      float far = ${CAMERA}. - p.z;                         // distance to the viewer
      gl_Position = vec4(p.x * view.x, -p.y * view.y, far * 1.0002 - 2., far);
      vec3 n = rotate(normal == vec2(0.) ? vec3(0., 0., 1.) : vec3(normal, 0.));
      float light = dot(n, normalize(vec3(-.55, -.65, .5))) * .5 + .5;    // from the upper left, like the window in the film
      vec3 side = mix(vec3(.60, .16, .38), vec3(.98, .50, .72), light);
      tint = normal == vec2(0.) ? vec3(1.) : side;
    }`);
  shader(gl.FRAGMENT_SHADER, "precision mediump float; varying vec3 tint; void main() { gl_FragColor = vec4(tint, 1.); }");
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw new Error("WebGL shader");
  gl.useProgram(program);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(corners), gl.STATIC_DRAW);
  [["place", 3, 0], ["normal", 2, 12]].forEach(([name, size, offset]) => {
    const slot = gl.getAttribLocation(program, name);
    gl.enableVertexAttribArray(slot);
    gl.vertexAttribPointer(slot, size, gl.FLOAT, false, 20, offset);
  });
  gl.enable(gl.DEPTH_TEST);
  const uniform = name => gl.getUniformLocation(program, name);
  const [turn, move, view, depth] = ["turn", "move", "view", "depth"].map(uniform);

  // near: how many times larger than at rest. yaw, pitch: rotation in radians. solid: 0 flat, 1 full thickness.
  // unit: size of one logo pixel on the screen.
  return ({ near, yaw, pitch, solid, unit }) => {
    const sharp = Math.min(devicePixelRatio, 2);
    const [w, h] = [Math.round(innerWidth * sharp), Math.round(innerHeight * sharp)];
    if (canvas.width !== w || canvas.height !== h) [canvas.width, canvas.height] = [w, h];
    gl.viewport(0, 0, w, h);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.uniform4f(turn, Math.sin(yaw), Math.cos(yaw), Math.sin(pitch), Math.cos(pitch));
    gl.uniform3f(move, REST[0] / near ** 1.4, REST[1] / near ** 1.4, CAMERA * (1 - 1 / near));   // drifts to the middle while it comes closer
    gl.uniform2f(view, 2 * CAMERA * unit / innerWidth, 2 * CAMERA * unit / innerHeight);
    gl.uniform1f(depth, DEPTH * solid);
    gl.drawArrays(gl.TRIANGLES, 0, corners.length / 5);
  };
};
