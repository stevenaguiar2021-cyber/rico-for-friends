import { writeFileSync, mkdirSync } from 'node:fs'
import { buildShader } from './shader.mjs'
import { CHARACTERS } from './characters.mjs'

const { chromium } = await import(process.env.PLAYWRIGHT_MODULE ?? 'playwright')

const [, , which = 'all', frames = 'open', size = '1024', outDir = 'scripts/mascots-3d/out'] = process.argv
mkdirSync(outDir, { recursive: true })
const names = which === 'all' ? Object.keys(CHARACTERS) : which.split(',')

const page = (src, px) => `<html><body style="margin:0;background:transparent"><canvas id="c" width="${px}" height="${px}"></canvas><script>
const c=document.getElementById('c');const gl=c.getContext('webgl2',{premultipliedAlpha:false,preserveDrawingBuffer:true,alpha:true});
function sh(t,s){const o=gl.createShader(t);gl.shaderSource(o,s);gl.compileShader(o);if(!gl.getShaderParameter(o,gl.COMPILE_STATUS))throw new Error(gl.getShaderInfoLog(o));return o}
const pr=gl.createProgram();gl.attachShader(pr,sh(gl.VERTEX_SHADER,'#version 300 es\\nin vec2 a;void main(){gl_Position=vec4(a,0.,1.);}'));
gl.attachShader(pr,sh(gl.FRAGMENT_SHADER,${JSON.stringify(src)}));gl.linkProgram(pr);
if(!gl.getProgramParameter(pr,gl.LINK_STATUS))throw new Error(gl.getProgramInfoLog(pr));gl.useProgram(pr);
const b=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,1,-1,-1,1,1,1]),gl.STATIC_DRAW);
const loc=gl.getAttribLocation(pr,'a');gl.enableVertexAttribArray(loc);gl.vertexAttribPointer(loc,2,gl.FLOAT,false,0,0);
gl.uniform2f(gl.getUniformLocation(pr,'uRes'),${px},${px});gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT);
const tiles=8;const ts=${px}/tiles;gl.enable(gl.SCISSOR_TEST);let k=0;
function step(){if(k>=tiles*tiles){gl.finish();window.done=c.toDataURL('image/png');return;}const x=k%tiles,y=Math.floor(k/tiles);gl.scissor(x*ts,y*ts,ts,ts);gl.drawArrays(gl.TRIANGLE_STRIP,0,4);gl.finish();k++;setTimeout(step,0);}
step();
</script></body></html>`

const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH, args: ['--no-sandbox', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] })
for (const name of names) {
  for (const frame of frames.split(',')) {
    const t0 = Date.now()
    const spec = CHARACTERS[name](frame)
    const src = buildShader(spec)
    const p = await browser.newPage({ viewport: { width: +size, height: +size } })
    const errors = []
    p.on('pageerror', (e) => errors.push(e.message))
    p.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()) })
    await p.setContent(page(src, +size))
    try {
      await p.waitForFunction(() => window.done || null, null, { timeout: 900000, polling: 500 })
    } catch {
      console.log(name, frame, 'FAILED', errors.join('\n').slice(0, 2000))
      await p.close()
      continue
    }
    const url = await p.evaluate(() => window.done)
    writeFileSync(`${outDir}/${name}-${frame}.png`, Buffer.from(url.split(',')[1], 'base64'))
    console.log(name, frame, ((Date.now() - t0) / 1000).toFixed(1) + 's', errors.length ? errors.join(' ').slice(0, 400) : '')
    await p.close()
  }
}
await browser.close()
