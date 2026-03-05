let scene, camera, renderer, particles, stars, nebula;
let planetGroup;
let uniforms, starUniforms;

let targetScale = 1.0;
let targetRotX = 0.4;
let currentScale = 1.0;
let currentRotX = 0.4;

let isHandDetected = false;
let autoIdleTime = 0;

let rotationX = 0.3;
let rotationY = 0;
let targetRotationX = 0.3;
let targetRotationY = 0;

let isMouseDown = false;
let lastMouseX = 0;
let lastMouseY = 0;

let lastHandX = null;
let lastHandY = null;
let mouseInteraction = false;
let mouseInteractionTimeout = null;

let settings = {
    scaleSensitivity: 1.0,
    rotateSensitivity: 1.0,
    mouseSensitivity: 1.0,
    wheelSensitivity: 1.0
};

const videoElement = document.getElementsByClassName('input_video')[0];
const statusElement = document.getElementById('status-indicator');
const loadingElement = document.getElementById('loading');

/**
 * 初始化Three.js场景
 */
function initThree() {
    const container = document.getElementById('canvas-container');

    scene = new THREE.Scene();
    scene.fog = new THREE.FogExp2(0x020202, 0.00015);

    camera = new THREE.PerspectiveCamera(60, window.innerWidth / window.innerHeight, 1, 10000);
    camera.position.z = 100;
    camera.lookAt(0, 0, 0);

    initSaturn();
    initStarfield();
    initPlanets();

    renderer = new THREE.WebGLRenderer({ 
        antialias: true, 
        alpha: true,
        powerPreference: "high-performance"
    });
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setClearColor(0x000000, 0); 
    container.appendChild(renderer.domElement);

    setupEventListeners();
    setupSettingsListeners();
    animate();
}

/**
 * 初始化土星粒子系统（120万粒子）
 */
