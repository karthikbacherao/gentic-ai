'use client';

import React from 'react';
import { Box, useMediaQuery, useTheme } from '@mui/material';
import type { HomepageV3SpacingVariant, HomepageV3Sx } from './types';

export type AuraVisualizerProps = {
  variant?: HomepageV3SpacingVariant;
  /** Normalized 0–1 envelope (e.g. from AnalyserNode). When unset, a soft demo pulse runs. */
  level?: number;
  /** Pixel size (CSS); canvas scales for devicePixelRatio */
  size?: number;
  sx?: HomepageV3Sx;
};

const VERT = `
attribute vec2 a_pos;
void main() {
  gl_Position = vec4(a_pos, 0.0, 1.0);
}
`;

const FRAG = `
precision mediump float;
uniform vec2 u_resolution;
uniform float u_time;
uniform float u_level;
uniform vec3 u_colorA;
uniform vec3 u_colorB;

void main() {
  vec2 uv = gl_FragCoord.xy / u_resolution.xy;
  vec2 p = uv - vec2(0.5, 0.5);
  p.x *= u_resolution.x / u_resolution.y;
  float d = length(p);
  float pulse = 0.55 + u_level * 0.45;
  float core = exp(-d * 9.0) * pulse;
  float halo = exp(-d * 3.2) * (0.35 + u_level * 0.35);
  float ripple = sin(d * 28.0 - u_time * 2.2) * 0.04 * (0.5 + u_level);
  vec3 col = mix(u_colorA, u_colorB, clamp(core + halo + ripple, 0.0, 1.0));
  float a = clamp(core * 0.95 + halo * 0.55, 0.0, 1.0);
  gl_FragColor = vec4(col * a, a);
}
`;

function tripletFromCssColor(input: string, fallback: readonly [number, number, number]) {
  const hex = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(input);
  if (hex) {
    return [parseInt(hex[1], 16) / 255, parseInt(hex[2], 16) / 255, parseInt(hex[3], 16) / 255] as const;
  }
  const rgb = /^rgba?\(\s*([\d.]+)\s*,\s*([\d.]+)\s*,\s*([\d.]+)/i.exec(input);
  if (rgb) {
    return [+rgb[1] / 255, +rgb[2] / 255, +rgb[3] / 255] as const;
  }
  return fallback;
}

function createProgram(gl: WebGLRenderingContext) {
  const compile = (type: number, src: string) => {
    const sh = gl.createShader(type)!;
    gl.shaderSource(sh, src);
    gl.compileShader(sh);
    if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) {
      gl.deleteShader(sh);
      return null;
    }
    return sh;
  };
  const vs = compile(gl.VERTEX_SHADER, VERT);
  const fs = compile(gl.FRAGMENT_SHADER, FRAG);
  if (!vs || !fs) return null;
  const prog = gl.createProgram()!;
  gl.attachShader(prog, vs);
  gl.attachShader(prog, fs);
  gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
    gl.deleteProgram(prog);
    return null;
  }
  return prog;
}

export default function AuraVisualizer({
  variant: _variant = 'standard',
  level,
  size = 280,
  sx,
}: AuraVisualizerProps) {
  const theme = useTheme();
  const reduceMotion = useMediaQuery('(prefers-reduced-motion: reduce)');
  const canvasRef = React.useRef<HTMLCanvasElement | null>(null);
  const levelRef = React.useRef(level);
  const sizeRef = React.useRef(size);
  const demoPhase = React.useRef(0);

  levelRef.current = level;
  sizeRef.current = size;

  const colorA = React.useMemo(
    () => tripletFromCssColor(theme.palette.primary.main, [0.15, 0.45, 1.0]),
    [theme.palette.primary.main],
  );

  const colorB = React.useMemo(
    () => tripletFromCssColor(theme.palette.secondary.main, [0.85, 0.35, 1.0]),
    [theme.palette.secondary.main],
  );

  React.useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const gl = canvas.getContext('webgl', { alpha: true, premultipliedAlpha: true });
    if (!gl) return;
    const program = createProgram(gl);
    if (!program) return;

    const buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1]), gl.STATIC_DRAW);

    const aPos = gl.getAttribLocation(program, 'a_pos');
    gl.useProgram(program);
    gl.enableVertexAttribArray(aPos);
    gl.vertexAttribPointer(aPos, 2, gl.FLOAT, false, 0, 0);

    gl.enable(gl.BLEND);
    gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = sizeRef.current;
      const h = sizeRef.current;
      canvas.width = w * dpr;
      canvas.height = h * dpr;
      canvas.style.width = `${w}px`;
      canvas.style.height = `${h}px`;
      gl.viewport(0, 0, canvas.width, canvas.height);
    };
    resize();
    window.addEventListener('resize', resize);

    const uRes = gl.getUniformLocation(program, 'u_resolution');
    const uTime = gl.getUniformLocation(program, 'u_time');
    const uLevel = gl.getUniformLocation(program, 'u_level');
    const uA = gl.getUniformLocation(program, 'u_colorA');
    const uB = gl.getUniformLocation(program, 'u_colorB');

    let start: number | null = null;
    let raf = 0;

    const frame = (now: number) => {
      if (start === null) start = now;
      const t = (now - start) / 1000;
      const ext = levelRef.current;
      let effective: number;
      if (ext === undefined) {
        if (!reduceMotion) demoPhase.current += 0.022;
        effective = 0.42 + Math.sin(demoPhase.current) * 0.22;
      } else {
        effective = Math.min(1, Math.max(0, ext));
      }
      gl.uniform2f(uRes, canvas.width, canvas.height);
      gl.uniform1f(uTime, t);
      gl.uniform1f(uLevel, effective);
      gl.uniform3f(uA, colorA[0], colorA[1], colorA[2]);
      gl.uniform3f(uB, colorB[0], colorB[1], colorB[2]);
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.drawArrays(gl.TRIANGLES, 0, 6);
      raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);

    return () => {
      window.removeEventListener('resize', resize);
      cancelAnimationFrame(raf);
      gl.deleteProgram(program);
    };
  }, [colorA, colorB, reduceMotion, size]); // size: re-init canvas when layout changes

  return (
    <Box
      sx={[
        {
          position: 'relative',
          width: size,
          height: size,
          mx: 'auto',
        },
        ...(Array.isArray(sx) ? sx : sx ? [sx] : []),
      ]}
    >
      <canvas ref={canvasRef} aria-hidden style={{ display: 'block', borderRadius: '50%' }} />
    </Box>
  );
}
