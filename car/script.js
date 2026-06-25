// --- 1. SCENE SETUP WITH FOG EXPONENTS ---
const container = document.getElementById('canvas-container');
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x050508);
let activeFog = new THREE.FogExp2(0x050508, 0.015);
scene.fog = activeFog;

const camera = new THREE.PerspectiveCamera(60, window.innerWidth / window.innerHeight, 0.1, 1000);
camera.position.set(0, 4, 9);

const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.setPixelRatio(window.devicePixelRatio);
renderer.shadowMap.enabled = true;
container.appendChild(renderer.domElement);

const controls = new THREE.OrbitControls(camera, renderer.domElement);
controls.enableDamping = true;
controls.dampingFactor = 0.05;
controls.maxPolarAngle = Math.PI / 2 - 0.02;

// --- 2. ENVIRONMENT DESIGN NODES ---
const cityGroup = new THREE.Group();
const forestGroup = new THREE.Group();
const desertGroup = new THREE.Group();
scene.add(cityGroup); 

const ambientLight = new THREE.AmbientLight(0xffffff, 0.15); scene.add(ambientLight);
const sunLight = new THREE.DirectionalLight(0xffffff, 1.2); sunLight.position.set(0, 40, 10); scene.add(sunLight);

let trafficCars = [];
let kineticFoliage = [];
let activeEnvironmentMode = "city";

function getSurfaceHeight(x, z) {
    if (activeEnvironmentMode === "desert") return Math.sin(x * 0.08) * Math.cos(z * 0.08) * 1.5;
    if (activeEnvironmentMode === "forest") return Math.sin(x * 0.2) * Math.sin(z * 0.2) * 0.25;
    return 0; 
}

function generateWorlds() {
    // City Map Assets
    const asphalt = new THREE.Mesh(new THREE.PlaneGeometry(300, 300), new THREE.MeshStandardMaterial({ color: 0x111115, roughness: 0.8 }));
    asphalt.rotation.x = -Math.PI/2; asphalt.position.y = -0.02; cityGroup.add(asphalt);

    for (let i = 0; i < 80; i++) {
        let w = Math.random()*8+6, h = Math.random()*30+12, d = Math.random()*8+6;
        let shop = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshStandardMaterial({ color: 0x1a1a26, roughness: 0.6 }));
        let x = (Math.random() - 0.5) * 220, z = (Math.random() - 0.5) * 220;
        if (Math.abs(x) < 15 && Math.abs(z) < 15) continue;
        shop.position.set(x, h/2, z); cityGroup.add(shop);
    }

    const trafficLightPole = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 4), new THREE.MeshStandardMaterial({ color: 0x333 }));
    trafficLightPole.position.set(-5, 2, -5);
    const lightGlow = new THREE.Mesh(new THREE.SphereGeometry(0.25, 8, 8), new THREE.MeshBasicMaterial({ color: 0x00ff00 }));
    lightGlow.position.set(-5, 4.2, -5);
    cityGroup.add(trafficLightPole, lightGlow);
    cityGroup.userData.signalLamp = lightGlow;

    for (let i = 0; i < 15; i++) {
        let tCar = new THREE.Mesh(new THREE.BoxGeometry(3.2, 1.1, 1.6), new THREE.MeshStandardMaterial({ color: 0xbc1515, roughness: 0.5 }));
        tCar.position.set((Math.random()-0.5)*180, 0.55, (Math.random()-0.5)*180);
        cityGroup.add(tCar); trafficCars.push(tCar);
    }

    // Redwood Forest
    const forestFloor = new THREE.Mesh(new THREE.PlaneGeometry(300, 300, 64, 64), new THREE.MeshStandardMaterial({ color: 0x1b2d18, roughness: 0.9 }));
    forestFloor.rotation.x = -Math.PI/2;
    let posArr = forestFloor.geometry.attributes.position.array;
    for (let i = 0; i < posArr.length; i += 3) posArr[i+2] = getSurfaceHeight(posArr[i], -posArr[i+1]);
    forestFloor.geometry.computeVertexNormals(); forestGroup.add(forestFloor);

    for (let i = 0; i < 450; i++) {
        let tx = (Math.random() - 0.5) * 260, tz = (Math.random() - 0.5) * 260;
        if (Math.sqrt(tx*tx + tz*tz) < 15) continue;
        let th = Math.random() * 10 + 6;
        let ty = getSurfaceHeight(tx, tz);

        let trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.35, th, 8), new THREE.MeshStandardMaterial({ color: 0x4a2f1b, roughness: 1.0 }));
        trunk.position.y = th / 2;
        let leaves = new THREE.Mesh(new THREE.ConeGeometry(2.2, 5, 8), new THREE.MeshStandardMaterial({ color: 0x1c4224, roughness: 0.8 }));
        leaves.position.y = th;

        let treeGroup = new THREE.Group(); treeGroup.add(trunk, leaves);
        treeGroup.position.set(tx, ty, tz); forestGroup.add(treeGroup);
        kineticFoliage.push(leaves);
    }

    // Dune Desert
    const desertFloor = new THREE.Mesh(new THREE.PlaneGeometry(300, 300, 64, 64), new THREE.MeshStandardMaterial({ color: 0xdfb17d, roughness: 1.0 }));
    desertFloor.rotation.x = -Math.PI/2;
    let dPos = desertFloor.geometry.attributes.position.array;
    for (let i = 0; i < dPos.length; i += 3) dPos[i+2] = getSurfaceHeight(dPos[i], -dPos[i+1]);
    desertFloor.geometry.computeVertexNormals(); desertGroup.add(desertFloor);
}
generateWorlds();