function initSaturn() {
    const particleCount = 1200000;
    const geometry = new THREE.BufferGeometry();
    
    const positions = new Float32Array(particleCount * 3);
    const colors = new Float32Array(particleCount * 3);
    const sizes = new Float32Array(particleCount);
    const opacities = new Float32Array(particleCount);
    const orbitSpeeds = new Float32Array(particleCount);
    const isRings = new Float32Array(particleCount);
    const randomIds = new Float32Array(particleCount);

    const bodyColors = [
        new THREE.Color('#E3DAC5'), 
        new THREE.Color('#C9A070'), 
        new THREE.Color('#E3DAC5'), 
        new THREE.Color('#B08D55')  
    ];
    
    const colorRingC = new THREE.Color('#2A2520'); 
    const colorRingB_Inner = new THREE.Color('#CDBFA0'); 
    const colorRingB_Outer = new THREE.Color('#DCCBBA'); 
    const colorCassini = new THREE.Color('#050505');
    const colorRingA = new THREE.Color('#989085'); 
    const colorRingF = new THREE.Color('#AFAFA0'); 

    const R_PLANET = 18;

    for(let i = 0; i < particleCount; i++) {
        let x, y, z, r, g, b, size, opacity, speed, isRingVal;
        randomIds[i] = Math.random();

        if (i < particleCount * 0.25) {
            isRingVal = 0.0;
            speed = 0.0;
            const u = Math.random();
            const v = Math.random();
            const theta = 2 * Math.PI * u;
            const phi = Math.acos(2 * v - 1);
            const rad = R_PLANET;
            
            x = rad * Math.sin(phi) * Math.cos(theta);
            let rawY = rad * Math.cos(phi);
            z = rad * Math.sin(phi) * Math.sin(theta);
            
            y = rawY * 0.9;
            
            let lat = (rawY / rad + 1.0) * 0.5; 
            let bandNoise = Math.cos(lat * 40.0) * 0.8 + Math.cos(lat * 15.0) * 0.4;
            let colIndex = Math.floor(lat * 4 + bandNoise) % 4;
            if (colIndex < 0) colIndex = 0;
            let baseCol = bodyColors[colIndex];
            
            r = baseCol.r; g = baseCol.g; b = baseCol.b;
            size = 1.0 + Math.random() * 0.8; 
            opacity = 0.8; 
        } else {
            isRingVal = 1.0;
            let zoneRand = Math.random();
            let ringRadius;
            let ringCol;
            
            if (zoneRand < 0.15) { 
                ringRadius = R_PLANET * (1.235 + Math.random() * (1.525 - 1.235));
                ringCol = colorRingC;
                size = 0.5; opacity = 0.3; 
            } else if (zoneRand < 0.65) { 
                let t = Math.random();
                ringRadius = R_PLANET * (1.525 + t * (1.95 - 1.525));
                ringCol = colorRingB_Inner.clone().lerp(colorRingB_Outer, t);
                size = 0.8 + Math.random() * 0.6; opacity = 0.85; 
                if (Math.sin(ringRadius * 2.0) > 0.8) opacity *= 1.2;
            } else if (zoneRand < 0.69) { 
                ringRadius = R_PLANET * (1.95 + Math.random() * (2.025 - 1.95));
                ringCol = colorCassini;
                size = 0.3; opacity = 0.1; 
            } else if (zoneRand < 0.99) { 
                ringRadius = R_PLANET * (2.025 + Math.random() * (2.27 - 2.025));
                ringCol = colorRingA;
                size = 0.7; opacity = 0.6;
                if (ringRadius > R_PLANET * 2.2 && ringRadius < R_PLANET * 2.21) opacity = 0.1;
            } else { 
                ringRadius = R_PLANET * (2.32 + Math.random() * 0.02);
                ringCol = colorRingF;
                size = 1.0; opacity = 0.7;
            }
            
            const theta = Math.random() * Math.PI * 2;
            x = ringRadius * Math.cos(theta);
            z = ringRadius * Math.sin(theta);
            
            let thickness = 0.15;
            if (ringRadius > R_PLANET * 2.3) thickness = 0.4; 
            y = (Math.random() - 0.5) * thickness;
            
            r = ringCol.r; g = ringCol.g; b = ringCol.b;
            
            speed = 8.0 / Math.sqrt(ringRadius);
        }
        
        positions[i*3] = x; positions[i*3+1] = y; positions[i*3+2] = z;
        colors[i*3] = r; colors[i*3+1] = g; colors[i*3+2] = b;
        sizes[i] = size; opacities[i] = opacity;
        orbitSpeeds[i] = speed; isRings[i] = isRingVal;
    }

    geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geometry.setAttribute('customColor', new THREE.BufferAttribute(colors, 3));
    geometry.setAttribute('size', new THREE.BufferAttribute(sizes, 1));
    geometry.setAttribute('opacityAttr', new THREE.BufferAttribute(opacities, 1));
    geometry.setAttribute('orbitSpeed', new THREE.BufferAttribute(orbitSpeeds, 1));
    geometry.setAttribute('isRing', new THREE.BufferAttribute(isRings, 1));
    geometry.setAttribute('aRandomId', new THREE.BufferAttribute(randomIds, 1));

    uniforms = {
        uTime: { value: 0 },
        uScale: { value: 1.0 },
        uRotationX: { value: 0.4 }
    };

    const material = new THREE.ShaderMaterial({
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        vertexColors: true,
        uniforms: uniforms,
        vertexShader: document.getElementById('vertexshader').textContent,
        fragmentShader: document.getElementById('fragmentshader').textContent,
        transparent: true
    });

    particles = new THREE.Points(geometry, material);
    particles.rotation.z = 26.73 * (Math.PI / 180);
    scene.add(particles);
}

/**
 * 初始化星空背景（5万星星 + 星云）
 */
