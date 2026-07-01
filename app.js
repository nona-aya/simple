document.addEventListener('DOMContentLoaded', () => {
  
  // ==========================================
  // 1. STARFIELD BACKGROUND (CANVAS)
  // ==========================================
  const starfieldCanvas = document.getElementById('starfield');
  const ctx = starfieldCanvas.getContext('2d');
  
  let stars = [];
  const starCount = 120;
  let mouse = { x: 0, y: 0, targetX: 0, targetY: 0 };
  
  function resizeCanvas() {
    starfieldCanvas.width = window.innerWidth;
    starfieldCanvas.height = window.innerHeight;
    initStars();
  }
  
  function initStars() {
    stars = [];
    for (let i = 0; i < starCount; i++) {
      stars.push({
        x: Math.random() * starfieldCanvas.width,
        y: Math.random() * starfieldCanvas.height,
        size: Math.random() * 1.8 + 0.2,
        speedX: (Math.random() - 0.5) * 0.05,
        speedY: (Math.random() - 0.5) * 0.05,
        opacity: Math.random() * 0.7 + 0.3,
        pulseSpeed: Math.random() * 0.02 + 0.005,
        pulseDir: Math.random() > 0.5 ? 1 : -1
      });
    }
  }
  
  window.addEventListener('resize', resizeCanvas);
  resizeCanvas();
  
  // Track mouse movement with easing
  window.addEventListener('mousemove', (e) => {
    mouse.targetX = e.clientX;
    mouse.targetY = e.clientY;
    
    // Update header telemetry coordinates
    updateTelemetry(e.clientX, e.clientY);
  });
  
  function updateTelemetry(mx, my) {
    const coordsDisplay = document.getElementById('coordinates-display');
    if (coordsDisplay) {
      const lat = (my / window.innerHeight * 90).toFixed(4);
      const long = (mx / window.innerWidth * 180).toFixed(4);
      coordsDisplay.textContent = `LAT: ${lat}° // LONG: ${long}°`;
    }
  }
  
  function animateStars() {
    ctx.clearRect(0, 0, starfieldCanvas.width, starfieldCanvas.height);
    
    // Smooth mouse interpolation
    mouse.x += (mouse.targetX - mouse.x) * 0.05;
    mouse.y += (mouse.targetY - mouse.y) * 0.05;
    
    stars.forEach(star => {
      // Calculate stardust movement based on mouse gravity
      const dx = star.x - mouse.x;
      const dy = star.y - mouse.y;
      const dist = Math.sqrt(dx * dx + dy * dy);
      
      let pushX = 0;
      let pushY = 0;
      
      if (dist < 300) {
        const force = (300 - dist) / 300;
        // Subtle drag away from mouse
        pushX = (dx / dist) * force * 15;
        pushY = (dy / dist) * force * 15;
      }
      
      // Update opacity pulse
      star.opacity += star.pulseSpeed * star.pulseDir;
      if (star.opacity > 1) {
        star.opacity = 1;
        star.pulseDir = -1;
      } else if (star.opacity < 0.2) {
        star.opacity = 0.2;
        star.pulseDir = 1;
      }
      
      // Draw star
      ctx.beginPath();
      ctx.arc(star.x + pushX, star.y + pushY, star.size, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(226, 232, 240, ${star.opacity})`;
      ctx.shadowBlur = star.size > 1.2 ? 6 : 0;
      ctx.shadowColor = '#4FD1C5';
      ctx.fill();
      
      // Move star naturally
      star.x += star.speedX;
      star.y += star.speedY;
      
      // Wrap screen boundaries
      if (star.x < 0) star.x = starfieldCanvas.width;
      if (star.x > starfieldCanvas.width) star.x = 0;
      if (star.y < 0) star.y = starfieldCanvas.height;
      if (star.y > starfieldCanvas.height) star.y = 0;
    });
    
    requestAnimationFrame(animateStars);
  }
  
  animateStars();
  
  // ==========================================
  // 2. WEBAUDIO AMBIENT SYNTHESIZER
  // ==========================================
  let audioCtx = null;
  let ambientOsc1 = null;
  let ambientOsc2 = null;
  let filterNode = null;
  let masterGain = null;
  let isAudioPlaying = false;
  
  const toggleAudioBtn = document.getElementById('toggle-audio');
  const volumeSlider = document.getElementById('volume-slider');
  const soundWave = document.querySelector('.sound-wave');
  const playIcon = document.getElementById('play-icon');
  
  function initAudio() {
    audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    
    // Master volume gain
    masterGain = audioCtx.createGain();
    masterGain.gain.setValueAtTime(0.3, audioCtx.currentTime);
    
    // Low frequency drone
    ambientOsc1 = audioCtx.createOscillator();
    ambientOsc1.type = 'sawtooth';
    ambientOsc1.frequency.setValueAtTime(55, audioCtx.currentTime); // A1 note
    
    // Secondary frequency generator for rich sub-harmonic beat frequency
    ambientOsc2 = audioCtx.createOscillator();
    ambientOsc2.type = 'triangle';
    ambientOsc2.frequency.setValueAtTime(55.2, audioCtx.currentTime);
    
    // Bandpass filter to create moving wind/resonance effect
    filterNode = audioCtx.createBiquadFilter();
    filterNode.type = 'lowpass';
    filterNode.frequency.setValueAtTime(140, audioCtx.currentTime);
    filterNode.Q.setValueAtTime(3.0, audioCtx.currentTime);
    
    // Connections: Oscs -> Filter -> Master Gain -> Audio Dest
    ambientOsc1.connect(filterNode);
    ambientOsc2.connect(filterNode);
    filterNode.connect(masterGain);
    masterGain.connect(audioCtx.destination);
    
    // Start Oscillators
    ambientOsc1.start(0);
    ambientOsc2.start(0);
    
    // Slow LFO sweep effect for ambient "waves"
    sweepFilter();
  }
  
  function sweepFilter() {
    if (!isAudioPlaying) return;
    
    // Generate a random frequency drift every few seconds
    const targetFreq = 90 + Math.random() * 110;
    const sweepDuration = 4 + Math.random() * 4;
    
    filterNode.frequency.exponentialRampToValueAtTime(targetFreq, audioCtx.currentTime + sweepDuration);
    
    setTimeout(sweepFilter, sweepDuration * 1000);
  }
  
  // Click-triggered celestial chimes
  function playCosmicChime(frequency) {
    if (!audioCtx || !isAudioPlaying) return;
    
    const chimeOsc = audioCtx.createOscillator();
    const chimeGain = audioCtx.createGain();
    
    chimeOsc.type = 'sine';
    chimeOsc.frequency.setValueAtTime(frequency || (200 + Math.random() * 400), audioCtx.currentTime);
    
    chimeGain.gain.setValueAtTime(0.06, audioCtx.currentTime);
    chimeGain.gain.exponentialRampToValueAtTime(0.0001, audioCtx.currentTime + 2.5);
    
    chimeOsc.connect(chimeGain);
    chimeGain.connect(masterGain);
    
    chimeOsc.start();
    chimeOsc.stop(audioCtx.currentTime + 3.0);
  }
  
  // Trigger audio on button click
  toggleAudioBtn.addEventListener('click', () => {
    if (!audioCtx) {
      initAudio();
    }
    
    if (isAudioPlaying) {
      // Pause
      audioCtx.suspend();
      isAudioPlaying = false;
      toggleAudioBtn.innerHTML = `
        <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2">
          <polygon points="5 3 19 12 5 21 5 3"></polygon>
        </svg> Dengarkan
      `;
      soundWave.classList.remove('playing');
    } else {
      // Play
      audioCtx.resume();
      isAudioPlaying = true;
      toggleAudioBtn.innerHTML = `
        <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2">
          <rect x="6" y="4" width="4" height="16"></rect>
          <rect x="14" y="4" width="4" height="16"></rect>
        </svg> Sunyikan
      `;
      soundWave.classList.add('playing');
      sweepFilter();
      playCosmicChime(440);
    }
  });
  
  volumeSlider.addEventListener('input', (e) => {
    const val = parseFloat(e.target.value);
    if (masterGain && audioCtx) {
      masterGain.gain.linearRampToValueAtTime(val * 0.4, audioCtx.currentTime + 0.1);
    }
  });
  
  // Interactive click chime for overall document clicks on interactive buttons
  document.querySelectorAll('button, a, input[type="range"]').forEach(elem => {
    elem.addEventListener('click', () => {
      if (isAudioPlaying) {
        playCosmicChime(300 + Math.random() * 500);
      }
    });
  });
  
  // ==========================================
  // 3. PROCEDURAL PLANET GENERATOR (CANVAS)
  // ==========================================
  const planetCanvas = document.getElementById('planet-canvas');
  const planetCtx = planetCanvas.getContext('2d');
  
  // Form inputs
  const pNameInput = document.getElementById('p-name');
  const pHueInput = document.getElementById('p-hue');
  const pSizeInput = document.getElementById('p-size');
  const pRotationInput = document.getElementById('p-rotation');
  const pRingsCheckbox = document.getElementById('p-rings');
  const pAtmosphereCheckbox = document.getElementById('p-atmosphere');
  const btnRandomize = document.getElementById('btn-randomize');
  
  // Label elements
  const hueValDisplay = document.getElementById('hue-val');
  const sizeValDisplay = document.getElementById('size-val');
  const rotValDisplay = document.getElementById('rot-val');
  const previewNameLabel = document.getElementById('preview-name-label');
  
  // Telemetry items
  const teleGravity = document.getElementById('tele-gravity');
  const teleGas = document.getElementById('tele-gas');
  const teleHab = document.getElementById('tele-hab');
  
  let planetRotationOffset = 0;
  
  function updateFormLabels() {
    hueValDisplay.textContent = pHueInput.value;
    sizeValDisplay.textContent = pSizeInput.value;
    rotValDisplay.textContent = pRotationInput.value;
    previewNameLabel.textContent = pNameInput.value.toUpperCase() || 'UNNAMED';
  }
  
  function updateTelemetryValues() {
    const hue = parseInt(pHueInput.value);
    const size = parseInt(pSizeInput.value);
    
    // Generate logical speculative values based on settings
    const gravity = (size / 110).toFixed(2);
    teleGravity.textContent = `${gravity} G`;
    
    // Determine atmospheric gases based on hue colors
    let gases = 'N₂/O₂/Ar';
    let habitability = 75;
    
    if (hue >= 170 && hue <= 250) {
      gases = 'N₂/O₂/H₂O'; // Teal/blue = water & nitrogen
      habitability = Math.min(98, Math.round(55 + (size / 5)));
    } else if (hue > 250 && hue < 310) {
      gases = 'He/Ne/CH₄'; // Purple = exotic gas
      habitability = Math.round(10 + (hue % 15));
    } else if (hue >= 310 || hue < 40) {
      gases = 'CO₂/N₂/Ar'; // Red/Pink = harsh/desert
      habitability = Math.round(25 + (size % 20));
    } else {
      gases = 'CH₄/Si/Fe'; // Green/Orange
      habitability = Math.round(5 + (size % 12));
    }
    
    teleGas.textContent = gases;
    teleHab.textContent = `${habitability}%`;
  }
  
  function drawPlanet() {
    const width = planetCanvas.width;
    const height = planetCanvas.height;
    const cx = width / 2;
    const cy = height / 2;
    
    const size = parseInt(pSizeInput.value);
    const hue = parseInt(pHueInput.value);
    const speed = parseFloat(pRotationInput.value);
    const hasRings = pRingsCheckbox.checked;
    const hasAtmosphere = pAtmosphereCheckbox.checked;
    
    planetCtx.clearRect(0, 0, width, height);
    
    // Increment rotation offset
    planetRotationOffset += (speed * 0.005);
    
    // 1. Atmosphere Outer Glow (Drawn behind)
    if (hasAtmosphere) {
      planetCtx.save();
      const glowGrad = planetCtx.createRadialGradient(cx, cy, size - 10, cx, cy, size + 25);
      glowGrad.addColorStop(0, `hsla(${hue}, 85%, 65%, 0.35)`);
      glowGrad.addColorStop(0.3, `hsla(${hue}, 80%, 55%, 0.15)`);
      glowGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
      
      planetCtx.beginPath();
      planetCtx.arc(cx, cy, size + 25, 0, Math.PI * 2);
      planetCtx.fillStyle = glowGrad;
      planetCtx.fill();
      planetCtx.restore();
    }
    
    // 2. BACK HALF OF THE RING (if rings checked)
    if (hasRings) {
      planetCtx.save();
      planetCtx.translate(cx, cy);
      planetCtx.rotate(-Math.PI / 10); // Tilted ring axis
      
      planetCtx.beginPath();
      // Draw ellipse arc from PI to 2*PI (top half, which is in background)
      planetCtx.ellipse(0, 0, size * 1.5, size * 0.22, 0, Math.PI, 2 * Math.PI);
      planetCtx.strokeStyle = `hsla(${hue + 20}, 75%, 75%, 0.35)`;
      planetCtx.lineWidth = size * 0.12;
      planetCtx.shadowBlur = 10;
      planetCtx.shadowColor = `hsl(${hue + 20}, 75%, 75%)`;
      planetCtx.stroke();
      
      // Fine ring lines overlay
      planetCtx.lineWidth = 1;
      planetCtx.strokeStyle = `hsla(${hue - 20}, 90%, 90%, 0.5)`;
      planetCtx.stroke();
      
      planetCtx.restore();
    }
    
    // 3. PLANET SPHERE
    planetCtx.save();
    
    // Create spherical clip path
    planetCtx.beginPath();
    planetCtx.arc(cx, cy, size, 0, Math.PI * 2);
    planetCtx.clip();
    
    // Planet base surface color gradient
    const baseGrad = planetCtx.createRadialGradient(cx - size*0.3, cy - size*0.3, 0, cx, cy, size * 1.2);
    baseGrad.addColorStop(0, `hsl(${hue}, 80%, 75%)`);
    baseGrad.addColorStop(0.4, `hsl(${hue}, 70%, 45%)`);
    baseGrad.addColorStop(1, `hsl(${hue}, 90%, 15%)`);
    
    planetCtx.fillStyle = baseGrad;
    planetCtx.fillRect(cx - size, cy - size, size * 2, size * 2);
    
    // Draw rotating horizontal stripes / surface texture
    planetCtx.globalCompositeOperation = 'overlay';
    planetCtx.fillStyle = `hsla(${hue - 40}, 60%, 30%, 0.35)`;
    
    // Drawing texture bands that wrap & offset based on rotation
    const stripeCount = 6;
    for (let i = 0; i < stripeCount; i++) {
      const stripeHeight = size * 0.15;
      const startY = cy - size + (i * stripeHeight * 2.2) + Math.sin(planetRotationOffset + i) * 6;
      
      planetCtx.beginPath();
      // Draw wavy horizontal lines to simulate gas bands
      planetCtx.moveTo(cx - size, startY);
      
      for (let x = cx - size; x <= cx + size; x += 10) {
        const sineWave = Math.sin((x + planetRotationOffset * 180) * 0.025 + i) * 8;
        planetCtx.lineTo(x, startY + sineWave);
      }
      planetCtx.lineTo(cx + size, startY + stripeHeight);
      
      for (let x = cx + size; x >= cx - size; x -= 10) {
        const sineWave = Math.sin((x + planetRotationOffset * 180) * 0.025 + i) * 8;
        planetCtx.lineTo(x, startY + stripeHeight + sineWave);
      }
      planetCtx.closePath();
      planetCtx.fill();
    }
    
    // Adding craters / specs for rocky look when hue is gold/orange/red
    if (hue < 80 || hue > 300) {
      planetCtx.globalCompositeOperation = 'soft-light';
      planetCtx.fillStyle = 'rgba(0, 0, 0, 0.4)';
      for (let j = 0; j < 5; j++) {
        // Crates that rotate across the surface
        const rawX = (j * size * 0.4 + planetRotationOffset * 60) % (size * 2);
        const craterX = cx - size + rawX;
        const craterY = cy - size * 0.5 + (Math.sin(j) * size * 0.4);
        
        // Ensure within circular bounds
        const distToCenter = Math.sqrt((craterX - cx)**2 + (craterY - cy)**2);
        if (distToCenter < size - 10) {
          planetCtx.beginPath();
          planetCtx.arc(craterX, craterY, size * 0.08, 0, Math.PI * 2);
          planetCtx.fill();
        }
      }
    }
    
    // 4. Planet 3D Shadow Overlay (darkness sweep)
    planetCtx.globalCompositeOperation = 'source-over';
    const shadowGrad = planetCtx.createRadialGradient(cx - size*0.4, cy - size*0.4, size*0.2, cx + size*0.1, cy + size*0.1, size * 1.05);
    shadowGrad.addColorStop(0, 'rgba(0, 0, 0, 0)');
    shadowGrad.addColorStop(0.5, 'rgba(0, 0, 0, 0.45)');
    shadowGrad.addColorStop(0.85, 'rgba(0, 0, 0, 0.88)');
    shadowGrad.addColorStop(1, 'rgba(0, 0, 0, 0.98)');
    
    planetCtx.fillStyle = shadowGrad;
    planetCtx.beginPath();
    planetCtx.arc(cx, cy, size + 1, 0, Math.PI * 2);
    planetCtx.fill();
    
    planetCtx.restore(); // Ends sphere clipping
    
    // 5. FRONT HALF OF THE RING (Drawn in front of planet)
    if (hasRings) {
      planetCtx.save();
      planetCtx.translate(cx, cy);
      planetCtx.rotate(-Math.PI / 10);
      
      planetCtx.beginPath();
      // Draw ellipse arc from 0 to PI (bottom half, which is in foreground)
      planetCtx.ellipse(0, 0, size * 1.5, size * 0.22, 0, 0, Math.PI);
      planetCtx.strokeStyle = `hsla(${hue + 20}, 75%, 75%, 0.35)`;
      planetCtx.lineWidth = size * 0.12;
      planetCtx.shadowBlur = 10;
      planetCtx.shadowColor = `hsl(${hue + 20}, 75%, 75%)`;
      planetCtx.stroke();
      
      // Fine ring lines overlay
      planetCtx.lineWidth = 1;
      planetCtx.strokeStyle = `hsla(${hue - 20}, 90%, 90%, 0.5)`;
      planetCtx.stroke();
      
      planetCtx.restore();
    }
  }
  
  function updateCreator() {
    updateFormLabels();
    updateTelemetryValues();
  }
  
  // Attach change listeners to form controls
  [pNameInput, pHueInput, pSizeInput, pRotationInput, pRingsCheckbox, pAtmosphereCheckbox].forEach(input => {
    input.addEventListener('input', updateCreator);
    input.addEventListener('change', updateCreator);
  });
  
  // Randomizer function
  btnRandomize.addEventListener('click', () => {
    const prefixes = ['Astra', 'Vortex', 'Kepler', 'Caelum', 'Onyx', 'Nebula', 'Chronos', 'Apex'];
    const suffixes = ['Alpha', 'Prime', '9', 'X', 'Beta', 'IV', 'Major', 'Minor'];
    const randomName = prefixes[Math.floor(Math.random() * prefixes.length)] + '-' + suffixes[Math.floor(Math.random() * suffixes.length)];
    
    pNameInput.value = randomName;
    pHueInput.value = Math.floor(Math.random() * 360);
    pSizeInput.value = Math.floor(80 + Math.random() * 70);
    pRotationInput.value = (0.5 + Math.random() * 3).toFixed(1);
    pRingsCheckbox.checked = Math.random() > 0.4;
    pAtmosphereCheckbox.checked = Math.random() > 0.2;
    
    updateCreator();
    
    if (isAudioPlaying) {
      playCosmicChime(150 + Math.random() * 450);
    }
  });
  
  // Auto-render loop for planet creator canvas
  function renderCreatorCanvasLoop() {
    drawPlanet();
    requestAnimationFrame(renderCreatorCanvasLoop);
  }
  
  updateCreator();
  renderCreatorCanvasLoop();
  
  // ==========================================
  // 4. PLANET EXPLORER DETAILS MODAL
  // ==========================================
  const modal = document.getElementById('detail-modal');
  const modalCloseBtn = document.getElementById('modal-close-btn');
  const planetCards = document.querySelectorAll('.planet-card');
  
  // Modal detail targets
  const mName = document.getElementById('modal-planet-name');
  const mClass = document.getElementById('modal-planet-class');
  const mDesc = document.getElementById('modal-planet-desc');
  const mSpecDist = document.getElementById('modal-spec-dist');
  const mSpecTemp = document.getElementById('modal-spec-temp');
  const mSpecMass = document.getElementById('modal-spec-mass');
  const mSpecAtm = document.getElementById('modal-spec-atm');
  const mSphere = document.getElementById('modal-planet-sphere');
  
  // Specs database for pre-defined planet cards
  const planetDatabase = {
    aetheria: {
      name: 'Aetheria',
      class: 'Raksasa Gas',
      desc: 'Aetheria adalah dunia impian berwarna turquoise. Sebagian besar komposisinya terdiri dari gas helium dan hidrogen, diselimuti awan amonia tipis yang membiaskan cahaya bintang induk menjadi rona pirus yang menakjubkan. Badai petir dengan tegangan rendah bergemuruh terus menerus di lapisan atas atmosfernya.',
      dist: '4.2 Tahun Cahaya',
      temp: '-80° C',
      mass: '1.25 Jupiter Mass',
      atm: '82% Helium, 15% Hidrogen, 3% Amonia',
      style: 'radial-gradient(circle at 30% 30%, #a5f3fc, #0891b2 70%)',
      glow: 'rgba(8, 145, 178, 0.4)'
    },
    zephyria: {
      name: 'Zephyria',
      class: 'Cincin Kristal / Dunia Es',
      desc: 'Terkenal karena formasi cincin es sirkularnya yang berkilau di bawah sinar starlight yang redup. Zephyria memiliki permukaan padat yang dilapisi es kristal metana. Refleksi cincinnya memberikan efek aurora konstan di seluruh belahan planet.',
      dist: '12.8 Tahun Cahaya',
      temp: '-142° C',
      mass: '0.88 Earth Mass',
      atm: '78% Nitrogen, 12% Metana, 10% Argon',
      style: 'radial-gradient(circle at 30% 30%, #e9d5ff, #7c3aed 70%)',
      glow: 'rgba(124, 58, 237, 0.3)'
    },
    solaria: {
      name: 'Solaria-IV',
      class: 'Gurun Silikat Padat',
      desc: 'Solaria-IV adalah planet kering berbatu yang berputar sangat dekat dengan bintang kerdil kuning induknya. Bukit pasirnya kaya akan kuarsa dan silikat logam yang memancarkan kilau emas hangat saat senja. Di malam hari, suhu turun drastis dan melahirkan kristalisasi garam silika.',
      dist: '7.5 Tahun Cahaya',
      temp: '45° C',
      mass: '1.42 Earth Mass',
      atm: '65% Karbon Dioksida, 30% Nitrogen, 5% Sulfur',
      style: 'radial-gradient(circle at 30% 30%, #fef3c7, #d97706 70%)',
      glow: 'rgba(217, 119, 6, 0.35)'
    }
  };
  
  planetCards.forEach(card => {
    card.addEventListener('click', () => {
      const pKey = card.getAttribute('data-planet');
      const info = planetDatabase[pKey];
      
      if (info) {
        mName.textContent = info.name;
        mClass.textContent = info.class;
        mDesc.textContent = info.desc;
        mSpecDist.textContent = info.dist;
        mSpecTemp.textContent = info.temp;
        mSpecMass.textContent = info.mass;
        mSpecAtm.textContent = info.atm;
        
        // Update modal visual sphere styles
        mSphere.style.background = info.style;
        mSphere.style.boxShadow = `0 0 35px ${info.glow}`;
        
        // Active classes
        modal.classList.add('active');
        
        if (isAudioPlaying) {
          playCosmicChime(600);
        }
      }
    });
  });
  
  // Close modal
  function closeModal() {
    modal.classList.remove('active');
    if (isAudioPlaying) {
      playCosmicChime(350);
    }
  }
  
  modalCloseBtn.addEventListener('click', closeModal);
  modal.addEventListener('click', (e) => {
    if (e.target === modal) {
      closeModal();
    }
  });
  
  // Real-time Telemetry Data Drift inside Modal
  setInterval(() => {
    if (modal.classList.contains('active')) {
      const radValue = (1.1 + Math.random() * 0.6).toFixed(2);
      const presValue = (0.75 + Math.random() * 0.15).toFixed(2);
      
      document.getElementById('readout-rad').textContent = `${radValue} mSv/h`;
      document.getElementById('readout-pres').textContent = `${presValue} atm`;
    }
  }, 1500);
  
  // ==========================================
  // 5. NAV LINK SCROLL INTERACTION & SCROLL SPY
  // ==========================================
  const sections = document.querySelectorAll('section');
  const navItems = document.querySelectorAll('.nav-links a');
  
  function scrollSpy() {
    let currentId = '';
    const scrollPos = window.scrollY + 200;
    
    sections.forEach(section => {
      const top = section.offsetTop;
      const height = section.offsetHeight;
      const id = section.getAttribute('id');
      
      if (scrollPos >= top && scrollPos < top + height) {
        currentId = id;
      }
    });
    
    navItems.forEach(item => {
      item.classList.remove('active');
      const href = item.getAttribute('href').substring(1);
      if (href === currentId) {
        item.classList.add('active');
      }
    });
  }
  
  window.addEventListener('scroll', scrollSpy);
  
  // Smooth scroll click handler
  navItems.forEach(item => {
    item.addEventListener('click', (e) => {
      e.preventDefault();
      const targetId = item.getAttribute('href');
      const targetSection = document.querySelector(targetId);
      
      if (targetSection) {
        window.scrollTo({
          top: targetSection.offsetTop - 80,
          behavior: 'smooth'
        });
      }
    });
  });
});
