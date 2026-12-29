// Written by `node scripts/portal-shader.mjs` from ../portal-shade.ts: change that one.
export const PORTAL_SHADE = `float noise(float x, float y) {
float ix = floor(x), iy = floor(y), fx = x - ix, fy = y - iy;
float sx = fx * fx * (3.0 - 2.0 * fx), sy = fy * fy * (3.0 - 2.0 * fy);
return mix(mix(cell(ix, iy), cell(ix + 1.0, iy), sx), mix(cell(ix, iy + 1.0), cell(ix + 1.0, iy + 1.0), sx), sy);
}
float around(float u, float v, float n) {
float w = u - floor(u / n) * n, ix = floor(w), iy = floor(v), fx = w - ix, fy = v - iy, jx = ix + 1.0 >= n ? 0.0 : ix + 1.0;
float sx = fx * fx * (3.0 - 2.0 * fx), sy = fy * fy * (3.0 - 2.0 * fy);
return mix(mix(cell(ix, iy), cell(jx, iy), sx), mix(cell(ix, iy + 1.0), cell(jx, iy + 1.0), sx), sy);
}
float clouds(float x, float y) {
return noise(x, y) * 0.54 + noise(x * 2.1 + 7.3, y * 2.1 - 3.1) * 0.3 + noise(x * 4.3 - 1.7, y * 4.3 + 9.2) * 0.16;
}
float thread(float n, float thin) {
return pow(max(0.0, 1.0 - abs(2.0 * n - 1.0)), thin);
}
float star(float x, float y, float t, float few) {
float ix = floor(x), iy = floor(y), h = cell(ix, iy);
if (h < few) { return 0.0; }
float dx = x - ix - 0.25 - 0.5 * cell(ix + 37.0, iy), dy = y - iy - 0.25 - 0.5 * cell(ix, iy + 59.0);
return exp(-(dx * dx + dy * dy) * 70.0) * (0.65 + 0.35 * sin(t * (1.0 + 3.0 * h) + h * 60.0)) * (0.4 + 0.6 * (h - few) / (1.0 - few));
}
float spot(float x, float y, float size) {
return exp(-(x * x + y * y) / (size * size));
}
void light(float r, float g, float b, float k) {
R += r * k;
G += g * k;
B += b * k;
}
float rim(float e, float off, float wide) {
return exp(-abs(e - off) / wide);
}
void glass(float r, float g, float b, float x, float y, float e, float inside, float k) {
light(r, g, b, inside * (0.75 * exp(e * 9.0) + 0.2 * exp(e * 3.0)));
light(r, g, b, (1.0 - inside) * 0.75 * exp(-max(0.0, e) * 13.0));
float sx = x + 0.42, sy = y + 0.55 * k, turn = sx * 0.5 + sy * 0.12;
light(1.0, 1.0, 1.0, inside * 0.55 * exp(-(turn * turn * 90.0 + sy * sy * 9.0)));
}
float web(float x, float y, float w, float turn, float size, float thin) {
float c = cos(turn), s = sin(turn);
return thread(noise((x * c - y * s) * size + w + turn * 7.0, (x * s + y * c) * size - w), thin);
}
void crystal(float x, float y, float e, float inside, float k, float t) {
float wx = clouds(x * 1.1 + 4.0, y * 1.1 + t * 0.07) - 0.5, wy = clouds(x * 1.1 - t * 0.06, y * 1.1 + 11.0) - 0.5;
float u = 0.62 + y * 0.22 + x * 0.2 + wx * 1.1, d = 6.2832;
float r = 0.5 + 0.5 * cos(d * (u - 1.0)), g = 0.5 + 0.5 * cos(d * (u - 0.42)), b = 0.5 + 0.5 * cos(d * (u - 0.66)), low = spot(x * 0.7, y - 0.75, 0.6);
light(r * 0.62 + 0.12 + low * 0.7, g * 0.44 + 0.06 + low * 0.22, b * 0.6 + 0.3 - low * 0.2, inside * (0.3 + 0.55 * clouds(x * 2.0 + wy * 2.0, y * 2.0 - t * 0.1)));
float px = x + wy * 1.5, py = y + wx * 1.5;
float net = web(px, py, t * 0.05, 0.5, 1.5, 26.0) + web(px, py, t * 0.06 + 3.0, 1.7, 1.9, 24.0) + web(py, px, 9.0 - t * 0.05, 2.6, 2.3, 22.0) + 0.7 * web(px + wx, py, t * 0.08 + 14.0, 0.9, 3.1, 18.0);
light(r * 0.35 + 0.65, g * 0.35 + 0.65, b * 0.25 + 0.75, inside * net * 0.75);
light(1.0, 0.82, 0.8, inside * (1.1 * spot(x, y - 0.58, 0.26) + 0.35 * spot(x, y - 0.52, 0.6)));
light(1.0, 1.0, 1.0, inside * star(x * 6.0 + 3.0, y * 6.0, t, 0.72));
glass(r * 0.5 + 0.45, g * 0.4 + 0.45, b * 0.4 + 0.6, x, y, e, inside, k);
A = inside * 0.86;
}
void galaxy(float x, float y, float e, float inside, float k, float t) {
float wx = clouds(x * 1.5 + t * 0.05, y * 1.5 + 3.0) - 0.5, wy = clouds(x * 1.5 + 8.0, y * 1.5 - t * 0.06) - 0.5;
float low = smoothstep(-0.35, 0.95, y + wx * 0.7), high = smoothstep(0.1, 1.5, -y + wy * 0.6);
light(mix(mix(0.42, 1.0, low), 0.4, high), mix(mix(0.12, 0.42, low), 0.42, high), mix(mix(0.72, 0.16, low), 0.95, high), inside * 0.62);
float c = clouds(x * 2.3 + wx * 2.6 + 2.0, y * 2.3 + wy * 2.6 + t * 0.05), lit = smoothstep(0.5, 0.85, c);
light(1.0, 0.55, 0.95, inside * lit * 1.1 * (0.35 + spot(x - 0.12, y + 0.35, 0.75)));
light(0.95, 0.85, 1.0, inside * spot(x - 0.12 + wx * 0.7, y + 0.35 + wy * 0.7, 0.3) * 0.9);
light(1.0, 0.62, 0.25, inside * spot(x * 0.6, y - 0.95, 0.42) * 0.8);
light(-0.35, -0.3, -0.3, inside * (1.0 - smoothstep(0.2, 0.46, c)) * 0.8);
light(1.0, 0.95, 1.0, inside * (1.3 * star(x * 5.0 + 1.0, y * 5.0, t, 0.72) + 0.9 * star(x * 10.0, y * 10.0 + 7.0, t, 0.8)));
glass(0.85, 0.6, 1.0, x, y, e, inside, k);
A = inside * 0.9;
}
void starry(float x, float y, float e, float inside, float k, float t) {
float wx = clouds(x * 1.4 + t * 0.06, y * 1.4) - 0.5, up = clamp(0.5 - y * 0.42, 0.0, 1.0);
light(mix(0.02, 0.2, up), mix(0.34, 0.62, up), mix(0.62, 0.86, up), inside * (0.6 + 0.5 * wx));
light(0.35, 0.95, 1.0, inside * 0.8 * (spot(x + 0.3 + 0.06 * sin(t * 0.5), y + 0.72, 0.17) + spot(x - 0.32, y + 0.2 + 0.07 * sin(t * 0.4 + 2.0), 0.2) + spot(x + 0.42, y - 0.1 + 0.05 * sin(t * 0.6 + 4.0), 0.15) + spot(x - 0.1 + 0.06 * sin(t * 0.45 + 1.0), y - 0.56, 0.21) + spot(x + 0.02, y + 0.98, 0.12)));
light(0.4, 0.85, 1.0, inside * smoothstep(0.52, 0.8, clouds(x * 2.0 + wx * 2.0, y * 2.0 - t * 0.05)) * 0.6);
light(0.9, 1.0, 1.0, inside * (1.4 * star(x * 5.5, y * 5.5 + t * 0.05, t, 0.66) + star(x * 10.0 + 5.0, y * 10.0 + t * 0.08, t, 0.7) + 0.7 * star(x * 17.0, y * 17.0 + 9.0, t, 0.72)));
glass(0.45, 0.92, 1.0, x, y, e, inside, k);
A = inside * 0.88;
}
void vortex(float x, float y, float rho, float e, float inside, float t) {
float mx = x + 0.1, my = y + 0.12, d = sqrt(mx * mx + my * my) + 0.02;
float turn = 1.5 / (d + 0.35) + t * 0.55, c = cos(turn), s = sin(turn);
float px = (mx * c - my * s) * 1.1, py = (mx * s + my * c) * 1.1;
float far = 1.0 - smoothstep(0.02, 0.4, e);
float w = clouds(px * 2.0 + 5.0, py * 2.0) - 0.5;
float web = thread(noise(px * 1.7 + w * 1.6, py * 1.7 + 3.0), 9.0) + thread(noise(px * 2.6 + w * 2.0 + 17.0, py * 2.6), 11.0) + 0.7 * thread(noise(px * 4.0 + w * 2.0, py * 4.0 + 31.0), 9.0);
light(0.42, 0.05, 0.7, far * (0.42 + 0.5 * (w + 0.5)) * mix(0.55, 1.0, inside));
light(0.86, 0.45, 1.0, far * web * mix(0.4, 0.95, inside));
float mouth = 0.36 + 0.05 * sin(atan2(my, mx) * 2.0 + t * 0.7);
light(1.0, 0.72, 1.0, exp(-abs(d - mouth) * 15.0) * (0.75 + 0.45 * sin(atan2(my, mx) + 2.4 + t * 0.4)));
light(-0.3, -0.12, -0.35, spot(mx, my, 0.3));
light(0.95, 0.6, 1.0, rim(e, 0.0, 0.045) * (0.45 + 0.75 * noise(px * 3.0, py * 3.0)));
A = inside * 0.88;
}
void sparks(float a, float e, float inside, float t) {
float away = max(0.0, e), turn = (a + away * 1.5 - t * 0.35) / 6.2832;
float s1 = pow(around(turn * 90.0, away * 4.0 - t * 2.2, 90.0), 5.0), s2 = pow(around(turn * 170.0 + 0.5, away * 7.0 - t * 3.4, 170.0), 6.0);
light(1.0, 0.62, 0.14, (1.0 - inside) * (s1 * 3.0 + s2 * 3.4) * exp(-away * 7.5));
light(1.0, 0.86, 0.5, (1.0 - inside) * s1 * s2 * 9.0 * exp(-away * 4.0));
float beat = 0.8 + 0.35 * around(turn * 9.0, t * 0.8, 9.0);
light(1.0, 0.6, 0.08, beat * 1.15 * rim(e, 0.0, 0.075));
light(1.0, 0.88, 0.45, beat * 1.5 * exp(-e * e * 700.0));
light(1.0, 0.55, 0.1, inside * 0.35 * exp(e * 7.0));
A = inside * 0.55;
}
void fire(float x, float y, float a, float e, float inside, float t) {
float away = max(0.0, e), lean = (a + away * 2.4 - t * 0.45) / 6.2832;
float where = around(lean * 5.0 + 0.5, t * 0.35, 5.0), big = smoothstep(0.2, 0.7, where), sway = (around(lean * 7.0, t * 0.5 + 9.0, 7.0) - 0.5) * 0.07;
float n = around(lean * 22.0, away * 5.0 - t * 1.6, 22.0) * 0.6 + around(lean * 46.0, away * 9.0 - t * 2.6, 46.0) * 0.4;
float d = e - sway, reach = 0.04 + 0.09 * n + 0.62 * big * n * n, lick = d > 0.0 ? exp(-pow(d / reach, 1.35)) : exp(d * 16.0);
light(1.0, 0.2, 0.01, lick * (0.55 + 1.1 * n));
light(1.0, 0.52, 0.05, (d > 0.0 ? exp(-pow(d / reach * 1.7, 1.5)) : exp(d * 26.0)) * (0.5 + 1.5 * big + 0.5 * n));
light(1.0, 0.88, 0.5, exp(-d * d * mix(2200.0, 260.0, big * n)) * (0.85 + 0.9 * big));
light(1.0, 0.3, 0.02, exp(-abs(d) * 9.0) * 0.3);
light(1.0, 0.6, 0.2, (1.0 - inside) * 1.6 * star(x * 6.0, y * 6.0 + t * 1.3, t, 0.84) * exp(-away * 3.0));
light(0.6, 0.12, 0.0, inside * 0.3 * clouds(x * 2.0, y * 2.0 + t * 0.9) * exp(e * 2.0));
A = inside * 0.6;
}
void hole(float x, float y, float rho, float a, float e, float inside, float t) {
float turn = (a - e * 1.5 + t * 0.5) / 6.2832;
float n1 = around(turn * 5.0, e * 5.0 + t * 0.25, 5.0), n2 = around(turn * 9.0 + 0.4, e * 11.0 + t * 0.35, 9.0), n3 = around(turn * 14.0, e * 20.0 - t * 0.2, 14.0);
float band = e > 0.0 ? exp(-e * 7.5) : exp(e * 15.0), web = thread(n1, 5.0) * 0.8 + thread(n2, 5.0) * 0.8 + thread(n3, 4.0) * 0.55;
light(0.2, 0.42, 0.85, band * (0.28 + 0.6 * n1));
light(0.55, 0.78, 1.0, band * web * 0.95);
float side = 0.65 + 0.45 * sin(a - t * 0.35);
light(0.75, 0.9, 1.0, exp(-abs(e + 0.01) * 42.0) * side * 1.1);
light(0.4, 0.62, 1.0, inside * thread(around(turn * 6.0, rho * 3.0 + t * 0.7, 6.0), 10.0) * 0.35 * smoothstep(0.35, 1.0, rho));
light(0.85, 0.93, 1.0, (1.0 - inside) * star(x * 8.0, y * 8.0, t, 0.86) * 0.9 + inside * star(x * 9.0 + 2.0, y * 9.0, t, 0.9) * 0.3 * rho);
A = inside * 0.97;
}
void twin(float x, float y, float a, float e, float inside, float t) {
float k = smoothstep(-0.55, 0.55, x + 0.35 * sin(t * 0.4) + y * 0.15);
float r = mix(0.38, 1.0, k), g = mix(0.34, 0.5, k), b = mix(1.0, 0.08, k), turn = a / 6.2832;
float o1 = 0.05 * sin(a * 2.0 + t * 0.9), o2 = 0.075 * sin(a * 3.0 - t * 0.7 + 1.0), o3 = 0.1 * sin(a + t * 0.5 + 3.0) + 0.02, o4 = 0.06 * sin(a * 4.0 + t * 1.1 + 5.0) - 0.03;
float flow = 0.45 + 0.9 * around(turn * 6.0 - t * 0.5, 2.0, 6.0), back = 0.45 + 0.9 * around(turn * 8.0 + t * 0.6, 8.0, 8.0);
light(r, g, b, rim(e, o1, 0.028) * flow + rim(e, o2, 0.024) * back + 0.8 * rim(e, o3, 0.02) * flow + 0.7 * rim(e, o4, 0.02) * back);
light(1.0, 0.92, 0.95, 0.8 * (exp(-pow(abs(e - o1) * 65.0, 2.0)) * flow + exp(-pow(abs(e - o2) * 75.0, 2.0)) * back));
light(r, g, b, 0.55 * exp(-abs(e) * 8.0));
light(r, g, b, inside * 0.14 * clouds(x * 2.4 + t * 0.2, y * 2.4));
A = inside * 0.62;
}
void beams(float x, float y, float e, float inside, float k, float t) {
float gy = (y - 0.86) * 3.6, gx = x * 1.04, d = sqrt(gx * gx + gy * gy), g = atan2(gy, gx);
float up = clamp((0.95 - y) / (0.95 + k), 0.0, 1.0), wide = 0.86 + 0.16 * up;
float across = x / wide, b1 = pow(noise(across * 5.0 + 40.0 + t * 0.12, t * 0.22), 3.0), b2 = pow(noise(across * 11.0 + 9.0 - t * 0.2, t * 0.35 + 5.0), 3.0);
float column = (1.0 - smoothstep(0.72, 1.0, abs(across))) * smoothstep(-0.02, 0.09, up) * pow(1.0 - up, 1.15);
light(1.0, 0.68, 0.08, column * (b1 * 2.3 + b2 * 1.5 + 0.12));
light(1.0, 0.92, 0.6, column * (b1 * b1 * 2.6 + b2 * b2 * 1.6));
light(1.0, 0.78, 0.2, exp(-abs(d - 0.92) * 13.0) * 0.9 + exp(-abs(d - 0.8 - 0.05 * sin(g * 2.0 + t)) * 22.0) * 0.6);
light(1.0, 0.96, 0.75, exp(-pow(abs(d - 0.92 - 0.03 * sin(g + t * 1.3)) * 22.0, 2.0)) * (0.6 + 0.8 * noise(cos(g - t) * 1.5 + 5.0, sin(g - t) * 1.5 + 5.0)));
light(1.0, 0.85, 0.4, (1.0 - smoothstep(0.75, 1.05, abs(x))) * (star(x * 6.0, y * 6.0 + t * 0.9, t, 0.76) * 1.3 + star(x * 11.0 + 3.0, y * 11.0 + t * 1.5, t, 0.8)));
light(1.0, 0.75, 0.25, 0.3 * rim(e, 0.0, 0.03) * (0.4 + 0.6 * up) + 0.1 * inside * exp(e * 5.0));
A = inside * 0.14;
}
void shade(float style, float x, float y, float k, float t, float turn, float glow) {
R = 0.0;
G = 0.0;
B = 0.0;
A = 0.0;
float ky = y < 0.0 ? k : 1.0, qy = y / ky, rho = sqrt(x * x + qy * qy) + 0.0001;
float e = (rho - 1.0) * rho / sqrt(x * x + qy * qy / (ky * ky) + 0.00000001), a = atan2(qy, x), inside = 1.0 - smoothstep(-0.02, 0.01, e);
if (style == 1.0) { crystal(x, y, e, inside, k, t); }
if (style == 2.0) { galaxy(x, y, e, inside, k, t); }
if (style == 3.0) { starry(x, y, e, inside, k, t); }
if (style == 4.0) { vortex(x, y, rho, e, inside, t); }
if (style == 5.0) { sparks(a, e, inside, t); }
if (style == 6.0) { fire(x, y, a, e, inside, t); }
if (style == 7.0) { hole(x, y, rho, a, e, inside, t); }
if (style == 8.0) { twin(x, y, a, e, inside, t); }
if (style == 9.0) { beams(x, y, e, inside, k, t); }
float c = cos(turn), s = -sin(turn), l = 0.299 * R + 0.587 * G + 0.114 * B, i = 0.596 * R - 0.274 * G - 0.322 * B, q = 0.211 * R - 0.523 * G + 0.312 * B;
float i2 = i * c - q * s, q2 = i * s + q * c, fade = 1.0 - smoothstep(0.27, 0.42, e), lit = 1.5 * glow;
R = (1.0 - exp(-max(0.0, l + 0.956 * i2 + 0.621 * q2) * lit)) * fade;
G = (1.0 - exp(-max(0.0, l - 0.272 * i2 - 0.647 * q2) * lit)) * fade;
B = (1.0 - exp(-max(0.0, l - 1.106 * i2 + 1.703 * q2) * lit)) * fade;
A = max(A, max(R, max(G, B)));
}`