function initStarfield() {
    const starCount = 50000;
    const geo = new THREE.BufferGeometry();
    const pos = new Float32Array(starCount * 3);
    const cols = new Float32Array(starCount * 3);
    const sizes = new Float32Array(starCount);
    
    const starColors = [
        new THREE.Color('#9bb0ff'), new THREE.Color('#ffffff'), 
        new THREE.Color('#ffcc6f'), new THREE.Color('#ff7b7b')
    ];

    for(let i=0; i<starCount; i++) {
        const r = 400 + Math.random() * 3000;
        const theta = Math.random() * Math.PI * 2;
        const phi = Math.acos(2 * Math.random() - 1);
        
        pos[i*3] = r * Math.sin(phi) * Math.cos(theta);
        pos[i*3+1] = r * Math.cos(phi);
        pos[i*3+2] = r * Math.sin(phi) * Math.sin(theta);
        
        const colorType = Math.random();
        let c;
        if(colorType > 0.9) c = starColors[0]; else if(colorType > 0.6) c = starColors[1];
        else if(colorType > 0.3) c = starColors[2]; else c = starColors[3];
        
        cols[i*3] = c.r; cols[i*3+1] = c.g; cols[i*3+2] = c.b;
        sizes[i] = 1.0 + Math.random() * 3.0;
    }
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    geo.setAttribute('customColor', new THREE.BufferAttribute(cols, 3));
    geo.setAttribute('size', new THREE.BufferAttribute(sizes, 1));

    starUniforms = { uTime: { value: 0 } };
    const mat = new THREE.ShaderMaterial({
        uniforms: starUniforms,
        vertexShader: document.getElementById('starVertexShader').textContent,
        fragmentShader: document.getElementById('starFragmentShader').textContent,
        transparent: true, depthWrite: false, blending: THREE.AdditiveBlending
    });
    stars = new THREE.Points(geo, mat);
    scene.add(stars);

    const nebulaCount = 100;
    const nebGeo = new THREE.BufferGeometry();
    const nebPos = new Float32Array(nebulaCount * 3);
    const nebCols = new Float32Array(nebulaCount * 3);
    const nebSizes = new Float32Array(nebulaCount);
    for(let i=0; i<nebulaCount; i++) {
        const r = 800 + Math.random() * 2000;
        const theta = Math.random() * Math.PI * 2;
        const phi = Math.PI / 2 + (Math.random() - 0.5) * 1.5;
        nebPos[i*3] = r * Math.sin(phi) * Math.cos(theta);
        nebPos[i*3+1] = r * Math.cos(phi);
        nebPos[i*3+2] = r * Math.sin(phi) * Math.sin(theta);
        const nc = new THREE.Color().setHSL(0.6 + Math.random()*0.2, 0.8, 0.05);
        nebCols[i*3] = nc.r; nebCols[i*3+1] = nc.g; nebCols[i*3+2] = nc.b;
        nebSizes[i] = 400.0 + Math.random() * 600.0;
    }
    nebGeo.setAttribute('position', new THREE.BufferAttribute(nebPos, 3));
    nebGeo.setAttribute('customColor', new THREE.BufferAttribute(nebCols, 3));
    nebGeo.setAttribute('size', new THREE.BufferAttribute(nebSizes, 1));
    const nebShaderMat = new THREE.ShaderMaterial({
        uniforms: {},
        vertexShader: document.getElementById('starVertexShader').textContent,
        fragmentShader: `
            varying vec3 vColor;
            void main() {
                vec2 cxy = 2.0 * gl_PointCoord - 1.0;
                float r = dot(cxy, cxy);
                if(r > 1.0) discard;
                float glow = pow(1.0 - r, 2.0);
                gl_FragColor = vec4(vColor, glow * 0.1); 
            }
        `,
        transparent: true, depthWrite: false, blending: THREE.AdditiveBlending
    });
    nebula = new THREE.Points(nebGeo, nebShaderMat);
    scene.add(nebula);
}

/**
 * 初始化背景行星（火星、地球、水星）
 */
function initPlanets() {
    planetGroup = new THREE.Group();
    scene.add(planetGroup);

    const vShader = document.getElementById('planetVertexShader').textContent;
    const fShader = document.getElementById('planetFragmentShader').textContent;

    createPlanet(planetGroup, vShader, fShader, 
        new THREE.Color('#b33a00'), new THREE.Color('#d16830'), 8.0, 
        { x: -300, y: 120, z: -450 }, 10, 0.3 
    );

    createPlanet(planetGroup, vShader, fShader, 
        new THREE.Color('#001e4d'), new THREE.Color('#ffffff'), 5.0, 
        { x: 380, y: -100, z: -600 }, 14, 0.6 
    );

    createPlanet(planetGroup, vShader, fShader, 
        new THREE.Color('#666666'), new THREE.Color('#aaaaaa'), 15.0, 
        { x: -180, y: -220, z: -350 }, 6, 0.1 
    );
}

/**
 * 创建单个背景行星
 * @param {THREE.Group} group - 父组
 * @param {string} vShader - 顶点着色器
 * @param {string} fShader - 片元着色器
 * @param {THREE.Color} c1 - 颜色1
 * @param {THREE.Color} c2 - 颜色2
 * @param {number} nScale - 噪声缩放
 * @param {Object} pos - 位置
 * @param {number} radius - 半径
 * @param {number} atmo - 大气层强度
 */
function createPlanet(group, vShader, fShader, c1, c2, nScale, pos, radius, atmo) {
    const geo = new THREE.SphereGeometry(radius, 48, 48);
    const mat = new THREE.ShaderMaterial({
        uniforms: {
            color1: { value: c1 },
            color2: { value: c2 },
            noiseScale: { value: nScale },
            lightDir: { value: new THREE.Vector3(1, 0.5, 1) },
            atmosphere: { value: atmo }
        },
        vertexShader: vShader,
        fragmentShader: fShader
    });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(pos.x, pos.y, pos.z);
    group.add(mesh);
}

const clock = new THREE.Clock();

/**
 * 更新相机位置
 */
