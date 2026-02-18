/**
 * AudioWorklet Processor for Askable Widget
 * 
 * Resamples audio from browser sample rate (44.1kHz/48kHz) to 16kHz PCM
 * for transmission to the backend WebSocket proxy.
 * 
 * This processor runs in a separate audio worklet thread for better performance.
 */

class ResampleProcessor extends AudioWorkletProcessor {
  constructor() {
    super();
    this.buffer = [];
    this.targetSampleRate = 16000;
    this.sourceSampleRate = sampleRate;
    this.ratio = this.sourceSampleRate / this.targetSampleRate;
    this.counter = 0;
  }

  process(inputs, outputs) {
    const input = inputs[0];
    if (input.length > 0) {
      const inputChannel = input[0];
      
      // Simple downsampling: sample at target rate intervals
      for (let i = 0; i < inputChannel.length; i++) {
        this.counter += this.ratio;
        if (this.counter >= 1.0) {
          const sample = inputChannel[i];
          // Clamp sample to [-1, 1] range before conversion
          const clampedSample = Math.max(-1, Math.min(1, sample));
          // Convert to Int16 PCM format
          const int16 = Math.max(-32768, Math.min(32767, Math.floor(clampedSample * 32768)));
          this.buffer.push(int16);
          this.counter -= 1.0;
        }
      }

      // Send chunks every ~100ms (1600 samples at 16kHz)
      if (this.buffer.length >= 1600) {
        const chunk = new Int16Array(this.buffer.slice(0, 1600));
        this.buffer = this.buffer.slice(1600);
        this.port.postMessage({ audio: chunk });
      }
    }
    return true;
  }
}

registerProcessor('resample-processor', ResampleProcessor);