// --- 3. WEATHER CONTEXT PRECIPITATION ---
const rainParticles = [];
const rainMaterial = new THREE.MeshBasicMaterial({ color: 0x88ccff, transparent: true, opacity: 0.4 });
let isRaining = false;
for (let i = 0; i < 200; i++) {
    let drop = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.4, 0.02), rainMaterial);
    drop.position.set((Math.random()-0.5)*150, Math.random()*40, (Math.random()-0.5)*150);
    scene.add(drop); rainParticles.push(drop);
}

// --- 4. CAR CUSTOMIZER TEXTURES & DESIGN LABS ---
let activeLiveryName = "none", currentChassisColorStr = "#111111";
const canvasTextureBuffer = new THREE.CanvasTexture(document.createElement('canvas'));

function updateLiveryTextureMap() {
    const canvas = canvasTextureBuffer.image; canvas.width = 512; canvas.height = 512;
    const ctx = canvas.getContext('2d'); ctx.fillStyle = currentChassisColorStr; ctx.fillRect(0, 0, 512, 512);
    if (activeLiveryName === "skyline") {
        ctx.fillStyle = "#0066ff"; ctx.beginPath(); ctx.moveTo(0, 100); ctx.lineTo(350, 180); ctx.lineTo(320, 240); ctx.fill();
    } else if (activeLiveryName === "supra") {
        ctx.fillStyle = "#ff5500"; ctx.beginPath(); ctx.moveTo(100, 50); ctx.lineTo(512, 220); ctx.lineTo(450, 280); ctx.fill();
    }
    canvasTextureBuffer.needsUpdate = true;
}

const bodyMaterial = new THREE.MeshStandardMaterial({ roughness: 0.15, metalness: 0.85, map: canvasTextureBuffer });
const sportRimMat = new THREE.MeshStandardMaterial({ color: 0x222222, roughness: 0.7 });
const chromeRimMat = new THREE.MeshStandardMaterial({ color: 0xdddddd, metalness: 1.0, roughness: 0.05 });
const glassMat = new THREE.MeshStandardMaterial({ color: 0x00ffcc, transparent: true, opacity: 0.4 });
const headlightMaterial = new THREE.MeshBasicMaterial({ color: 0xffffff });
const taillightMaterial = new THREE.MeshBasicMaterial({ color: 0xff0000 });

const carGroup = new THREE.Group(); scene.add(carGroup);
let wheels = [], rimMeshes = [], activeVehicleType = "car";
let visualModelsContainer = new THREE.Group(); carGroup.add(visualModelsContainer);

function setupOptics(frontX, rearX, yOff, zOff) {
    const hl = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.12, 0.25), headlightMaterial); hl.position.set(-frontX, yOff, zOff * 0.9);
    const hr = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.12, 0.25), headlightMaterial); hr.position.set(-frontX, yOff, -zOff * 0.9);
    const tl = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.1, 0.35), taillightMaterial); tl.position.set(rearX, yOff, zOff * 0.8);
    const tr = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.1, 0.35), taillightMaterial); tr.position.set(rearX, yOff, -zOff * 0.8);
    visualModelsContainer.add(hl, hr, tl, tr);
}