function updateCameraPosition() {
    const distance = 100;
    camera.position.x = distance * Math.sin(rotationY) * Math.cos(rotationX);
    camera.position.y = distance * Math.sin(rotationX);
    camera.position.z = distance * Math.cos(rotationY) * Math.cos(rotationX);
    camera.lookAt(0, 0, 0);
}

/**
 * 动画主循环
 */
function animate() {
    requestAnimationFrame(animate);

    const elapsedTime = clock.getElapsedTime();
    uniforms.uTime.value = elapsedTime;
    if(starUniforms) starUniforms.uTime.value = elapsedTime;

    if(stars) stars.rotation.y = elapsedTime * 0.005;
    if(nebula) nebula.rotation.y = elapsedTime * 0.003;
    
    if(planetGroup) {
        planetGroup.children.forEach((planet, idx) => {
            planet.rotation.y = elapsedTime * (0.05 + idx * 0.02);
        });
        planetGroup.rotation.y = Math.sin(elapsedTime * 0.05) * 0.02;
    }

    if (!isHandDetected && !mouseInteraction) {
        autoIdleTime += 0.005;
        targetScale = 1.0 + Math.sin(autoIdleTime) * 0.2;
        targetRotX = 0.4 + Math.sin(autoIdleTime * 0.3) * 0.15;
        
        statusElement.innerHTML = "自动巡航<br>输入信号: 等待中...";
        statusElement.style.color = "#666";
    } else {
        if (mouseInteraction) {
            statusElement.innerHTML = "鼠标控制<br>输入信号: <span class='highlight'>已锁定</span>";
        } else {
            statusElement.innerHTML = "手动接管<br>输入信号: <span class='highlight'>已锁定</span>";
        }
        statusElement.style.color = "#c5a059";
    }

    const lerpFactor = 0.08;
    currentScale += (targetScale - currentScale) * lerpFactor;
    currentRotX += (targetRotX - currentRotX) * lerpFactor;

    rotationX += (targetRotationX - rotationX) * 0.1;
    rotationY += (targetRotationY - rotationY) * 0.1;

    updateCameraPosition();

    // 背景行星保持固定空间位置，不跟随相机旋转
    // 这样会产生更真实的视差效果

    uniforms.uScale.value = currentScale;
    uniforms.uRotationX.value = currentRotX;

    renderer.render(scene, camera);
}

/**
 * 设置事件监听器
 */
function setupEventListeners() {
    window.addEventListener('resize', () => {
        camera.aspect = window.innerWidth / window.innerHeight;
        camera.updateProjectionMatrix();
        renderer.setSize(window.innerWidth, window.innerHeight);
    });

    const canvas = renderer.domElement;
    canvas.addEventListener('mousedown', onMouseDown);
    canvas.addEventListener('mousemove', onMouseMove);
    canvas.addEventListener('mouseup', onMouseUp);
    canvas.addEventListener('mouseleave', onMouseUp);
    canvas.addEventListener('wheel', onWheel);
}

/**
 * 设置设置面板监听器
 */
function setupSettingsListeners() {
    const settingsPanel = document.getElementById('settings-panel');
    const toggleBtn = document.getElementById('toggle-settings');
    let isCollapsed = false;
    
    toggleBtn.addEventListener('click', () => {
        isCollapsed = !isCollapsed;
        const groups = settingsPanel.querySelectorAll('.setting-group, .instructions');
        groups.forEach(g => {
            g.style.display = isCollapsed ? 'none' : 'block';
        });
        toggleBtn.textContent = isCollapsed ? '展开' : '收起';
    });
    
    const sliders = [
        { id: 'scale-sensitivity', valueId: 'scale-sensitivity-value', key: 'scaleSensitivity' },
        { id: 'rotate-sensitivity', valueId: 'rotate-sensitivity-value', key: 'rotateSensitivity' },
        { id: 'mouse-sensitivity', valueId: 'mouse-sensitivity-value', key: 'mouseSensitivity' },
        { id: 'wheel-sensitivity', valueId: 'wheel-sensitivity-value', key: 'wheelSensitivity' }
    ];
    
    sliders.forEach(slider => {
        const input = document.getElementById(slider.id);
        const valueDisplay = document.getElementById(slider.valueId);
        
        input.addEventListener('input', (e) => {
            const value = parseFloat(e.target.value);
            settings[slider.key] = value;
            valueDisplay.textContent = value.toFixed(1);
        });
    });
}

/**
 * 鼠标按下事件
 */
function onMouseDown(e) {
    isMouseDown = true;
    lastMouseX = e.clientX;
    lastMouseY = e.clientY;
    setMouseInteraction();
}

/**
 * 鼠标移动事件
 */
