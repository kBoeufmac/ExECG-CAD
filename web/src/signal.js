// Local preview only. The published page never passes these samples to a predictor.
const Signal = (() => {
  const maxBytes = 16 * 1024 * 1024, target = Pipeline.rate;
  const check = (ok, message) => { if (!ok) throw new Error(message); };
  const numeric = /^[+-]?(?:\d+\.?\d*|\.\d+)(?:[eE][+-]?\d+)?$/;
  function number(cell) {
    const value = cell.trim();
    check(numeric.test(value) && Number.isFinite(+value), 'Use finite numbers only, without missing values or additional columns.');
    return +value;
  }
  function parseCSV(text) {
    check(text.length > 0 && text.length <= maxBytes, 'Choose a non-empty CSV up to 16 MiB.');
    const lines = text.trim().split(/\r?\n/);
    check(lines.shift().trim() === 'time_s,lead_I_mV', 'Use the exact CSV header time_s,lead_I_mV and two numeric columns.');
    check(lines.length >= 1000 && lines.length <= 1200000, 'Use 10 seconds to 10 minutes of data sampled at 100–2000 Hz.');
    const samples = new Float32Array(lines.length);
    let last = 0, rate, min = Infinity, max = -Infinity;
    for (let i=0; i<lines.length; i++) {
      const cols = lines[i].split(',');
      check(cols.length === 2, 'Each row must have a timestamp in seconds and a single value in mV.');
      const time = number(cols[0]), amplitude = number(cols[1]);
      if (!i) check(time === 0, 'Start time_s at zero, in seconds.');
      else {
        check(time > last, 'Timestamps must increase without repeats.');
        if (i === 1) {
          rate = Math.round(1/time);
          check(rate >= 100 && rate <= 2000, 'Supported sampling rates are 100–2000 Hz.');
        }
        check(Math.abs(time*rate-i) <= 0.01, 'Use a uniform whole-Hz sampling rate and timestamps with at least six decimals.');
      }
      last = time;
      samples[i] = amplitude;
      check(Number.isFinite(samples[i]), 'Amplitude is outside the supported numeric range.');
      min = Math.min(min, samples[i]);
      max = Math.max(max, samples[i]);
    }
    check(max > min, 'The ECG signal is flat. Choose another recording.');
    check(samples.length >= 10*rate && samples.length <= 600*rate, 'Use a recording between 10 seconds and 10 minutes.');
    return {rate, samples, lead:'I'};
  }

  // Polyphase windowed sinc. Narrow the passband before decimation.
  function resample(samples, rate) {
    if (rate === target) return samples;
    const cutoff = .92*Math.min(1, target/rate), radius = Math.ceil(12/cutoff);
    const out = new Float32Array(Math.floor(samples.length*target/rate));
    const kernels = new Map();
    for (let i=0; i<out.length; i++) {
      const base = Math.floor(i*rate/target), phase = i*rate % target;
      if (!kernels.has(phase)) {
        const weights = [];
        for (let j=-radius+1; j<=radius; j++) {
          const d = j-phase/target, angle = Math.PI*d*cutoff;
          weights.push((angle === 0 ? 1 : Math.sin(angle)/angle)*(.5+.5*Math.cos(Math.PI*d/radius)));
        }
        kernels.set(phase, weights);
      }
      const weights=kernels.get(phase);
      let total=0, weight=0;
      for (let j=0; j<weights.length; j++) {
        const k=base+j-radius+1;
        if (k<0 || k>=samples.length) continue;
        total += weights[j]*samples[k];
        weight += weights[j];
      }
      out[i] = total/weight;
    }
    return out;
  }

  function biquad(x, type, hz, Q) {
    const a=2*Math.PI*hz/target, c=Math.cos(a), alpha=Math.sin(a)/(2*Q);
    const b=type==='high' ? (1+c)/2 : type==='low' ? (1-c)/2 : 1;
    const b1=type==='high' ? -2*b : type==='low' ? 2*b : -2*c;
    const out=new Float32Array(x.length);
    let x1=x[0], x2=x[0], y1=type==='high'?0:x[0], y2=y1;
    for (let i=0;i<x.length;i++) {
      const y=(b*(x[i]+x2)+b1*x1+2*c*y1-(1-alpha)*y2)/(1+alpha);
      out[i]=y;
      y2=y1; y1=y; x2=x1; x1=x[i];
    }
    return out;
  }
  function prepare(source) {
    const raw=resample(source.samples, source.rate);
    const count=Pipeline.validate({rate:target,lead:source.lead,samples:raw});
    const hp=biquad(raw,'high',.5,Math.SQRT1_2);
    const filtered=biquad(biquad(hp,'notch',50,30),'low',40,Math.SQRT1_2);
    check(filtered.every(Number.isFinite),'Signal could not be filtered. Check the input units.');
    return {raw, filtered, count, rate:source.rate, seconds:raw.length/target};
  }
  function normalize(x) {
    const mean=x.reduce((a,b)=>a+b,0)/x.length;
    const sd=Math.sqrt(x.reduce((a,b)=>a+(b-mean)**2,0)/x.length);
    return sd ? x.map(v=>(v-mean)/sd) : new Float32Array(x.length);
  }
  function view(data, i, mode) {
    const values=Pipeline.segment(mode==='raw'?data.raw:data.filtered,i);
    return mode==='normalized'?normalize(values):values;
  }
  function csv(samples) {
    const rows=['time_s,lead_I_mV'];
    for(let i=0;i<samples.length;i++) rows.push((i/target).toFixed(6)+','+samples[i].toFixed(6));
    return rows.join('\n')+'\n';
  }
  return {maxBytes,parseCSV,resample,prepare,normalize,view,csv};
})();