function buildPorsche() {
    activeVehicleType = "car"; toggleTireAndBrakeVisibility(true); visualModelsContainer.clear();
    const floor = new THREE.Mesh(new THREE.BoxGeometry(4, 0.3, 1.95), bodyMaterial); floor.position.y = 0.4;
    const cabFront = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.5, 1.5), bodyMaterial); cabFront.position.set(-0.2, 0.75, 0);
    const cabRear = new THREE.Mesh(new THREE.BoxGeometry(1.0, 0.45, 1.5), bodyMaterial); cabRear.position.set(0.8, 0.65, 0); cabRear.rotation.z = 0.18;
    const glass = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.45, 1.4), glassMat); glass.position.set(-0.9, 0.7, 0); glass.rotation.z = -0.5;
    visualModelsContainer.add(floor, cabFront, cabRear, glass);
    setupOptics(1.9, 1.9, 0.5, 0.7);
}

function buildSkyline() {
    activeVehicleType = "car"; toggleTireAndBrakeVisibility(true); visualModelsContainer.clear();
    const base = new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.5, 1.95), bodyMaterial); base.position.y = 0.45;
    const cabin = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.5, 1.5), bodyMaterial); cabin.position.set(0, 0.85, 0);
    visualModelsContainer.add(base, cabin);
    setupOptics(2.05, 2.05, 0.5, 0.75);
}

function buildOldPickup() {
    activeVehicleType = "car"; toggleTireAndBrakeVisibility(true); visualModelsContainer.clear();
    const frame = new THREE.Mesh(new THREE.BoxGeometry(4.4, 0.5, 2.0), bodyMaterial); frame.position.y = 0.5;
    const roundedCab = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.85, 1.7), bodyMaterial); roundedCab.position.set(-0.4, 1.1, 0);
    visualModelsContainer.add(frame, roundedCab);
    setupOptics(2.1, 2.1, 0.7, 0.75);
}

function buildJet() {
    activeVehicleType = "plane"; toggleTireAndBrakeVisibility(false); visualModelsContainer.clear();
    const mainBody = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.1, 5.0, 5), bodyMaterial); mainBody.rotateZ(Math.PI/2); mainBody.position.y = 0.6; mainBody.scale.set(1,1,1.8);
    const deltaWing = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.04, 4.2), bodyMaterial); deltaWing.position.set(-0.5, 0.55, 0);
    visualModelsContainer.add(mainBody, deltaWing);
    setupOptics(2.4, 2.4, 0.6, 0.2);
}

function buildSystemWheelsAndBrakes() {
    wheels.forEach(w => carGroup.remove(w)); wheels = []; rimMeshes = [];
    const positions = [[-1.2, 0.4, 1.05], [-1.2, 0.4, -1.05], [1.2, 0.4, 1.05], [1.2, 0.4, -1.05]];
    const tireGeo = new THREE.CylinderGeometry(0.4, 0.4, 0.35, 16); tireGeo.rotateX(Math.PI / 2);
    positions.forEach(([x, y, z]) => {
        const wUnit = new THREE.Group(); wUnit.position.set(x, y, z);
        const tire = new THREE.Mesh(tireGeo, sportRimMat); wUnit.add(tire); rimMeshes.push(tire); wheels.push(wUnit); carGroup.add(wUnit);
    });
}
function toggleTireAndBrakeVisibility(show) { wheels.forEach(w => w.visible = show); }

updateLiveryTextureMap(); buildPorsche(); buildSystemWheelsAndBrakes();

// --- 5. UI EVENT AND HUD MANAGEMENT BOARDS ---
const panes = { cars: document.getElementById('pane-cars'), garage: document.getElementById('pane-garage'), maps: document.getElementById('pane-maps') };
const tabs = { cars: document.getElementById('tab-cars'), garage: document.getElementById('tab-garage'), maps: document.getElementById('tab-maps') };

Object.keys(tabs).forEach(key => {
    tabs[key].addEventListener('click', () => {
        Object.keys(tabs).forEach(k => { tabs[k].classList.remove('active'); panes[k].classList.remove('active'); });
        tabs[key].classList.add('active'); panes[key].classList.add('active');
    });
});

