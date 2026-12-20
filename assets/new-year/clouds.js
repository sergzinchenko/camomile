'use strict';
(() => {
  // В. Шаинский, «Облака». Припев для музыкальной шкатулки, ми минор.
  // Единица времени — восьмая. Лиги учтены в длительности одной ноты.
  const tick = 30 / 124;
  // [Высота MIDI, длительность, сила удара]. Ноль в первом поле — пауза.
  const melody = [
    [71,1],[76,1],[79,1],[83,10,1.1],
    [84,2],[83,1],[84,1],[83,1],[81,1],[79,1],[83,3],[78,7],[0,2],
    [71,1],[75,1],[78,1],[81,10,1.08],
    [83,2],[81,1],[83,1],[81,1],[79,1],[78,1],[84,3],[83,5],[0,2],
    [85,1],[83,1],[85,1],[83,1],[81,1],[80,1],
    [84,1],[83,1],[76,1],[72,9],[83,2],[78,2],[81,2],[79,6],[0,1],
    [81,2],[79,1],[81,1],[79,1],[78,1],[76,1],
    [83,1],[79,1],[76,1],[71,9],[79,2],[75,2],[76,9,1.1]
  ];
  // Разреженный перебор оставляет место для коротких звуков мелодии.
  const chords = [
    [4,52,59,64,67], [12,52,59,64,67],
    [20,47,54,63,66], [28,47,54,63,69],
    [36,47,54,63,69], [44,47,54,63,66],
    [52,52,59,64,67], [60,52,59,62,68],
    [68,45,52,60,64], [76,50,57,60,66],
    [84,55,59,62,67], [92,48,55,60,64],
    [100,47,55,59,64], [108,47,54,63,66],
    [116,52,59,64,67]
  ];
  function arrange(play) {
    let pos = 0;
    for(const [key, length, accent] of melody) {
      const strength = accent ?? (length>=2 ? 1 : pos%2===0 ? .9 : .77);
      if(key) play(key,pos*tick,.12*strength,length*tick);
      pos+=length;
    }
    for (const [start,...keys] of chords) {
      keys.forEach((key,i)=>{
        const t=start+2*i;
        play(key,t*tick+.014,i===0 ? .047 : .026,3.8*tick);
      });
    }
  }
  const cycle = 128*tick;
  function chime(key,at,level,duration,emit) {
    const hz=440*2**((key-69)/12);
    const lead=key>=71;
    const partials=lead
      ? [[1,1,1],[2.003,.14,.49],[3.02,.036,.31],[5.41,.014,.13]]
      : [[1,1,1],[2,.16,.68],[3,.04,.35]];
    for (const [ratio,amp,decay] of partials) {
      const hold = ratio===1 ? duration : Math.min(duration,.64)*decay;
      const tail = (lead ? .42 : .63)*decay;
      emit(hz*ratio,at,level*amp,lead ? .012 : .035,hold,tail);
    }
  }

  const notes = [];
  arrange((key,at,level,duration)=>notes.push({key,at,level,duration}));
  notes.sort((a,b)=>a.at-b.at);

  const controls = [...document.querySelectorAll('button#music, button[data-clouds]')];
  let context, output, timer, enabled=false, generation=0;
  function paint() {
    controls.forEach(button=>{
      button.setAttribute('aria-pressed',String(enabled));
      button.title = (enabled ? 'Выключить' : 'Включить') + ' мелодию «Облака»';
      if(button.hasAttribute('data-clouds')) {
        button.textContent = enabled ? 'Ⅱ  Выключить музыку' : '♫  Облака';
      }
    });
  }
  function stop(){
    generation++;
    enabled=false;
    clearInterval(timer);
    if(output) {
      const old=output;
      const now=context.currentTime;
      old.gain.cancelScheduledValues(now);
      old.gain.setTargetAtTime(0,now,.065);
      setTimeout(()=>old.disconnect(),550);
      output=null;
    }
    paint();
  }
  async function toggle(event) {
    // The cover and the letter share one transport, including the original cover button.
    event.stopImmediatePropagation();
    if(enabled) { stop(); return; }
    const token=++generation;
    enabled=true;
    paint();
    try {
      context ??= new (window.AudioContext || window.webkitAudioContext)();
      await context.resume();
      if(token!==generation) return;
      output=context.createGain();
      output.gain.value=.41;
      output.connect(context.destination);
      function emit(hz,at,level,attack,hold,tail) {
        const osc=context.createOscillator(), amp=context.createGain();
        osc.frequency.value=hz;
        amp.gain.setValueAtTime(0,at);
        amp.gain.linearRampToValueAtTime(level,at+attack);
        // A struck tine rings for the written duration, then the damper closes.
        const heldLevel=level*Math.exp(-Math.min((hold-attack)*1.24,1.9));
        amp.gain.exponentialRampToValueAtTime(heldLevel,at+hold);
        amp.gain.exponentialRampToValueAtTime(heldLevel*.005,at+hold+tail);
        amp.gain.linearRampToValueAtTime(0,at+hold+tail+.015);
        osc.connect(amp).connect(output);
        osc.start(at);
        osc.stop(at+hold+tail+.025);
      }
      let start=context.currentTime+.055, next=0;
      function schedule(){
        if(token!==generation) return;
        const now=context.currentTime;
        // Keep the music on the audio clock even if drawing a frame stalls the page.
        if(now>=start+cycle) {
          start+=Math.floor((now-start)/cycle)*cycle;
          next=0;
        }
        while(start+notes[next].at<now+.85) {
          const note=notes[next++];
          const at=start+note.at;
          if(at>=now-.025) chime(note.key,Math.max(at,now),note.level,note.duration,emit);
          if(next===notes.length){next=0; start+=cycle;}
        }
      }
      schedule();
      timer=setInterval(schedule,120);
    } catch(error) {
      if(token!==generation) return;
      stop();
      console.warn('Музыкальная шкатулка недоступна',error);
      controls.forEach(button=>button.title='Не удалось включить звук');
    }
  }
  controls.forEach(button=>button.addEventListener('click',toggle,true));
  document.addEventListener('visibilitychange',()=>{if(document.hidden)stop();});
  window.addEventListener('pagehide',stop);
  paint();
})();
