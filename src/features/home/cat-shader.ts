export const VERTEX = `attribute vec2 p; void main(){ gl_Position = vec4(p, 0., 1.); }`;

/**
 * Relights a photograph. `box` is where the picture sits on the canvas, `light` follows the pointer.
 * Normals come from the brightness of the fur; the irises slide under the eyelids, which close by
 * borrowing the fur just above them.
 */
export const FRAGMENT = `precision highp float;
uniform sampler2D tex; uniform vec2 res, light, gaze, px; uniform vec4 box; uniform float dawn, lid, wake, time;
const vec2 EYE = vec2(.5, .487); const vec2 GAP = vec2(.0905, 0.); const vec2 HALF = vec2(.0345, .0475);
float lum(vec3 c){ return dot(c, vec3(.3, .59, .11)); }
float eye(vec2 uv, vec2 c, float grow){ vec2 d = (uv - c) / (HALF * grow); return 1. - smoothstep(.82, 1.02, length(d)); }
float hash(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
void main(){
  vec2 frag = vec2(gl_FragCoord.x, res.y - gl_FragCoord.y);
  vec2 uv = (frag - box.xy) / box.zw;
  if (uv.x < 0. || uv.x > 1. || uv.y < 0. || uv.y > 1.) { gl_FragColor = vec4(0.); return; }
  float side = uv.x < .5 ? -1. : 1.;
  vec2 c = EYE + GAP * side;
  float open = eye(uv, c, 1.);
  vec4 t = texture2D(tex, uv);
  // The iris moves less near the rim, so the eyelids stay still
  vec4 it = texture2D(tex, uv - gaze * open * (1. - .55 * length((uv - c) / HALF)));
  vec3 col = mix(t.rgb, it.rgb, open);
  vec2 e = (uv - c) / HALF;
  float edge = -1.15 + 2.3 * lid + .28 * e.x * e.x * (1. - lid);
  float shut = eye(uv, c, 1.16) * smoothstep(-.1, .06, edge - e.y);
  vec2 up = vec2(uv.x, c.y - HALF.y * (1.35 + .55 * (edge - e.y)));
  vec3 fur = texture2D(tex, up).rgb * (.72 + .28 * smoothstep(0., .5, edge - e.y));
  col = mix(col, fur, shut);
  float look = open * (1. - shut);

  float s = 1.6;
  float h0 = lum(texture2D(tex, uv).rgb);
  vec2 g = vec2(lum(texture2D(tex, uv + vec2(px.x * s, 0.)).rgb) - lum(texture2D(tex, uv - vec2(px.x * s, 0.)).rgb),
                lum(texture2D(tex, uv + vec2(0., px.y * s)).rgb) - lum(texture2D(tex, uv - vec2(0., px.y * s)).rgb));
  // The head itself is roughly a ball
  vec2 ball = (uv - vec2(.5, .52)) * vec2(2.3, 1.55);
  vec3 n = normalize(vec3(ball * .8 - g * 2.4, 1.));
  float aspect = box.z / box.w;
  vec3 l = vec3((light - uv) * vec2(aspect, 1.), .34);
  float d2 = dot(l, l); l = normalize(l);
  float fall = 1. / (1. + d2 * 5.);
  float diff = max(dot(n, l), 0.);
  float spec = pow(max(dot(n, normalize(l + vec3(0., 0., 1.))), 0.), 22.);

  vec3 cold = vec3(.80, .91, 1.18);
  vec3 night = col * (.20 + .12 * wake) * cold + col * diff * fall * 4.6 * vec3(1.04, 1.02, 1.) + spec * fall * h0 * .85 * cold;
  night *= wake;
  night = mix(night, col * (1.02 + .75 * fall) * vec3(.92, 1.03, 1.14), look * .92);
  vec3 day = pow(col, vec3(.90)) * (.95 + diff * fall * 1.5) + vec3(1., .78, .66) * spec * fall * .30 + vec3(.035, .02, .05);
  day = mix(day, col * (1.12 + .3 * fall), look);
  vec3 outc = mix(night, day, dawn);
  outc += (hash(frag + time) - .5) * .022;
  float a = t.a * smoothstep(1., .80, uv.y);
  a *= mix(1., max(wake, look), 1. - dawn);
  gl_FragColor = vec4(clamp(outc, 0., 1.) * a, a);
}`;