document.getElementById('map-city').addEventListener('click', e => { selectMap("city", cityGroup, e.target); });
document.getElementById('map-forest').addEventListener('click', e => { selectMap("forest", forestGroup, e.target); });
document.getElementById('map-desert').addEventListener('click', e => { selectMap("desert", desertGroup, e.target); });

function selectMap(mode, targetGroup, targetBtn) {
    document.querySelectorAll('.map-options .menu-btn').forEach(b => b.classList.remove('active')); targetBtn.classList.add('active');
    activeEnvironmentMode = mode;
    scene.remove(cityGroup); scene.remove(forestGroup); scene.remove(desertGroup); scene.add(targetGroup);
    if (mode === "desert") { scene.background.setHex(0xffaa44); activeFog.color.setHex(0xffaa44); sunLight.color.setHex(0xffaa44); }
    else { scene.background.setHex(0x050508); activeFog.color.setHex(0x050508); sunLight.color.setHex(0xffffff); }
}

document.getElementById('fx-night').addEventListener('click', e => { setWeatherMode("night", e.target); });
document.getElementById('fx-day').addEventListener('click', e => { setWeatherMode("day", e.target); });
document.getElementById('fx-rain').addEventListener('click', e => { setWeatherMode("rain", e.target); });

function setWeatherMode(mode, btn) {
    document.querySelectorAll('.weather-btn').forEach(b => b.classList.remove('active')); btn.classList.add('active');
    isRaining = (mode === "rain");
    if (mode === "day") { scene.background.setHex(activeEnvironmentMode === "desert" ? 0xffaa44 : 0xaaccff); sunLight.intensity = 1.5; }
    else { scene.background.setHex(0x050508); sunLight.intensity = 0.1; }
}

document.getElementById('rgb-chassis').addEventListener('input', e => { currentChassisColorStr = e.target.value; updateLiveryTextureMap(); });
document.getElementById('rgb-headlights').addEventListener('input', e => { headlightMaterial.color.set(e.target.value); });
document.getElementById('rgb-taillights').addEventListener('input', e => { taillightMaterial.color.set(e.target.value); });
document.getElementById('liv-none').addEventListener('click', e => { activeLiveryName = "none"; updateLiveryTextureMap(); });
document.getElementById('liv-skyline').addEventListener('click', e => { activeLiveryName = "skyline"; updateLiveryTextureMap(); });
document.getElementById('liv-supra').addEventListener('click', e => { activeLiveryName = "supra"; updateLiveryTextureMap(); });

document.getElementById('car-select-0').addEventListener('click', e => { buildPorsche(); });
document.getElementById('car-select-1').addEventListener('click', e => { buildSkyline(); });
document.getElementById('car-select-2').addEventListener('click', e => { buildOldPickup(); });
document.getElementById('car-select-3').addEventListener('click', e => { buildJet(); });

// --- 6. DRIFT TUNING & PARTICLE RUNTIMES ---
let isPlayMode = false, speed = 0, angle = 0;
const maxSpeed = 0.5, accel = 0.01, friction = 0.98;
const keys = { z: false, s: false, q: false, d: false, ' ': false };

window.addEventListener('keydown', e => { const k = e.key.toLowerCase(); if(k in keys) keys[k] = true; });
window.addEventListener('keyup', e => { const k = e.key.toLowerCase(); if(k in keys) keys[k] = false; });

const customizerMenu = document.getElementById('customizer-menu');
const speedoHud = document.getElementById('speedo-hud');
const weatherHud = document.getElementById('weather-hud');
const alertBanner = document.getElementById('action-alert');

document.getElementById('play-btn').addEventListener('click', () => {
    isPlayMode = true; customizerMenu.classList.add('hidden'); document.getElementById('ui-container').style.opacity = '0';
    document.getElementById('return-btn').style.display = 'block'; speedoHud.style.display = 'block'; weatherHud.style.display = 'flex';
});

document.getElementById('return-btn').addEventListener('click', () => {
    isPlayMode = false; customizerMenu.classList.remove('hidden'); document.getElementById('ui-container').style.opacity = '1';
    document.getElementById('return-btn').style.display = 'none'; speedoHud.style.display = 'none'; weatherHud.style.display = 'none'; alertBanner.classList.remove('active');
    carGroup.position.set(0, 0, 0); carGroup.rotation.set(0, 0, 0); speed = 0; angle = 0;
});