function onMouseMove(e) {
    if (!isMouseDown) return;
    
    const deltaX = e.clientX - lastMouseX;
    const deltaY = e.clientY - lastMouseY;
    
    targetRotationY += deltaX * 0.005 * settings.mouseSensitivity;
    targetRotationX += deltaY * 0.005 * settings.mouseSensitivity;
    
    targetRotationX = Math.max(-Math.PI / 2 + 0.1, Math.min(Math.PI / 2 - 0.1, targetRotationX));
    
    lastMouseX = e.clientX;
    lastMouseY = e.clientY;
}

/**
 * 鼠标释放事件
 */
function onMouseUp() {
    isMouseDown = false;
}

/**
 * 鼠标滚轮事件
 */
function onWheel(e) {
    e.preventDefault();
    const delta = e.deltaY > 0 ? 0.9 : 1.1;
    currentScale *= Math.pow(delta, settings.wheelSensitivity);
    currentScale = Math.max(0.15, Math.min(2.5, currentScale));
    targetScale = currentScale;
    setMouseInteraction();
}

/**
 * 设置鼠标交互状态
 */
function setMouseInteraction() {
    mouseInteraction = true;
    
    if (mouseInteractionTimeout) {
        clearTimeout(mouseInteractionTimeout);
    }
    
    mouseInteractionTimeout = setTimeout(() => {
        mouseInteraction = false;
    }, 3000);
}

/**
 * 初始化手势检测
 */
const hands = new Hands({locateFile: (file) => {
    return `https://cdn.jsdelivr.net/npm/@mediapipe/hands/${file}`;
}});

hands.setOptions({
    maxNumHands: 1,
    modelComplexity: 1,
    minDetectionConfidence: 0.7,
    minTrackingConfidence: 0.7
});

hands.onResults(onResults);

/**
 * 手势检测结果处理
 */
function onResults(results) {
    loadingElement.style.display = 'none';

    if (results.multiHandLandmarks && results.multiHandLandmarks.length > 0) {
        isHandDetected = true;
        const hand = results.multiHandLandmarks[0];

        const palmBase = hand[0];
        const thumbTip = hand[4];
        const indexTip = hand[8];
        const middleTip = hand[12];
        const ringTip = hand[16];
        const pinkyTip = hand[20];
        
        const fingerTips = [thumbTip, indexTip, middleTip, ringTip, pinkyTip];
        let totalDistance = 0;
        
        for (let i = 0; i < fingerTips.length; i++) {
            const dx = fingerTips[i].x - palmBase.x;
            const dy = fingerTips[i].y - palmBase.y;
            const dz = fingerTips[i].z - palmBase.z;
            totalDistance += Math.sqrt(dx * dx + dy * dy + dz * dz);
        }
        
        const avgDistance = totalDistance / 5;
        
        const minScale = 0.15;
        const maxScale = 2.5;
        const minDistance = 0.15;
        const maxDistance = 0.4;
        
        const normalizedDistance = (avgDistance - minDistance) / (maxDistance - minDistance);
        const clampedDistance = Math.max(0, Math.min(1, normalizedDistance));
        
        const newTargetScale = minScale + clampedDistance * (maxScale - minScale);
        const scaleChange = (newTargetScale - targetScale) * settings.scaleSensitivity;
        targetScale = targetScale + scaleChange;

        if (lastHandX !== null) {
            const handDeltaX = palmBase.x - lastHandX;
            const handDeltaY = palmBase.y - lastHandY;
            
            targetRotationY -= handDeltaX * 2.0 * settings.rotateSensitivity;
            targetRotX += handDeltaY * 1.5 * settings.rotateSensitivity;
            targetRotX = Math.max(-0.6, Math.min(1.0, targetRotX));
        }
        
        lastHandX = palmBase.x;
        lastHandY = palmBase.y;

    } else {
        isHandDetected = false;
        lastHandX = null;
        lastHandY = null;
    }
}

/**
 * 启动摄像头
 */
const cameraUtils = new Camera(videoElement, {
    onFrame: async () => {
        await hands.send({image: videoElement});
    },
    width: 640,
    height: 480
});

cameraUtils.start().catch(e => {
    console.error(e);
    loadingElement.innerText = "摄像头启动失败";
});

/**
 * 全屏切换
 */
function toggleFullScreen() {
    if (!document.fullscreenElement) {
        document.documentElement.requestFullscreen();
    } else if (document.exitFullscreen) {
        document.exitFullscreen();
    }
}

/**
 * 重置视图
 */
function resetView() {
    targetScale = 1.0;
    targetRotX = 0.4;
    targetRotationX = 0.3;
    targetRotationY = 0;
}

initThree();
