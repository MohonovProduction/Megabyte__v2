const bitratesMpeg1 = [0, 32, 40, 48, 56, 64, 80, 96, 112, 128, 160, 192, 224, 256, 320]
const bitratesMpeg2 = [0, 8, 16, 24, 32, 40, 48, 56, 64, 80, 96, 112, 128, 144, 160]
const sampleRates = [44100, 48000, 32000]
const XING = 0x58696e67
const INFO = 0x496e666f

function firstFrameOffset(view: DataView): number | undefined {
  if (view.byteLength < 10) return
  if (view.getUint8(0) !== 73 || view.getUint8(1) !== 68 || view.getUint8(2) !== 51) return 0
  const version = view.getUint8(3)
  if (version < 2 || version > 4) return
  let size = 0
  for (let i = 6; i <= 9; i++) {
    const byte = view.getUint8(i)
    if (byte & 0x80) return
    size = size * 128 + byte
  }
  return 10 + size + (version === 4 && (view.getUint8(5) & 0x10) ? 10 : 0)
}

function frameHeader(view: DataView, offset: number) {
  if (offset + 4 > view.byteLength) return
  const bits = view.getUint32(offset)
  const version = (bits >>> 19) & 3
  const layer = (bits >>> 17) & 3
  const bitrateIndex = (bits >>> 12) & 15
  const sampleIndex = (bits >>> 10) & 3
  if ((bits >>> 21) !== 0x7ff || version === 1 || layer !== 1 || bitrateIndex === 0 || bitrateIndex === 15 || sampleIndex === 3) return
  const mpeg1 = version === 3
  const mono = ((bits >>> 6) & 3) === 3
  const sampleRate = sampleRates[sampleIndex] / (mpeg1 ? 1 : version === 2 ? 2 : 4)
  const bitrate = (mpeg1 ? bitratesMpeg1 : bitratesMpeg2)[bitrateIndex]
  const padding = (bits >>> 9) & 1
  const size = Math.floor((mpeg1 ? 144000 : 72000) * bitrate / sampleRate) + padding
  const sideInfo = mpeg1 ? (mono ? 17 : 32) : (mono ? 9 : 17)
  const crcSize = ((bits >>> 16) & 1) === 0 ? 2 : 0
  return { version, sampleRate, size, samplesPerFrame: mpeg1 ? 1152 : 576, tagOffset: offset + 4 + crcSize + sideInfo }
}

/** Only use an explicit MPEG frame count from a validated Xing/Info header. */
export function readMp3HeaderDuration(bytes: ArrayBuffer): number | undefined {
  const view = new DataView(bytes)
  const start = firstFrameOffset(view)
  if (start === undefined) return
  const frame = frameHeader(view, start)
  if (!frame) return
  const next = frameHeader(view, start + frame.size)
  if (!next || next.version !== frame.version || next.sampleRate !== frame.sampleRate) return
  const tag = frame.tagOffset
  if (tag + 12 > start + frame.size || tag + 12 > view.byteLength) return
  const marker = view.getUint32(tag)
  if ((marker !== XING && marker !== INFO) || !(view.getUint32(tag + 4) & 1)) return
  const frames = view.getUint32(tag + 8)
  if (frames < 2) return
  return frames * frame.samplesPerFrame / frame.sampleRate
}