// Particle Track Matrices
const trailParticles = [];
let colorHue = 0;

function createNeonDriftSpark(pos) {
    colorHue = (colorHue + 0.015) % 1.0;
    let sparkMat = new THREE.MeshBasicMaterial({ color: new THREE.Color().setHSL(colorHue, 1.0, 0.5), transparent: true, opacity: 0.9 });
    let spark = new THREE.Mesh(new THREE.BoxGeometry(0.25, 0.25, 0.25), sparkMat);
    spark.position.copy(pos);
    scene.add(spark);
    trailParticles.push({ mesh: spark, opacity: 1.0 });
}

// --- 7. RENDERING SYSTEM FRAME TICK ENGINE ---
let timeClock = 0;
function animate() {
    requestAnimationFrame(animate);
    timeClock += 0.02;

    if (cityGroup.userData.signalLamp) {
        let colorCycle = Math.floor(timeClock * 0.5) % 3;
        cityGroup.userData.signalLamp.material.color.setHex(colorCycle === 0 ? 0x00ff00 : colorCycle === 1 ? 0xffff00 : 0xff0000);
    }

    kineticFoliage.forEach((leaf, i) => { leaf.rotation.x = Math.sin(timeClock + i) * 0.05; });
    trafficCars.forEach((tc, idx) => { tc.position.x += Math.sin(timeClock * 0.2 + idx) * 0.08; });
    if (isRaining) rainParticles.forEach(p => { p.position.y -= 0.6; if (p.position.y < 0) p.position.y = 40; });

    if (isPlayMode) {
        if (keys.z) { speed -= accel; if (speed < -maxSpeed) speed = -maxSpeed; }
        else if (keys.s) { speed += accel; if (speed > maxSpeed * 0.4) speed = maxSpeed * 0.4; }
        else { speed *= friction; }

        // Core Drift Physics Modifiers
        let turnPower = 0.025;
        let isDrifting = keys[' '] && Math.abs(speed) > 0.05;

        if (isDrifting) {
            turnPower = 0.065; // Boost handling matrix sharpness dramatically
            alertBanner.classList.add('active');
            
            // Generate glowing smoke trailing off the rear tires
            createNeonDriftSpark(new THREE.Vector3(1.2, 0.1, 0.9).applyMatrix4(carGroup.matrixWorld));
            createNeonDriftSpark(new THREE.Vector3(1.2, 0.1, -0.9).applyMatrix4(carGroup.matrixWorld));
        } else {
            alertBanner.classList.remove('active');
        }

        if (keys.q) angle += turnPower * (speed / -maxSpeed);
        if (keys.d) angle -= turnPower * (speed / -maxSpeed);

        carGroup.rotation.set(0, angle, 0);
        carGroup.translateX(speed);
        carGroup.position.y = getSurfaceHeight(carGroup.position.x, carGroup.position.z);

        // Update Speedometer Outputs
        const calculatedKMH = Math.round(Math.abs(speed) * 360);
        document.getElementById('speed-digital').innerText = calculatedKMH < 10 ? "0" + calculatedKMH : calculatedKMH;
        document.getElementById('speedo-bar').style.width = (Math.min(Math.abs(speed) / maxSpeed, 1.0) * 100) + "%";

        camera.position.lerp(new THREE.Vector3(8, 2.5, 0).applyMatrix4(carGroup.matrixWorld), 0.1);
        controls.target.copy(carGroup.position);
    } else {
        carGroup.rotation.y += 0.003;
    }

    // Decay Particle Systems
    for (let i = trailParticles.length - 1; i >= 0; i--) {
        const p = trailParticles[i]; p.opacity -= 0.03; p.mesh.material.opacity = p.opacity; p.mesh.scale.subScalar(0.012);
        if (p.opacity <= 0 || p.mesh.scale.x <= 0) { scene.remove(p.mesh); trailParticles.splice(i, 1); }
    }

    controls.update();
    renderer.render(scene, camera);
}

window.addEventListener('resize', () => { camera.aspect = window.innerWidth / window.innerHeight; camera.updateProjectionMatrix(); renderer.setSize(window.innerWidth, window.innerHeight); });
animate();
