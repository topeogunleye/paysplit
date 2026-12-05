import { useCallback, useEffect, useRef, useState } from 'react'
import { Camera, RefreshCw, Upload } from 'lucide-react'
import { Button } from '@/components/ui/Button'
import { Alert } from '@/components/ui/States'

const MAX_BYTES = 2 * 1024 * 1024

/**
 * Selfie capture for the liveness check. Uses the camera when available and
 * permitted; otherwise falls back to a file picker (which opens the front
 * camera on phones via capture="user"). Output is a JPEG ≤ 2MB, as the API requires.
 */
export function LivenessCapture({ onCapture, disabled }: { onCapture: (file: File) => void; disabled?: boolean }) {
  const videoRef = useRef<HTMLVideoElement>(null)
  const streamRef = useRef<MediaStream | null>(null)
  const [state, setState] = useState<'idle' | 'starting' | 'live' | 'denied' | 'unsupported'>('idle')
  const [preview, setPreview] = useState<string | null>(null)
  const [fileError, setFileError] = useState<string | null>(null)

  const stop = useCallback(() => {
    streamRef.current?.getTracks().forEach((t) => t.stop())
    streamRef.current = null
  }, [])

  useEffect(() => () => { stop(); if (preview) URL.revokeObjectURL(preview) }, [stop, preview])

  async function start() {
    if (!navigator.mediaDevices?.getUserMedia) return setState('unsupported')
    setState('starting')
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'user', width: { ideal: 720 } }, audio: false })
      streamRef.current = stream
      if (videoRef.current) {
        videoRef.current.srcObject = stream
        await videoRef.current.play()
      }
      setState('live')
    } catch {
      setState('denied')
    }
  }

  function shoot() {
    const v = videoRef.current
    if (!v) return
    const canvas = document.createElement('canvas')
    const size = Math.min(v.videoWidth, v.videoHeight)
    canvas.width = canvas.height = Math.min(size, 720)
    const ctx = canvas.getContext('2d')!
    ctx.drawImage(v, (v.videoWidth - size) / 2, (v.videoHeight - size) / 2, size, size, 0, 0, canvas.width, canvas.height)
    canvas.toBlob((blob) => {
      if (!blob) return
      stop()
      setState('idle')
      setPreview(URL.createObjectURL(blob))
      onCapture(new File([blob], 'selfie.jpg', { type: 'image/jpeg' }))
    }, 'image/jpeg', 0.9)
  }

  function onFile(file: File | undefined) {
    setFileError(null)
    if (!file) return
    if (!/^image\/(png|jpe?g)$/.test(file.type)) return setFileError('Choose a PNG or JPG photo.')
    if (file.size > MAX_BYTES) return setFileError('That photo is larger than 2MB. Choose a smaller one.')
    setPreview(URL.createObjectURL(file))
    onCapture(file)
  }

  return (
    <div className="space-y-4">
      <div className="relative mx-auto grid aspect-square w-full max-w-72 place-items-center overflow-hidden rounded-full border-4 border-brand-100 bg-ink-100">
        {preview && state !== 'live' ? (
          <img src={preview} alt="Your selfie" className="size-full object-cover" />
        ) : (
          <>
            <video ref={videoRef} playsInline muted aria-label="Camera preview" className={`size-full -scale-x-100 object-cover ${state === 'live' ? '' : 'hidden'}`} />
            {state !== 'live' && <Camera className="size-12 text-ink-300" aria-hidden />}
          </>
        )}
      </div>

      {(state === 'denied' || state === 'unsupported') && (
        <Alert tone="warn" title={state === 'denied' ? 'Camera access was blocked' : 'Camera not available'}>
          {state === 'denied'
            ? 'Allow camera access in your browser settings and try again, or upload a clear selfie instead.'
            : 'Upload a clear, well-lit selfie instead.'}
        </Alert>
      )}
      {fileError && <Alert tone="danger">{fileError}</Alert>}

      <div className="flex flex-wrap justify-center gap-2">
        {state === 'live' ? (
          <Button onClick={shoot} disabled={disabled}><Camera className="size-4" aria-hidden /> Take shot</Button>
        ) : (
          <Button variant={preview ? 'secondary' : 'primary'} onClick={start} loading={state === 'starting'} disabled={disabled}>
            {preview ? <><RefreshCw className="size-4" aria-hidden /> Retake</> : <><Camera className="size-4" aria-hidden /> Open camera</>}
          </Button>
        )}
        <label className="inline-flex h-11 cursor-pointer items-center gap-2 rounded-lg border border-ink-300 bg-white px-4 text-sm font-semibold text-ink-900 hover:bg-ink-50 focus-within:outline-2 focus-within:outline-brand-600">
          <Upload className="size-4" aria-hidden /> Upload photo
          <input type="file" accept="image/png,image/jpeg" capture="user" className="sr-only" disabled={disabled} onChange={(e) => onFile(e.target.files?.[0])} />
        </label>
      </div>
    </div>
  )
}
