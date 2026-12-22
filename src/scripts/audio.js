/**
 * Mezcla el piano local con notas sintetizadas. Los dos botones comparten
 * una sola preferencia, incluso al repetir u omitir la introducción.
 */
const frequencies = [330, 440, 494, 660];
const melody = [0, 1, 2, 3, 2, 1];
const defaultVolume = 0.18;
const sectionVolumes = { proyectos: 0.105, blog: 0.09, contacto: 0.145 };

/**
 * @param {HTMLButtonElement} soundButton Control de la cabecera.
 * @param {HTMLElement} status Mensaje de estado para lectores de pantalla.
 * @returns {(index?: number) => void} Reproduce una nota si el usuario activó el sonido.
 */
export function createAudio(soundButton, status) {
  const piano = document.querySelector('#orbita');
  const introButton = document.querySelector('#hearIntro');
  const buttons = [soundButton, introButton].filter(Boolean);
  let audio, notesGain, pianoGain;
  let enabled = false;
  let volume = defaultVolume;
  let melodyIndex = 0;
  let lastNoteMs = -Infinity;
  let suspendTimer = 0;

  function updateButtons() {
    for (const button of buttons) {
      button.setAttribute('aria-pressed', String(enabled));
      const label = button.querySelector('span');
      if (label) label.textContent = enabled ? 'Silenciar' : 'Activar sonido';
    }
    soundButton.title = enabled ? 'Silenciar piano y notas' : 'Activar piano y notas';
    soundButton.setAttribute('aria-label', soundButton.title);
    status.textContent = enabled ? 'Piano y notas activos.' : 'Sonido desactivado.';
  }

  function suspend() {
    piano.pause();
    if (audio?.state === 'running') {
      // El navegador puede haber cerrado el contexto al salir de la página.
      audio.suspend().catch(() => {});
    }
  }

  function fadeVolume() {
    if (!audio) return;
    const audible = enabled && !document.hidden;
    const now = audio.currentTime;
    notesGain.gain.cancelScheduledValues(now);
    pianoGain.gain.cancelScheduledValues(now);
    notesGain.gain.setTargetAtTime(audible ? 0.094 : 0, now, 0.009);
    pianoGain.gain.setTargetAtTime(audible ? volume : 0, now, audible ? 0.48 : 0.045);
    window.clearTimeout(suspendTimer);
    if (!audible) {
      // Espera a que termine el fundido para evitar un chasquido al detener el piano.
      suspendTimer = window.setTimeout(() => {
        if (!enabled || document.hidden) suspend();
      }, 210);
    }
  }

  function disable() {
    enabled = false;
    updateButtons();
    fadeVolume();
  }

  function reportFailure() {
    if (!enabled || document.hidden) return;
    disable();
    status.textContent =
      'No se pudo reproducir el sonido. Usa el botón de audio para intentarlo de nuevo.';
  }

  function resume() {
    if (!enabled || document.hidden || !audio) return;
    audio.resume().catch(reportFailure);
    if (piano.paused) piano.play().catch(reportFailure);
    fadeVolume();
  }

  function connectAudio() {
    // La descarga y el AudioContext se crean dentro del primer gesto autorizado.
    if (!piano.src && piano.dataset.src) piano.src = piano.dataset.src;
    const context = new AudioContext();
    try {
      pianoGain = context.createGain();
      notesGain = context.createGain();
      pianoGain.gain.value = notesGain.gain.value = 0;
      context.createMediaElementSource(piano).connect(pianoGain).connect(context.destination);
      notesGain.connect(context.destination);
      audio = context;
    } catch (error) {
      context.close().catch(() => {});
      throw error;
    }
  }

  function playNote(index = 0) {
    if (!enabled || !audio || document.hidden) return;
    const nowMs = performance.now();
    // Un clic puede activar también una acción de la demo. Evita dos notas superpuestas.
    if (nowMs - lastNoteMs < 46) return;
    lastNoteMs = nowMs;
    const oscillator = audio.createOscillator();
    const envelope = audio.createGain();
    const now = audio.currentTime;
    oscillator.frequency.value = frequencies[index % frequencies.length] ?? frequencies[0];

    // La rampa exponencial requiere valores positivos, incluso en los extremos.
    envelope.gain.setValueAtTime(0.0001, now);
    envelope.gain.exponentialRampToValueAtTime(0.29, now + 0.045);
    envelope.gain.exponentialRampToValueAtTime(0.0001, now + 1.23);
    oscillator.connect(envelope).connect(notesGain);
    oscillator.onended = () => {
      oscillator.disconnect();
      envelope.disconnect();
    };
    oscillator.start(now);
    oscillator.stop(now + 1.3);
  }

  function toggleAudio() {
    if (enabled) return disable();
    enabled = true;
    try {
      if (!audio) connectAudio();
      updateButtons();
      resume();
      playNote(0);
    } catch {
      reportFailure();
    }
  }

  function resumeOnGesture() {
    if (enabled && (audio?.state !== 'running' || piano.paused)) resume();
  }

  for (const button of buttons) button.addEventListener('click', toggleAudio);

  document.addEventListener('nithos:section', ({ detail }) => {
    volume = sectionVolumes[detail] ?? defaultVolume;
    if (audio && enabled && !document.hidden) {
      pianoGain.gain.setTargetAtTime(volume, audio.currentTime, 0.65);
    }
  });

  document.addEventListener('click', (event) => {
    if (!(event.target instanceof Element)) return;
    const control = event.target.closest('button,a,summary,#spin');
    if (!control || buttons.includes(control) || control.matches(':disabled')) return;
    resumeOnGesture();
    const tone = control.dataset.tone;
    playNote(tone !== undefined ? Number(tone) : melody[melodyIndex++ % melody.length]);
  }, true);

  document.addEventListener('change', ({ target }) => {
    if (target instanceof HTMLSelectElement ||
        (target instanceof HTMLInputElement && target.type === 'range')) {
      resumeOnGesture();
      playNote(1);
    }
  }, true);

  document.addEventListener('visibilitychange', () => {
    if (!enabled) return;
    if (document.hidden) fadeVolume();
    else resume();
  });
  window.addEventListener('pagehide', suspend);
  window.addEventListener('pageshow', resume);

  return playNote;
}
